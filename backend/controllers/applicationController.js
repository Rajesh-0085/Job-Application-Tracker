const mongoose = require('mongoose');
const { Application, APPLICATION_STATUSES } = require('../models/Application');
const { ApiError } = require('../middleware/errorMiddleware');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Aggregates real status counts from MongoDB for the authenticated user.
 */
async function computeUserSummary(userId) {
  const rows = await Application.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(userId) } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const summary = {
    total: 0,
    Applied: 0,
    Shortlisted: 0,
    Interview: 0,
    Selected: 0,
    Rejected: 0,
  };

  for (const row of rows) {
    if (Object.hasOwn(summary, row._id)) {
      summary[row._id] = row.count;
      summary.total += row.count;
    }
  }

  return summary;
}

function validateApplicationInput(body, { requireAll = true } = {}) {
  const { company, role, applicationDate, status } = body || {};
  const errors = [];
  const data = {};

  if (requireAll || company !== undefined) {
    const trimmedCompany = typeof company === 'string' ? company.trim() : '';
    if (trimmedCompany.length < 2 || trimmedCompany.length > 100) {
      errors.push('Company name must be between 2 and 100 characters.');
    } else {
      data.company = trimmedCompany;
    }
  }

  if (requireAll || role !== undefined) {
    const trimmedRole = typeof role === 'string' ? role.trim() : '';
    if (trimmedRole.length < 2 || trimmedRole.length > 120) {
      errors.push('Job role must be between 2 and 120 characters.');
    } else {
      data.role = trimmedRole;
    }
  }

  if (requireAll || applicationDate !== undefined) {
    const parsedDate = new Date(applicationDate);
    if (!applicationDate || Number.isNaN(parsedDate.getTime())) {
      errors.push('Please provide a valid application date.');
    } else {
      data.applicationDate = parsedDate;
    }
  }

  if (requireAll || status !== undefined) {
    const nextStatus = status === undefined && requireAll ? 'Applied' : status;
    if (!APPLICATION_STATUSES.includes(nextStatus)) {
      errors.push(`Status must be one of: ${APPLICATION_STATUSES.join(', ')}.`);
    } else {
      data.status = nextStatus;
    }
  }

  if (errors.length > 0) {
    throw new ApiError(400, errors[0], errors);
  }

  return data;
}

async function findOwnedApplication(applicationId, userId) {
  if (!mongoose.isValidObjectId(applicationId)) {
    throw new ApiError(400, 'Invalid application ID format.');
  }

  const application = await Application.findById(applicationId);
  if (!application) {
    throw new ApiError(404, 'Application not found.');
  }

  if (application.userId.toString() !== userId) {
    throw new ApiError(403, 'You do not have permission to access this application.');
  }

  return application;
}

/**
 * GET /api/applications
 * Lists all applications owned by the authenticated user with optional status & search filtering,
 * plus database-calculated dashboard summary counts.
 */
async function getApplications(req, res, next) {
  try {
    const query = { userId: req.user.id };
    const { status, search } = req.query;

    if (status && status !== 'All') {
      if (!APPLICATION_STATUSES.includes(status)) {
        throw new ApiError(400, `Invalid status filter. Allowed values: ${APPLICATION_STATUSES.join(', ')}.`);
      }
      query.status = status;
    }

    if (typeof search === 'string' && search.trim()) {
      const pattern = new RegExp(escapeRegex(search.trim()), 'i');
      query.$or = [{ company: pattern }, { role: pattern }];
    }

    const [applications, summary] = await Promise.all([
      Application.find(query).sort({ applicationDate: -1, createdAt: -1 }),
      computeUserSummary(req.user.id),
    ]);

    return res.status(200).json({
      success: true,
      count: applications.length,
      summary,
      applications,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/applications/:id
 * Returns a single application if owned by the authenticated user.
 */
async function getApplicationById(req, res, next) {
  try {
    const application = await findOwnedApplication(req.params.id, req.user.id);
    return res.status(200).json({
      success: true,
      application,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/applications
 * Creates a new job application belonging to the authenticated user.
 */
async function createApplication(req, res, next) {
  try {
    const data = validateApplicationInput(req.body, { requireAll: true });

    const application = await Application.create({
      ...data,
      userId: req.user.id,
    });

    return res.status(201).json({
      success: true,
      message: 'Application created successfully.',
      application,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PUT /api/applications/:id
 * Updates an existing application owned by the authenticated user.
 */
async function updateApplication(req, res, next) {
  try {
    const application = await findOwnedApplication(req.params.id, req.user.id);
    const updates = validateApplicationInput(req.body, { requireAll: false });

    if (Object.keys(updates).length === 0) {
      throw new ApiError(400, 'Provide at least one valid field to update.');
    }

    Object.assign(application, updates);
    await application.save();

    return res.status(200).json({
      success: true,
      message: 'Application updated successfully.',
      application,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/applications/:id
 * Deletes an existing application owned by the authenticated user.
 */
async function deleteApplication(req, res, next) {
  try {
    const application = await findOwnedApplication(req.params.id, req.user.id);
    await application.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Application deleted successfully.',
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getApplications,
  getApplicationById,
  createApplication,
  updateApplication,
  deleteApplication,
};

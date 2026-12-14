const mongoose = require('mongoose');

const APPLICATION_STATUSES = ['Applied', 'Shortlisted', 'Interview', 'Selected', 'Rejected'];

const applicationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required.'],
      index: true,
    },
    company: {
      type: String,
      required: [true, 'Company name is required.'],
      trim: true,
      minlength: [2, 'Company name must be at least 2 characters long.'],
      maxlength: [100, 'Company name cannot exceed 100 characters.'],
    },
    role: {
      type: String,
      required: [true, 'Job role is required.'],
      trim: true,
      minlength: [2, 'Job role must be at least 2 characters long.'],
      maxlength: [120, 'Job role cannot exceed 120 characters.'],
    },
    applicationDate: {
      type: Date,
      required: [true, 'Application date is required.'],
    },
    status: {
      type: String,
      required: [true, 'Application status is required.'],
      enum: {
        values: APPLICATION_STATUSES,
        message: `Status must be one of: ${APPLICATION_STATUSES.join(', ')}.`,
      },
      default: 'Applied',
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret.__v;
        return ret;
      },
    },
  }
);

applicationSchema.index({ userId: 1, status: 1, applicationDate: -1 });

module.exports = {
  Application: mongoose.model('Application', applicationSchema),
  APPLICATION_STATUSES,
};

const express = require('express');
const {
  getApplications,
  getApplicationById,
  createApplication,
  updateApplication,
  deleteApplication,
} = require('../controllers/applicationController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// All application routes require a valid JWT token
router.use(protect);

router.route('/').get(getApplications).post(createApplication);
router.route('/:id').get(getApplicationById).put(updateApplication).delete(deleteApplication);

module.exports = router;

const express = require('express');
const router = express.Router();
const studentController = require('../controllers/studentController');
const { verifyToken } = require('../middlewares/authMiddleware');

router.use(verifyToken);

router.post('/preferences', studentController.submitPreferences);
router.get('/preferences', studentController.getPreferences);
router.get('/queue-status', studentController.getQueueStatus);

module.exports = router;

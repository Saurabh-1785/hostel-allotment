const express = require('express');
const router = express.Router();
const multer  = require('multer');
const upload = multer({ dest: 'uploads/' });

const adminController = require('../controllers/adminController');
const { verifyToken, isAdmin } = require('../middlewares/authMiddleware');

router.use(verifyToken, isAdmin);

router.post('/upload-students', upload.single('file'), adminController.uploadStudentsCsv);
router.post('/rooms', adminController.createRoom);
router.get('/stats', adminController.getStats);

module.exports = router;

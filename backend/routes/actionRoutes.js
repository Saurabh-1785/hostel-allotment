const express = require('express');
const router = express.Router();
const actionController = require('../controllers/actionController');
const { verifyToken } = require('../middlewares/authMiddleware');

router.use(verifyToken);
router.post('/grievance', actionController.submitGrievance);
router.post('/swap', actionController.requestSwap);

module.exports = router;

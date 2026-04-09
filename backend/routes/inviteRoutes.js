const express = require('express');
const router = express.Router();
const inviteController = require('../controllers/inviteController');
const { verifyToken } = require('../middlewares/authMiddleware');

router.use(verifyToken);

router.post('/send', inviteController.sendInvite);
router.post('/respond', inviteController.respondToInvite);

module.exports = router;

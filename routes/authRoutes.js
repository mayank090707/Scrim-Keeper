const express = require('express');
const router = express.Router();

const { registerUser, loginUser, googleLogin } = require('../controllers/authController');

// Register user
router.post('/register', registerUser);

// Login user
router.post('/login', loginUser);

// Google login (keep it for later)
router.post('/google', googleLogin);

module.exports = router;

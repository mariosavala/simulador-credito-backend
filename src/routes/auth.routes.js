const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { validate, loginValidation, registerValidation } = require('../middleware/validation.middleware');
const authMiddleware = require('../middleware/auth.middleware');

// Public routes
router.get('/captcha', authController.getCaptcha);
router.post('/login', validate(loginValidation), authController.login);

// Protected routes (only admin can register new users)
router.post('/register', authMiddleware, validate(registerValidation), authController.register);

module.exports = router;
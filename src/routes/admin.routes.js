const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');
const authMiddleware = require('../middleware/auth.middleware');
const { validate, updateRateValidation } = require('../middleware/validation.middleware');

// All admin routes require authentication
router.use(authMiddleware);

router.get('/rates', adminController.getRates);
router.post('/interest-rate', validate(updateRateValidation), adminController.updateInterestRate);
router.post('/insurance-rate', adminController.updateInsuranceRate);
router.post('/credit-limit', adminController.updateCreditLimit);

module.exports = router;
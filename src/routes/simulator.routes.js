const express = require('express');
const router = express.Router();
const simulatorController = require('../controllers/simulator.controller');
const { validate, simulationValidation } = require('../middleware/validation.middleware');

router.get('/config', simulatorController.getConfig);
router.post('/simulate', validate(simulationValidation), simulatorController.simulate);

module.exports = router;
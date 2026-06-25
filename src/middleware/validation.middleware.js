const { body, param, validationResult } = require('express-validator');

const validate = (validations) => {
  return async (req, res, next) => {
    await Promise.all(validations.map(validation => validation.run(req)));
    
    const errors = validationResult(req);
    if (errors.isEmpty()) {
      return next();
    }
    
    res.status(400).json({ 
      errors: errors.array().map(err => err.msg)
    });
  };
};

// Sanitize numeric inputs
const sanitizeNumeric = (value) => {
  if (value === undefined || value === null) return null;
  const num = parseFloat(value);
  if (isNaN(num)) return null;
  return num;
};

// Validation rules
const simulationValidation = [
  body('amount')
    .notEmpty().withMessage('El monto es requerido')
    .isFloat({ min: 1 }).withMessage('El monto debe ser un número positivo')
    .toFloat(),
  body('installments')
    .notEmpty().withMessage('El número de cuotas es requerido')
    .isInt({ min: 1, max: 360 }).withMessage('Las cuotas deben estar entre 1 y 360')
    .toInt(),
  body('creditType')
    .notEmpty().withMessage('El tipo de crédito es requerido')
    .isIn(['consumo', 'hipotecario', 'vehicular', 'libreInversion'])
    .withMessage('Tipo de crédito inválido'),
  body('maritalStatus')
    .notEmpty().withMessage('El estado civil es requerido')
    .isIn(['soltero', 'casado', 'divorciado', 'unionLibre'])
    .withMessage('Estado civil inválido'),
  body('amortizationType')
    .notEmpty().withMessage('El tipo de amortización es requerido')
    .isIn(['frances', 'alemana'])
    .withMessage('Tipo de amortización inválido'),
  body('periodicity')
    .optional()
    .isIn(['mensual', 'quincenal', 'semanal'])
    .withMessage('Periodicidad inválida'),
  body('captchaToken')
    .notEmpty().withMessage('Token de captcha requerido'),
  body('captchaSolution')
    .notEmpty().withMessage('Solución de captcha requerida')
    .isLength({ min: 4, max: 10 })
];

const loginValidation = [
  body('username').notEmpty().withMessage('Usuario requerido'),
  body('password').notEmpty().withMessage('Contraseña requerida')
];

const updateRateValidation = [
  body('creditType')
    .isIn(['consumo', 'hipotecario', 'vehicular', 'libreInversion'])
    .withMessage('Tipo de crédito inválido'),
  body('maritalStatus')
    .isIn(['soltero', 'casado', 'divorciado', 'unionLibre'])
    .withMessage('Estado civil inválido'),
  body('rate')
    .isFloat({ min: 0, max: 100 })
    .withMessage('La tasa debe ser entre 0 y 100')
    .toFloat()
];

const registerValidation = [
  body('username')
    .notEmpty().withMessage('Usuario requerido')
    .isLength({ min: 3, max: 50 })
    .withMessage('Usuario debe tener entre 3 y 50 caracteres'),
  body('password')
    .notEmpty().withMessage('Contraseña requerida')
    .isLength({ min: 6 })
    .withMessage('Contraseña debe tener al menos 6 caracteres'),
  body('captchaToken').notEmpty().withMessage('Token de captcha requerido'),
  body('captchaSolution').notEmpty().withMessage('Solución de captcha requerida')
];

module.exports = {
  validate,
  sanitizeNumeric,
  simulationValidation,
  loginValidation,
  updateRateValidation,
  registerValidation
};
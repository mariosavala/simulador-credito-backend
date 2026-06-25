const { pool } = require('../config/db');
const captchaService = require('../services/captcha.service');
const amortizationService = require('../services/amortization.service');

class SimulatorController {
  async simulate(req, res) {
    try {
      const { 
        amount, 
        installments, 
        creditType, 
        maritalStatus, 
        amortizationType,
        periodicity = 'mensual',
        captchaToken,
        captchaSolution
      } = req.body;
      
      // Validate captcha
      const captchaResult = captchaService.validateCaptcha(captchaToken, captchaSolution);
      if (!captchaResult.valid) {
        return res.status(400).json({ error: captchaResult.error });
      }
      
      // Get interest rate
      const [rateResult] = await pool.query(
        'SELECT rate FROM interest_rates WHERE credit_type = ? AND marital_status = ?',
        [creditType, maritalStatus]
      );
      
      if (rateResult.length === 0) {
        return res.status(400).json({ error: 'Tasa de interés no encontrada' });
      }
      
      const annualRate = parseFloat(rateResult[0].rate);
      
      // Get insurance rate
      const [insuranceResult] = await pool.query(
        'SELECT rate FROM insurance_rates WHERE marital_status = ?',
        [maritalStatus]
      );
      
      const insuranceMonthlyRate = insuranceResult.length > 0 
        ? parseFloat(insuranceResult[0].rate) 
        : 0.0791;
      
      // Get credit limits
      const [limitResult] = await pool.query(
        'SELECT * FROM credit_limits WHERE credit_type = ?',
        [creditType]
      );
      
      if (limitResult.length > 0) {
        const limit = limitResult[0];
        if (amount < parseFloat(limit.min_amount)) {
          return res.status(400).json({ 
            error: `El monto mínimo para ${creditType} es $${limit.min_amount}` 
          });
        }
        if (amount > parseFloat(limit.max_amount)) {
          return res.status(400).json({ 
            error: `El monto máximo para ${creditType} es $${limit.max_amount}` 
          });
        }
        if (installments > limit.max_installments) {
          return res.status(400).json({ 
            error: `El plazo máximo para ${creditType} es ${limit.max_installments} cuotas` 
          });
        }
      }
      
      // Adjust installments based on periodicity
      let adjustedInstallments = installments;
      if (periodicity === 'quincenal') {
        adjustedInstallments = installments * 2;
      } else if (periodicity === 'semanal') {
        adjustedInstallments = Math.round(installments * 4.33);
      }
      
      // Start date: 20th of current month
      const startDate = new Date();
      startDate.setDate(20);
      startDate.setHours(0, 0, 0, 0);
      
      // Calculate amortization table
      let table;
      if (amortizationType === 'frances') {
        table = amortizationService.calculateFrench(
          amount,
          adjustedInstallments,
          annualRate,
          insuranceMonthlyRate,
          startDate
        );
      } else {
        table = amortizationService.calculateGerman(
          amount,
          adjustedInstallments,
          annualRate,
          insuranceMonthlyRate,
          startDate
        );
      }
      
      // Get summary
      const summary = amortizationService.getSummary(table);
      
      res.json({
        success: true,
        table,
        summary: {
          ...summary,
          totalCapital: summary.totalCapital,
          totalInterest: summary.totalInterest,
          totalInsurance: summary.totalInsurance,
          totalPayment: summary.totalPayment
        },
        config: {
          annualRate,
          insuranceMonthlyRate,
          creditType,
          maritalStatus,
          amortizationType,
          periodicity,
          originalInstallments: installments,
          adjustedInstallments
        }
      });
      
    } catch (error) {
      console.error('Simulation error:', error);
      res.status(500).json({ error: 'Error al calcular la simulación' });
    }
  }
  
  async getConfig(req, res) {
    try {
      const [interestRates] = await pool.query('SELECT * FROM interest_rates');
      const [insuranceRates] = await pool.query('SELECT * FROM insurance_rates');
      const [creditLimits] = await pool.query('SELECT * FROM credit_limits');
      
      const config = {
        tasasInteres: {},
        seguroPorEstadoCivil: {},
        creditLimits: {}
      };
      
      // Organize interest rates
      for (const row of interestRates) {
        if (!config.tasasInteres[row.credit_type]) {
          config.tasasInteres[row.credit_type] = {};
        }
        config.tasasInteres[row.credit_type][row.marital_status] = parseFloat(row.rate);
      }
      
      // Organize insurance rates
      for (const row of insuranceRates) {
        config.seguroPorEstadoCivil[row.marital_status] = parseFloat(row.rate);
      }
      
      // Organize credit limits
      for (const row of creditLimits) {
        config.creditLimits[row.credit_type] = {
          min: parseFloat(row.min_amount),
          max: parseFloat(row.max_amount),
          maxInstallments: row.max_installments
        };
      }
      
      res.json(config);
      
    } catch (error) {
      console.error('Get config error:', error);
      res.status(500).json({ error: 'Error al obtener configuración' });
    }
  }
}

module.exports = new SimulatorController();
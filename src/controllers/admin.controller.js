const { pool } = require('../config/db');

class AdminController {
  async getRates(req, res) {
    try {
      const [interestRates] = await pool.query('SELECT * FROM interest_rates');
      const [insuranceRates] = await pool.query('SELECT * FROM insurance_rates');
      const [creditLimits] = await pool.query('SELECT * FROM credit_limits');
      
      res.json({
        interestRates,
        insuranceRates,
        creditLimits
      });
    } catch (error) {
      console.error('Get rates error:', error);
      res.status(500).json({ error: 'Error al obtener tasas' });
    }
  }
  
  async updateInterestRate(req, res) {
    try {
      const { creditType, maritalStatus, rate } = req.body;
      
      await pool.query(
        `INSERT INTO interest_rates (credit_type, marital_status, rate) 
         VALUES (?, ?, ?) 
         ON DUPLICATE KEY UPDATE rate = ?, updated_at = CURRENT_TIMESTAMP`,
        [creditType, maritalStatus, rate, rate]
      );
      
      res.json({ success: true, message: 'Tasa actualizada exitosamente' });
      
    } catch (error) {
      console.error('Update interest rate error:', error);
      res.status(500).json({ error: 'Error al actualizar tasa de interés' });
    }
  }
  
  async updateInsuranceRate(req, res) {
    try {
      const { maritalStatus, rate } = req.body;
      
      await pool.query(
        `INSERT INTO insurance_rates (marital_status, rate) 
         VALUES (?, ?) 
         ON DUPLICATE KEY UPDATE rate = ?, updated_at = CURRENT_TIMESTAMP`,
        [maritalStatus, rate, rate]
      );
      
      res.json({ success: true, message: 'Tasa de seguro actualizada exitosamente' });
      
    } catch (error) {
      console.error('Update insurance rate error:', error);
      res.status(500).json({ error: 'Error al actualizar tasa de seguro' });
    }
  }
  
  async updateCreditLimit(req, res) {
    try {
      const { creditType, minAmount, maxAmount, maxInstallments } = req.body;
      
      await pool.query(
        `INSERT INTO credit_limits (credit_type, min_amount, max_amount, max_installments) 
         VALUES (?, ?, ?, ?) 
         ON DUPLICATE KEY UPDATE 
         min_amount = ?, max_amount = ?, max_installments = ?, updated_at = CURRENT_TIMESTAMP`,
        [creditType, minAmount, maxAmount, maxInstallments, minAmount, maxAmount, maxInstallments]
      );
      
      res.json({ success: true, message: 'Límite de crédito actualizado exitosamente' });
      
    } catch (error) {
      console.error('Update credit limit error:', error);
      res.status(500).json({ error: 'Error al actualizar límite de crédito' });
    }
  }
}

module.exports = new AdminController();
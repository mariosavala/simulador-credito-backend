const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  timezone: 'America/Guayaquil'
});

const bcrypt = require('bcryptjs');

async function initDatabase() {
  let connection;
  try {
    // Try to connect with database
    connection = await pool.getConnection();
    console.log('✅ Conectado a MySQL');

    // Create tables
    await createTables(connection);
    console.log('✅ Tablas creadas/verificadas');

    // Seed initial data
    await seedData(connection);
    console.log('✅ Datos iniciales sembrados');

  } catch (error) {
    if (error.code === 'ER_BAD_DB_ERROR') {
      // Database doesn't exist, create it
      console.log('📦 Base de datos no existe, creando...');
      const tempPool = mysql.createPool({
        host: process.env.DB_HOST,
        port: process.env.DB_PORT || 3306,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        waitForConnections: true,
        connectionLimit: 1
      });
      const tempConn = await tempPool.getConnection();
      await tempConn.query(`CREATE DATABASE IF NOT EXISTS ${process.env.DB_NAME}`);
      console.log('✅ Base de datos creada');
      tempConn.release();
      await tempPool.end();
      
      // Now connect to the new database
      const newConn = await pool.getConnection();
      await createTables(newConn);
      await seedData(newConn);
      console.log('✅ Datos iniciales sembrados');
      newConn.release();
    } else {
      throw error;
    }
  }
  return pool;
}

async function createTables(connection) {
  const queries = [
    `CREATE TABLE IF NOT EXISTS users (
      id INT PRIMARY KEY AUTO_INCREMENT,
      username VARCHAR(50) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`,

    `CREATE TABLE IF NOT EXISTS interest_rates (
      id INT PRIMARY KEY AUTO_INCREMENT,
      credit_type ENUM('consumo', 'hipotecario', 'vehicular', 'libreInversion') NOT NULL,
      marital_status ENUM('soltero', 'casado', 'divorciado', 'unionLibre') NOT NULL,
      rate DECIMAL(5,2) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY unique_rate (credit_type, marital_status)
    )`,

    `CREATE TABLE IF NOT EXISTS insurance_rates (
      id INT PRIMARY KEY AUTO_INCREMENT,
      marital_status ENUM('soltero', 'casado', 'divorciado', 'unionLibre') NOT NULL,
      rate DECIMAL(6,4) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY unique_insurance (marital_status)
    )`,

    `CREATE TABLE IF NOT EXISTS credit_limits (
      id INT PRIMARY KEY AUTO_INCREMENT,
      credit_type ENUM('consumo', 'hipotecario', 'vehicular', 'libreInversion') NOT NULL,
      min_amount DECIMAL(15,2) NOT NULL,
      max_amount DECIMAL(15,2) NOT NULL,
      max_installments INT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY unique_limit (credit_type)
    )`
  ];

  for (const query of queries) {
    await connection.query(query);
  }
}

async function seedData(connection) {
  // Check if admin exists
  const [users] = await connection.query('SELECT * FROM users WHERE username = ?', ['admin']);
  if (users.length === 0) {
    const hashedPassword = await bcrypt.hash('Credito2025Seguro', 10);
    await connection.query(
      'INSERT INTO users (username, password) VALUES (?, ?)',
      ['admin', hashedPassword]
    );
    console.log('👤 Usuario admin creado');
  }

  // Check interest rates
  const [interestRates] = await connection.query('SELECT * FROM interest_rates LIMIT 1');
  if (interestRates.length === 0) {
    const rates = [
      ['consumo', 'soltero', 14.7],
      ['consumo', 'casado', 14.7],
      ['consumo', 'divorciado', 14.7],
      ['consumo', 'unionLibre', 14.7],
      ['hipotecario', 'soltero', 11.0],
      ['hipotecario', 'casado', 11.0],
      ['hipotecario', 'divorciado', 11.0],
      ['hipotecario', 'unionLibre', 11.0],
      ['vehicular', 'soltero', 15.5],
      ['vehicular', 'casado', 15.5],
      ['vehicular', 'divorciado', 15.5],
      ['vehicular', 'unionLibre', 15.5],
      ['libreInversion', 'soltero', 18.0],
      ['libreInversion', 'casado', 18.0],
      ['libreInversion', 'divorciado', 18.0],
      ['libreInversion', 'unionLibre', 18.0]
    ];
    for (const [creditType, maritalStatus, rate] of rates) {
      await connection.query(
        'INSERT INTO interest_rates (credit_type, marital_status, rate) VALUES (?, ?, ?)',
        [creditType, maritalStatus, rate]
      );
    }
    console.log('📊 Tasas de interés insertadas');
  }

  // Check insurance rates
  const [insuranceRates] = await connection.query('SELECT * FROM insurance_rates LIMIT 1');
  if (insuranceRates.length === 0) {
    const insurances = [
      ['soltero', 0.0791],
      ['casado', 0.0400],
      ['divorciado', 0.0550],
      ['unionLibre', 0.0500]
    ];
    for (const [maritalStatus, rate] of insurances) {
      await connection.query(
        'INSERT INTO insurance_rates (marital_status, rate) VALUES (?, ?)',
        [maritalStatus, rate]
      );
    }
    console.log('🛡️ Tasas de seguro insertadas');
  }

  // Check credit limits
  const [limits] = await connection.query('SELECT * FROM credit_limits LIMIT 1');
  if (limits.length === 0) {
    const creditLimits = [
      ['consumo', 1000.01, 3000, 24],
      ['hipotecario', 50000, 500000, 360],
      ['vehicular', 10000, 80000, 60],
      ['libreInversion', 5000, 50000, 48]
    ];
    for (const [creditType, minAmount, maxAmount, maxInstallments] of creditLimits) {
      await connection.query(
        'INSERT INTO credit_limits (credit_type, min_amount, max_amount, max_installments) VALUES (?, ?, ?, ?)',
        [creditType, minAmount, maxAmount, maxInstallments]
      );
    }
    console.log('📋 Límites de crédito insertados');
  }
}

module.exports = { pool, initDatabase };
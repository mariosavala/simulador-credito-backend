const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');
const captchaService = require('../services/captcha.service');

class AuthController {
  async login(req, res) {
    try {
      const { username, password } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({ error: 'Usuario y contraseña requeridos' });
      }
      
      const [rows] = await pool.query(
        'SELECT * FROM users WHERE username = ?',
        [username]
      );
      
      if (rows.length === 0) {
        return res.status(401).json({ error: 'Credenciales inválidas' });
      }
      
      const user = rows[0];
      const isValidPassword = await bcrypt.compare(password, user.password);
      
      if (!isValidPassword) {
        return res.status(401).json({ error: 'Credenciales inválidas' });
      }
      
      const token = jwt.sign(
        { id: user.id, username: user.username },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN }
      );
      
      res.json({
        success: true,
        token,
        user: { id: user.id, username: user.username }
      });
      
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ error: 'Error al iniciar sesión' });
    }
  }
  
  async register(req, res) {
    try {
      const { username, password, captchaToken, captchaSolution } = req.body;
      
      // Validate captcha
      const captchaResult = captchaService.validateCaptcha(captchaToken, captchaSolution);
      if (!captchaResult.valid) {
        return res.status(400).json({ error: captchaResult.error });
      }
      
      // Check if user exists
      const [existing] = await pool.query(
        'SELECT * FROM users WHERE username = ?',
        [username]
      );
      
      if (existing.length > 0) {
        return res.status(400).json({ error: 'El usuario ya existe' });
      }
      
      const hashedPassword = await bcrypt.hash(password, 10);
      
      const [result] = await pool.query(
        'INSERT INTO users (username, password) VALUES (?, ?)',
        [username, hashedPassword]
      );
      
      res.status(201).json({
        success: true,
        message: 'Usuario creado exitosamente',
        user: { id: result.insertId, username }
      });
      
    } catch (error) {
      console.error('Register error:', error);
      res.status(500).json({ error: 'Error al registrar usuario' });
    }
  }
  
  async getCaptcha(req, res) {
    try {
      const captcha = captchaService.generateCaptcha();
      res.json({
        token: captcha.token,
        svg: captcha.svg
      });
    } catch (error) {
      console.error('Captcha error:', error);
      res.status(500).json({ error: 'Error al generar captcha' });
    }
  }
}

module.exports = new AuthController();
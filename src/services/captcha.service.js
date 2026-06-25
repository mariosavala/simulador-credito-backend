const svgCaptcha = require('svg-captcha');
const crypto = require('crypto');

// Store captcha solutions temporarily (in production use Redis)
const captchaStore = new Map();

class CaptchaService {
  generateCaptcha() {
    const captcha = svgCaptcha.create({
      size: 6,
      ignoreChars: '0o1i',
      noise: 3,
      color: true,
      background: '#f0f0f0',
      width: 200,
      height: 60
    });

    const token = crypto.randomBytes(32).toString('hex');
    // Store with 5 minute expiry
    captchaStore.set(token, {
      solution: captcha.text.toLowerCase(),
      expiresAt: Date.now() + 5 * 60 * 1000
    });

    // Clean up expired entries
    this.cleanupExpired();

    return {
      token,
      svg: captcha.data
    };
  }

  validateCaptcha(token, solution) {
    const entry = captchaStore.get(token);
    if (!entry) {
      return { valid: false, error: 'Captcha expirado o inválido' };
    }

    if (Date.now() > entry.expiresAt) {
      captchaStore.delete(token);
      return { valid: false, error: 'Captcha expirado' };
    }

    const isValid = entry.solution === solution.toLowerCase().trim();
    if (isValid) {
      captchaStore.delete(token); // Consume the captcha
      return { valid: true };
    } else {
      return { valid: false, error: 'Código captcha incorrecto' };
    }
  }

  cleanupExpired() {
    const now = Date.now();
    for (const [token, entry] of captchaStore) {
      if (now > entry.expiresAt) {
        captchaStore.delete(token);
      }
    }
  }
}

module.exports = new CaptchaService();
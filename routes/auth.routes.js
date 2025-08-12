// routes/auth.routes.js
import express from 'express';
import { 
  registerUser, 
  loginUser, 
  requestPasswordReset, 
  validateResetToken, 
  resetPassword 
} from '../controllers/auth.controller.js';

const router = express.Router();

// Rutas existentes
router.post('/register', registerUser);
router.post('/login', loginUser);

// Nuevas rutas para restablecimiento de contraseña
router.post('/request-password-reset', requestPasswordReset);
router.get('/validate-reset-token/:token', validateResetToken);
router.post('/reset-password', resetPassword);

export { router as RouterAuth };


import express from 'express';
import { rechargeBalance } from '../controllers/user.controller.js';  // Ruta para recargar saldo
import { verifyToken } from '../middleware/auth.middleware.js';
import { getNamesByCedula } from '../controllers/user.controller.js';

const router = express.Router();
router.get('/validate/:cedula', getNamesByCedula);

router.post('/recharge', verifyToken, rechargeBalance);

export const RouterUser = router;

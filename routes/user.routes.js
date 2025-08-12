import express from 'express';
import { getNamesByCedula } from '../controllers/user.controller.js';

const router = express.Router();
router.get('/validate/:cedula', getNamesByCedula);

export const RouterUser = router;

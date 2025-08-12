// app.js
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
dotenv.config();

// Importar rutas
import { RouterAuth } from './routes/auth.routes.js';
import { RouterUser } from './routes/user.routes.js';

const app = express();

// Middlewares
app.use(cors({ origin: 'http://localhost:4200', credentials: true }));
app.use(express.json());

// Rutas
app.use('/api/auth', RouterAuth);
app.use('/api/validate', RouterUser);

// Puerto
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Servidor corriendo en el puerto ${PORT}`);
});

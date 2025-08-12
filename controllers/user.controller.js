// controllers/ValidateController.js
import { poolPromise, sql } from '../config/db.js';

export const getNamesByCedula = async (req, res) => {
  const { cedula } = req.params;

  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('cedula', sql.NVarChar, cedula)
      .query('SELECT nombres, apellidos FROM Usuarios WHERE cedula = @cedula');

    if (result.recordset.length === 0) {
      return res.status(404).json({ message: 'Cédula no encontrada' });
    }

    res.json(result.recordset[0]);
  } catch (error) {
    console.error('Error al buscar nombres:', error);
    res.status(500).json({ message: 'Error del servidor' });
  }
};

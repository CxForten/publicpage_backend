/**
 * Controlador de usuarios
 * Maneja operaciones relacionadas con usuarios y validaciones
 */
import { poolPromise, sql } from '../config/db.js';
import { DatabaseService } from '../services/DatabaseService.js';

/**
 * Obtiene los nombres y apellidos de un usuario por su cédula
 * @param {Object} req - Request object con la cédula en los parámetros
 * @param {Object} res - Response object
 */
export const getNamesByCedula = async (req, res) => {
  const { cedula } = req.params;

  try {
    // Validar que se proporcione la cédula
    if (!cedula) {
      return res.status(400).json({
        message: 'La cédula es requerida.',
      });
    }

    const pool = await poolPromise;
    const result = await pool
      .request()
      .input('cedula', sql.NVarChar, cedula)
      .query('SELECT nombres, apellidos FROM Usuarios WHERE cedula = @cedula');

    if (result.recordset.length === 0) {
      return res.status(404).json({
        message: 'Cédula no encontrada',
      });
    }

    res.status(200).json({
      message: 'Usuario encontrado',
      data: result.recordset[0],
    });
  } catch (error) {
    console.error('❌ Error al buscar nombres por cédula:', error);
    res.status(500).json({
      message: 'Error del servidor',
      error: error.message,
    });
  }
};

/**
 * Recarga el saldo de un usuario autenticado
 * @param {Object} req - Request object con el monto en el body y usuario en token
 * @param {Object} res - Response object
 */
export const rechargeBalance = async (req, res) => {
  const { amount } = req.body; // El monto a recargar
  const userId = req.user.id; // El ID del usuario desde el token JWT

  try {
    // Validaciones básicas
    if (!amount) {
      return res.status(400).json({
        message: 'El monto es requerido.',
      });
    }

    if (amount <= 0) {
      return res.status(400).json({
        message: 'El monto debe ser mayor que 0.',
      });
    }

    if (!userId) {
      return res.status(401).json({
        message: 'Usuario no autenticado.',
      });
    }

    const pool = await poolPromise;

    // Llamar al procedimiento almacenado para recargar el saldo
    const result = await pool
      .request()
      .input('usuario_id', sql.Int, userId)
      .input('monto', sql.Decimal, amount)
      .execute('SP_RecargarSaldo');

    // El procedimiento almacenado nos devuelve el nuevo saldo
    const newBalance = result.recordset[0]?.saldo;

    if (newBalance === undefined) {
      throw new Error('No se pudo obtener el nuevo saldo');
    }

    res.status(200).json({
      message: 'Saldo recargado con éxito',
      data: {
        newBalance,
        amountRecharged: amount,
      },
    });
  } catch (error) {
    console.error('❌ Error al recargar saldo:', error);
    res.status(500).json({
      message: 'Error en el servidor',
      error: error.message,
    });
  }
};
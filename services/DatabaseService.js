/**
 * Servicio de base de datos
 * Proporciona métodos para interactuar con SQL Server de manera segura
 */
import { poolPromise, sql } from '../config/db.js';

/**
 * Clase para manejar operaciones de base de datos
 */
export class DatabaseService {
  
  /**
   * Ejecuta un stored procedure de manera segura
   * @param {string} procedureName - Nombre del stored procedure
   * @param {Object} params - Parámetros del stored procedure
   * @returns {Promise<Object>} - Resultado de la ejecución
   */
  static async executeStoredProcedure(procedureName, params = {}) {
    try {
      // Validar parámetros de entrada
      if (!procedureName || typeof procedureName !== 'string') {
        throw new Error('El nombre del procedimiento almacenado es requerido');
      }

      const pool = await poolPromise;
      const request = pool.request();

      // Agregar parámetros al request
      Object.entries(params).forEach(([key, value]) => {
        if (value !== null && value !== undefined) {
          request.input(key, this.getSqlType(value), value);
        } else {
          request.input(key, sql.NVarChar, null);
        }
      });

      const result = await request.execute(procedureName);
      
      return {
        success: true,
        data: result.recordset,
        rowsAffected: result.rowsAffected,
      };
    } catch (error) {
      console.error(`❌ Error ejecutando SP ${procedureName}:`, error);
      return {
        success: false,
        error: error.message,
        sqlError: error,
      };
    }
  }
  
  /**
   * Determina el tipo SQL apropiado basado en el valor
   * @param {*} value - Valor a evaluar
   * @returns {Object} - Tipo SQL correspondiente
   */
  static getSqlType(value) {
    if (typeof value === 'string') {
      return sql.NVarChar;
    } else if (typeof value === 'number') {
      return Number.isInteger(value) ? sql.Int : sql.Float;
    } else if (typeof value === 'boolean') {
      return sql.Bit;
    } else if (value instanceof Date) {
      return sql.DateTime;
    } else {
      return sql.NVarChar; // Default
    }
  }
  
  /**
   * Verifica si un usuario existe por cédula o correo
   * @param {string} cedula - Cédula del usuario
   * @param {string} correo - Correo del usuario
   * @returns {Promise<Object>} - Resultado de la verificación
   */
  static async checkUserExists(cedula = null, correo = null) {
    return await this.executeStoredProcedure('SP_CheckUserExists', {
      cedula,
      correo
    });
  }
  
  /**
   * Obtiene datos del usuario para login
   * @param {string} cedula - Cédula del usuario
   * @returns {Promise<Object>} - Datos del usuario
   */
  static async loginUser(cedula) {
    return await this.executeStoredProcedure('SP_LoginUser', {
      cedula
    });
  }
  
  /**
   * Registra un nuevo usuario en el sistema
   * @param {Object} userData - Datos del usuario a registrar
   * @returns {Promise<Object>} - Resultado del registro
   */
  static async registerUser(userData) {
    const {
      cedula,
      nombres,
      apellidos,
      correo,
      contraseña,
      nombre_empresa,
      ruc,
      correo_empresarial,
      cargo,
    } = userData;

    return await this.executeStoredProcedure('SP_RegisterUser', {
      cedula,
      nombres,
      apellidos,
      correo,
      contraseña,
      nombre_empresa,
      ruc,
      correo_empresarial,
      cargo,
    });
  }

  /**
   * Solicita restablecimiento de contraseña para un usuario
   * @param {string} correo - Correo electrónico del usuario
   * @returns {Promise<Object>} - Resultado con token de reset
   */
  static async requestPasswordReset(correo) {
    return await this.executeStoredProcedure('SP_RequestPasswordReset', {
      correo,
    });
  }

  /**
   * Valida un token de restablecimiento de contraseña
   * @param {string} token - Token de restablecimiento
   * @returns {Promise<Object>} - Resultado de la validación
   */
  static async validatePasswordResetToken(token) {
    return await this.executeStoredProcedure('SP_ValidatePasswordResetToken', {
      token,
    });
  }

  /**
   * Restablece la contraseña del usuario usando un token válido
   * @param {string} token - Token de restablecimiento
   * @param {string} nueva_contraseña - Nueva contraseña hasheada
   * @returns {Promise<Object>} - Resultado del restablecimiento
   */
  static async resetPassword(token, nueva_contraseña) {
    return await this.executeStoredProcedure('SP_ResetPassword', {
      token,
      nueva_contraseña,
    });
  }

  /**
   * Recarga el saldo de un usuario con manejo de transacciones
   * @param {number} userId - ID del usuario
   * @param {number} amount - Monto a recargar
   * @returns {Promise<Object>} - Resultado de la recarga
   */
  static async rechargeUserBalance(userId, amount) {
    let transaction;
    
    try {
      // Validaciones de entrada
      if (!userId || !amount || amount <= 0) {
        throw new Error('ID de usuario y monto válido son requeridos');
      }

      const pool = await poolPromise;
      transaction = pool.transaction();
      await transaction.begin();

      // Actualizar el saldo del usuario
      const updateSaldo = await transaction
        .request()
        .input('userId', sql.Int, userId)
        .input('amount', sql.Decimal, amount)
        .query('UPDATE Saldos SET saldo = saldo + @amount WHERE usuario_id = @userId');

      if (updateSaldo.rowsAffected[0] === 0) {
        throw new Error('Usuario no encontrado o saldo no actualizado');
      }

      // Registrar la transacción en la tabla TransaccionesSaldo
      await transaction
        .request()
        .input('userId', sql.Int, userId)
        .input('amount', sql.Decimal, amount)
        .input('transactionType', sql.NVarChar, 'recarga')
        .query(`
          INSERT INTO TransaccionesSaldo (usuario_id, monto, tipo_transaccion) 
          VALUES (@userId, @amount, @transactionType)
        `);

      // Confirmar la transacción
      await transaction.commit();

      // Obtener el nuevo saldo del usuario
      const newBalanceResult = await pool
        .request()
        .input('userId', sql.Int, userId)
        .query('SELECT saldo FROM Saldos WHERE usuario_id = @userId');

      return {
        success: true,
        data: { 
          newBalance: newBalanceResult.recordset[0]?.saldo,
          amountRecharged: amount,
        },
      };
    } catch (error) {
      // En caso de error, revertir la transacción
      if (transaction) {
        try {
          await transaction.rollback();
        } catch (rollbackError) {
          console.error('❌ Error en rollback:', rollbackError);
        }
      }
      
      console.error('❌ Error en la recarga de saldo:', error);
      return { 
        success: false, 
        error: error.message,
      };
    }
  }
}

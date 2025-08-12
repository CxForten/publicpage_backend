// services/DatabaseService.js
import { poolPromise, sql } from '../config/db.js';

export class DatabaseService {
  
  /**
   * Ejecuta un stored procedure de manera segura
   * @param {string} procedureName - Nombre del stored procedure
   * @param {Object} params - Parámetros del stored procedure
   * @returns {Promise<Object>} - Resultado de la ejecución
   */
  static async executeStoredProcedure(procedureName, params = {}) {
    try {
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
        rowsAffected: result.rowsAffected
      };
      
    } catch (error) {
      console.error(`❌ Error ejecutando SP ${procedureName}:`, error);
      return {
        success: false,
        error: error.message,
        sqlError: error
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
   * Registra un nuevo usuario
   * @param {Object} userData - Datos del usuario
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
      cargo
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
      cargo
    });
  }

  /**
   * Solicita restablecimiento de contraseña
   * @param {string} correo - Correo del usuario
   * @returns {Promise<Object>} - Resultado con token de reset
   */
  static async requestPasswordReset(correo) {
    return await this.executeStoredProcedure('SP_RequestPasswordReset', {
      correo
    });
  }

  /**
   * Valida token de restablecimiento de contraseña
   * @param {string} token - Token de restablecimiento
   * @returns {Promise<Object>} - Resultado de la validación
   */
  static async validatePasswordResetToken(token) {
    return await this.executeStoredProcedure('SP_ValidatePasswordResetToken', {
      token
    });
  }

  /**
   * Restablece la contraseña del usuario
   * @param {string} token - Token de restablecimiento
   * @param {string} nueva_contraseña - Nueva contraseña hasheada
   * @returns {Promise<Object>} - Resultado del restablecimiento
   */
  static async resetPassword(token, nueva_contraseña) {
    return await this.executeStoredProcedure('SP_ResetPassword', {
      token,
      nueva_contraseña
    });
  }
}

/**
 * Middleware de autenticación
 * Verifica tokens JWT en las peticiones HTTP
 */
import jwt from 'jsonwebtoken';

// Configuración JWT
const JWT_SECRET = process.env.JWT_SECRET;

// Validar configuración JWT
if (!JWT_SECRET) {
  console.error('⚠️ JWT_SECRET no está configurado en las variables de entorno');
}

/**
 * Middleware para verificar la validez del token JWT
 * @param {Object} req - Request object
 * @param {Object} res - Response object  
 * @param {Function} next - Next middleware function
 */
export const verifyToken = (req, res, next) => {
  try {
    // Obtener token del header Authorization
    const authHeader = req.headers['authorization'];
    
    if (!authHeader) {
      return res.status(401).json({
        message: 'Token de acceso requerido',
        error: 'NO_TOKEN_PROVIDED',
      });
    }

    // Verificar formato del token (Bearer token)
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        message: 'Formato de token inválido. Use: Bearer <token>',
        error: 'INVALID_TOKEN_FORMAT',
      });
    }

    // Extraer el token del header
    const token = authHeader.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({
        message: 'Token no proporcionado',
        error: 'TOKEN_MISSING',
      });
    }

    // Verificar y decodificar el token
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Validar que el token contenga la información necesaria
    if (!decoded.id || !decoded.cedula) {
      return res.status(401).json({
        message: 'Token inválido: información insuficiente',
        error: 'INVALID_TOKEN_PAYLOAD',
      });
    }

    // Agregar información del usuario al request
    req.user = {
      id: decoded.id,
      cedula: decoded.cedula,
      nombres: decoded.nombres,
      apellidos: decoded.apellidos,
    };

    next();
  } catch (error) {
    console.error('❌ Error en verificación de token:', error);

    // Manejo específico de errores JWT
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        message: 'Token inválido',
        error: 'INVALID_TOKEN',
      });
    }

    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        message: 'Token expirado',
        error: 'TOKEN_EXPIRED',
      });
    }

    if (error.name === 'NotBeforeError') {
      return res.status(401).json({
        message: 'Token no válido aún',
        error: 'TOKEN_NOT_ACTIVE',
      });
    }

    // Error genérico
    return res.status(500).json({
      message: 'Error en la verificación del token',
      error: 'TOKEN_VERIFICATION_ERROR',
    });
  }
};

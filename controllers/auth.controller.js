/**
 * Controlador de autenticación
 * Maneja registro, login y restablecimiento de contraseñas
 */
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { DatabaseService } from '../services/DatabaseService.js';
import { EmailService } from '../services/EmailService.js';

// Configuración JWT
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '3h';

// Validar configuración JWT
if (!JWT_SECRET) {
  console.error('⚠️ JWT_SECRET no está configurado en las variables de entorno');
}


/**
 * Registra un nuevo usuario en el sistema
 * @param {Object} req - Request object con datos del usuario
 * @param {Object} res - Response object
 */
export const registerUser = async (req, res) => {
  const {
    cedula,
    nombres,
    apellidos,
    correo,
    contraseña,
    nombreEmpresa,
    ruc,
    correoEmpresa,
    cargo,
  } = req.body;

  try {
    // Validaciones básicas
    if (!cedula || !nombres || !apellidos || !correo || !contraseña) {
      return res.status(400).json({
        message: 'Todos los campos obligatorios deben ser proporcionados.',
      });
    }

    // Hash de la contraseña antes de enviar al stored procedure
    const hashedPassword = await bcrypt.hash(contraseña, 10);

    // Llamar al stored procedure para registrar usuario
    const result = await DatabaseService.registerUser({
      cedula,
      nombres,
      apellidos,
      correo,
      contraseña: hashedPassword,
      nombre_empresa: nombreEmpresa || null,
      ruc: ruc || null,
      correo_empresarial: correoEmpresa || null,
      cargo: cargo || null,
    });

    if (!result.success) {
      // Manejo específico de errores del stored procedure
      if (
        result.error.includes('La cédula ya está registrada') ||
        result.error.includes('El correo electrónico ya está registrado')
      ) {
        return res.status(400).json({ message: result.error });
      }

      throw new Error(result.error);
    }

    // Si el stored procedure retorna un resultado, lo usamos
    const userResult = result.data[0];

    res.status(201).json({
      message: userResult?.message || 'Usuario registrado correctamente.',
      userId: userResult?.id,
    });
  } catch (error) {
    console.error('❌ Error en el registro:', error);

    // Manejo específico de errores del stored procedure
    if (
      error.message.includes('La cédula ya está registrada') ||
      error.message.includes('El correo electrónico ya está registrado')
    ) {
      return res.status(400).json({ message: error.message });
    }

    res.status(500).json({
      message: 'Error en el servidor.',
      error: error.message,
    });
  }
};

/**
 * Autentica un usuario y genera un token JWT
 * @param {Object} req - Request object con credenciales
 * @param {Object} res - Response object
 */
export const loginUser = async (req, res) => {
  const { cedula, contraseña } = req.body;

  try {
    // Validaciones básicas
    if (!cedula || !contraseña) {
      return res.status(400).json({
        message: 'Cédula y contraseña son requeridas.',
      });
    }

    // Llamar al stored procedure para obtener datos del usuario
    const result = await DatabaseService.loginUser(cedula);

    if (!result.success) {
      throw new Error(result.error);
    }

    const user = result.data[0];

    if (!user) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    // Verificar contraseña
    const isValidPassword = await bcrypt.compare(contraseña, user.contraseña);
    if (!isValidPassword) {
      return res.status(401).json({ message: 'Contraseña incorrecta' });
    }

    // Generar token JWT
    const token = jwt.sign(
      {
        id: user.id,
        cedula: user.cedula,
        nombres: user.nombres,
        apellidos: user.apellidos,
      },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    // Respuesta con datos del usuario (sin contraseña)
    const { contraseña: _, ...userWithoutPassword } = user;

    res.status(200).json({
      message: 'Login exitoso',
      token,
      user: userWithoutPassword,
    });
  } catch (error) {
    console.error('❌ Error en el login:', error);
    res.status(500).json({
      message: 'Error en el servidor',
      error: error.message,
    });
  }
};

/**
 * Solicita el restablecimiento de contraseña para un usuario
 * @param {Object} req - Request object con el correo del usuario
 * @param {Object} res - Response object
 */
export const requestPasswordReset = async (req, res) => {
  const { correo } = req.body;

  try {
    // Validar que se proporcione el correo
    if (!correo) {
      return res.status(400).json({
        message: 'El correo electrónico es requerido.',
      });
    }

    // Solicitar restablecimiento mediante stored procedure
    const result = await DatabaseService.requestPasswordReset(correo);

    if (!result.success) {
      // Manejar errores específicos del stored procedure
      if (result.error.includes('No existe una cuenta')) {
        return res.status(404).json({ message: result.error });
      }
      throw new Error(result.error);
    }

    const userData = result.data[0];

    // Enviar email con token de restablecimiento
    const emailResult = await EmailService.sendPasswordResetEmail(
      userData,
      userData.reset_token
    );

    if (!emailResult.success) {
      console.error('❌ Error enviando email:', emailResult.error);
      // No fallar la operación por el email, el token ya está creado
    }

    res.status(200).json({
      message:
        'Se han enviado las instrucciones de restablecimiento a tu correo electrónico.',
      // No devolver el token por seguridad en producción
      ...(process.env.NODE_ENV === 'development' && {
        debug_token: userData.reset_token,
      }),
    });
  } catch (error) {
    console.error('❌ Error en solicitud de restablecimiento:', error);
    res.status(500).json({
      message: 'Error en el servidor.',
      error: error.message,
    });
  }
};

/**
 * Valida un token de restablecimiento de contraseña
 * @param {Object} req - Request object con el token en los parámetros
 * @param {Object} res - Response object
 */
export const validateResetToken = async (req, res) => {
  const { token } = req.params;

  try {
    if (!token) {
      return res.status(400).json({
        message: 'Token de restablecimiento requerido.',
      });
    }

    // Validar token mediante stored procedure
    const result = await DatabaseService.validatePasswordResetToken(token);

    if (!result.success) {
      return res.status(400).json({ message: result.error });
    }

    const userData = result.data[0];

    res.status(200).json({
      message: 'Token válido.',
      user: {
        nombres: userData.nombres,
        apellidos: userData.apellidos,
        correo: userData.correo,
      },
    });
  } catch (error) {
    console.error('❌ Error validando token:', error);
    res.status(500).json({
      message: 'Error en el servidor.',
      error: error.message,
    });
  }
};

/**
 * Restablece la contraseña de un usuario usando un token válido
 * @param {Object} req - Request object con token y nueva contraseña
 * @param {Object} res - Response object
 */
export const resetPassword = async (req, res) => {
  const { token, nueva_contraseña } = req.body;

  try {
    // Validaciones
    if (!token || !nueva_contraseña) {
      return res.status(400).json({
        message: 'Token y nueva contraseña son requeridos.',
      });
    }

    if (nueva_contraseña.length < 6) {
      return res.status(400).json({
        message: 'La contraseña debe tener al menos 6 caracteres.',
      });
    }

    // Hash de la nueva contraseña
    const hashedPassword = await bcrypt.hash(nueva_contraseña, 10);

    // Restablecer contraseña mediante stored procedure
    const result = await DatabaseService.resetPassword(token, hashedPassword);

    if (!result.success) {
      return res.status(400).json({ message: result.error });
    }

    const userData = result.data[0];

    // Enviar email de confirmación
    await EmailService.sendPasswordChangeConfirmation(userData);

    res.status(200).json({
      message: 'Contraseña restablecida exitosamente.',
      user: {
        nombres: userData.nombres,
        apellidos: userData.apellidos,
      },
    });
  } catch (error) {
    console.error('❌ Error restableciendo contraseña:', error);
    res.status(500).json({
      message: 'Error en el servidor.',
      error: error.message,
    });
  }
};

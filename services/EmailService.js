// services/EmailService.js
import nodemailer from 'nodemailer';

export class EmailService {
  static transporter = null;

  /**
   * Inicializa el transportador de email
   */
  static async initialize() {
    try {
      // Si no hay credenciales configuradas O estamos en desarrollo, usar Ethereal
      if (!process.env.SMTP_USER || 
          process.env.SMTP_USER === 'tu_email@outlook.com' ||
          process.env.NODE_ENV === 'development') {
        console.log('🔧 Generando cuenta de email de prueba (DESARROLLO)...');
        const testAccount = await nodemailer.createTestAccount();
        
        this.transporter = nodemailer.createTransport({
          host: 'smtp.ethereal.email',
          port: 587,
          secure: false,
          auth: {
            user: testAccount.user,
            pass: testAccount.pass
          }
        });
        
        console.log('✅ Usando cuenta de email de prueba:', testAccount.user);
        console.log('⚠️  ESTO ES SOLO PARA DESARROLLO - Los emails no llegan realmente');
        
      } else {
        // Usar configuración real para PRODUCCIÓN
        console.log('📧 Inicializando servicio de email REAL para PRODUCCIÓN');
        this.transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: process.env.SMTP_PORT || 587,
          secure: false,
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASSWORD
          },
          tls: {
            rejectUnauthorized: false
          }
        });
      }

      // Verificar conexión
      await this.transporter.verify();
      console.log('✅ Servicio de email inicializado correctamente');
      
    } catch (error) {
      console.error('❌ Error inicializando servicio de email:', error.message);
      throw error;
    }
  }

  /**
   * Envía email de restablecimiento de contraseña
   * @param {Object} userData - Datos del usuario
   * @param {string} resetToken - Token de restablecimiento
   * @returns {Promise<Object>} - Resultado del envío
   */
  static async sendPasswordResetEmail(userData, resetToken) {
    try {
      // En desarrollo, solo simular el envío si no hay credenciales
      if (!process.env.SMTP_USER || !process.env.SMTP_PASSWORD) {
        console.log('📧 [MODO DESARROLLO] Email simulado enviado a:', userData.correo);
        console.log('🔗 [MODO DESARROLLO] Token de reset:', resetToken);
        console.log('🔗 [MODO DESARROLLO] URL de reset:', `${process.env.FRONTEND_URL || 'http://localhost:4200'}/reset-password?token=${resetToken}`);
        
        return {
          success: true,
          messageId: 'simulated-email-dev-mode'
        };
      }

      if (!this.transporter) {
        await this.initialize();
      }

      const { correo, nombres, apellidos } = userData;
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:4200';
      const resetUrl = `${frontendUrl}/reset-password?token=${resetToken}`;

      const mailOptions = {
        from: {
          name: 'GAIA Consultores',
          address: process.env.SMTP_USER
        },
        to: correo,
        subject: 'Restablecimiento de Contraseña - GAIA Consultores',
        html: this.getPasswordResetTemplate(nombres, apellidos, resetUrl)
      };

      const result = await this.transporter.sendMail(mailOptions);
      
      // Si es cuenta de prueba, mostrar URL para ver el email
      if (mailOptions.from.address && mailOptions.from.address.includes('ethereal.email')) {
        const previewUrl = nodemailer.getTestMessageUrl(result);
        console.log('✅ Email de restablecimiento enviado (PRUEBA)');
        console.log('🔗 Ver email en:', previewUrl);
        console.log('📧 Token para pruebas:', resetToken);
      } else {
        console.log('✅ Email de restablecimiento enviado:', result.messageId);
      }
      
      return {
        success: true,
        messageId: result.messageId,
        previewUrl: nodemailer.getTestMessageUrl(result)
      };

    } catch (error) {
      console.error('❌ Error enviando email:', error.message);
      
      // En desarrollo, no fallar por errores de email
      if (process.env.NODE_ENV === 'development') {
        console.log('📧 [MODO DESARROLLO] Simulando envío por error de configuración');
        console.log('🔗 [MODO DESARROLLO] Token de reset:', resetToken);
        return {
          success: true,
          messageId: 'simulated-email-due-to-error'
        };
      }
      
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Template HTML para email de restablecimiento
   * @param {string} nombres - Nombres del usuario
   * @param {string} apellidos - Apellidos del usuario
   * @param {string} resetUrl - URL de restablecimiento
   * @returns {string} - HTML del email
   */
  static getPasswordResetTemplate(nombres, apellidos, resetUrl) {
    return `
    <!DOCTYPE html>
    <html lang="es">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Restablecimiento de Contraseña</title>
        <style>
            body {
                font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                line-height: 1.6;
                color: #333;
                max-width: 600px;
                margin: 0 auto;
                padding: 20px;
                background-color: #f5f5f5;
            }
            .container {
                background: white;
                padding: 30px;
                border-radius: 10px;
                box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            }
            .header {
                text-align: center;
                border-bottom: 3px solid #4CAF50;
                padding-bottom: 20px;
                margin-bottom: 30px;
            }
            .logo {
                color: #4CAF50;
                font-size: 24px;
                font-weight: bold;
                margin-bottom: 10px;
            }
            .content {
                margin-bottom: 30px;
            }
            .button {
                display: inline-block;
                background-color: #4CAF50;
                color: white;
                padding: 12px 30px;
                text-decoration: none;
                border-radius: 5px;
                font-weight: bold;
                margin: 20px 0;
                text-align: center;
            }
            .button:hover {
                background-color: #45a049;
            }
            .footer {
                border-top: 1px solid #eee;
                padding-top: 20px;
                text-align: center;
                color: #666;
                font-size: 12px;
            }
            .warning {
                background-color: #fff3cd;
                border: 1px solid #ffeaa7;
                color: #856404;
                padding: 15px;
                border-radius: 5px;
                margin: 20px 0;
            }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <div class="logo">GAIA CONSULTORES</div>
                <h2>Restablecimiento de Contraseña</h2>
            </div>
            
            <div class="content">
                <p><strong>Hola ${nombres} ${apellidos},</strong></p>
                
                <p>Hemos recibido una solicitud para restablecer la contraseña de tu cuenta.</p>
                
                <p>Para restablecer tu contraseña, haz clic en el siguiente botón:</p>
                
                <div style="text-align: center;">
                    <a href="${resetUrl}" class="button">Restablecer Contraseña</a>
                </div>
                
                <p>Si no puedes hacer clic en el botón, copia y pega el siguiente enlace en tu navegador:</p>
                <p style="word-break: break-all; background: #f8f9fa; padding: 10px; border-radius: 3px;">
                    ${resetUrl}
                </p>
                
                <div class="warning">
                    <strong>⚠️ Importante:</strong>
                    <ul>
                        <li>Este enlace expirará en <strong>1 hora</strong></li>
                        <li>Solo puede ser usado una vez</li>
                        <li>Si no solicitaste este cambio, puedes ignorar este email</li>
                    </ul>
                </div>
                
                <p>Si tienes problemas o preguntas, no dudes en contactarnos a 
                   <a href="mailto:ayuda@soporteacc.com">ayuda@soporteacc.com</a>
                </p>
            </div>
            
            <div class="footer">
                <p>Este es un mensaje automatizado, por favor no responder a este email.</p>
                <p>&copy; ${new Date().getFullYear()} GAIA Consultores. Todos los derechos reservados.</p>
            </div>
        </div>
    </body>
    </html>
    `;
  }

  /**
   * Envía email de confirmación de cambio de contraseña
   * @param {Object} userData - Datos del usuario
   * @returns {Promise<Object>} - Resultado del envío
   */
  static async sendPasswordChangeConfirmation(userData) {
    try {
      if (!this.transporter) {
        await this.initialize();
      }

      const { correo, nombres, apellidos } = userData;

      const mailOptions = {
        from: {
          name: 'GAIA Consultores',
          address: process.env.SMTP_USER
        },
        to: correo,
        subject: 'Contraseña Actualizada - GAIA Consultores',
        html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #4CAF50;">Contraseña Actualizada</h2>
          <p>Hola ${nombres} ${apellidos},</p>
          <p>Tu contraseña ha sido restablecida exitosamente.</p>
          <p>Si no realizaste este cambio, contacta inmediatamente a nuestro soporte.</p>
          <p>Saludos,<br>Equipo GAIA Consultores</p>
        </div>
        `
      };

      const result = await this.transporter.sendMail(mailOptions);
      return {
        success: true,
        messageId: result.messageId
      };

    } catch (error) {
      console.error('❌ Error enviando confirmación:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

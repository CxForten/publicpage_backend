# Configuración para PRODUCCIÓN - SendGrid

# 1. Ve a: https://sendgrid.com
# 2. Crea cuenta gratuita
# 3. Ve a Settings > API Keys
# 4. Crea nueva API Key con permisos de Mail Send
# 5. Copia la API Key

# Configuración para producción en .env:
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASSWORD=TU_API_KEY_AQUI

# También configura:
FRONTEND_URL=https://tu-dominio.com
NODE_ENV=production

# Nota: SendGrid requiere verificar tu dominio de envío
# o usar un email verificado como remitente

# Funcionalidad de Restablecimiento de Contraseña - Versión Simplificada

## 📋 Resumen

Se implementó la funcionalidad de restablecimiento de contraseña agregando campos directamente a la tabla `Usuarios` existente, evitando la complejidad de una tabla separada.

## 🗄️ Cambios en la Base de Datos

### Campos agregados a la tabla `Usuarios`:
```sql
- reset_token (NVARCHAR(255), NULL)
- reset_token_expires (DATETIME, NULL) 
- reset_token_used (BIT, DEFAULT 0)
```

### Ventajas de este enfoque:
- ✅ **Simplicidad**: Todo en una sola tabla
- ✅ **Menos complejidad**: No hay JOINs adicionales
- ✅ **Mejor rendimiento**: Menos consultas
- ✅ **Mantenimiento**: Más fácil de gestionar
- ✅ **Limpieza automática**: Los tokens se pueden limpiar fácilmente

## 🔧 Stored Procedures

### 1. `SP_RequestPasswordReset`
- **Entrada**: `@correo`
- **Función**: Genera token y lo guarda en el usuario
- **Salida**: Datos del usuario + token para enviar email

### 2. `SP_ValidatePasswordResetToken`
- **Entrada**: `@token`
- **Función**: Valida si el token es válido, no usado y no expirado
- **Salida**: Datos del usuario si es válido

### 3. `SP_ResetPassword`
- **Entrada**: `@token`, `@nueva_contraseña`
- **Función**: Cambia la contraseña y marca el token como usado
- **Salida**: Confirmación del cambio

### 4. `SP_CleanExpiredResetTokens` (opcional)
- **Función**: Limpia tokens expirados o usados antiguos
- **Recomendación**: Ejecutar periódicamente

## 🚀 Implementación

### En SQL Server Management Studio:
```sql
-- Ejecutar el archivo completo:
database/scripts/05_complete_password_reset_setup.sql
```

### En el Backend:
El código del backend no cambia, sigue usando:
- `DatabaseService.requestPasswordReset(correo)`
- `DatabaseService.validatePasswordResetToken(token)`
- `DatabaseService.resetPassword(token, nueva_contraseña)`

### En Angular:
El frontend permanece igual, usando los mismos endpoints:
- `POST /api/auth/request-password-reset`
- `GET /api/auth/validate-reset-token/:token`
- `POST /api/auth/reset-password`

## 📊 Ejemplo de Uso

### 1. Usuario solicita reset:
```sql
EXEC SP_RequestPasswordReset @correo = 'usuario@email.com'
```

### 2. Sistema genera token:
```
Token: 'A1B2C3D4-E5F6-7890-ABCD-123456789012'
Expira: 2025-08-09 11:30:00
```

### 3. Usuario usa el token:
```sql
EXEC SP_ValidatePasswordResetToken @token = 'A1B2C3D4-E5F6-7890-ABCD-123456789012'
EXEC SP_ResetPassword @token = 'A1B2C3D4-E5F6-7890-ABCD-123456789012', @nueva_contraseña = 'hash_nueva_contraseña'
```

## 🧹 Mantenimiento

### Limpiar tokens expirados manualmente:
```sql
EXEC SP_CleanExpiredResetTokens
```

### Verificar tokens activos:
```sql
SELECT 
    nombres,
    apellidos,
    correo,
    reset_token_expires,
    reset_token_used
FROM Usuarios 
WHERE reset_token IS NOT NULL
```

## 🔒 Seguridad

- ✅ **Tokens únicos**: Cada token es un GUID único
- ✅ **Expiración**: Tokens expiran en 1 hora
- ✅ **Uso único**: Una vez usado, no se puede reutilizar
- ✅ **Validación**: Múltiples validaciones en cada paso
- ✅ **Transacciones**: Operaciones seguras con ROLLBACK

## 🎯 Estado de tu tabla Usuarios

Después de ejecutar el script, tu tabla tendrá:
```
Usuarios:
├── id (PK)
├── nombres
├── apellidos  
├── cedula
├── correo
├── contraseña
├── fecha_registro
├── nombre_empresa
├── ruc
├── correo_empresarial
├── cargo
├── telefono
├── reset_token ⬅️ NUEVO
├── reset_token_expires ⬅️ NUEVO
└── reset_token_used ⬅️ NUEVO
```

¡Mucho más simple y efectivo! 🚀

// Configuración y conexión a la base de datos SQL Server
import sql from 'mssql';
import dotenv from 'dotenv';
dotenv.config();

// Validación de variables de entorno
const requiredEnv = ['DB_USER', 'DB_PASSWORD', 'DB_SERVER', 'DB_DATABASE'];
requiredEnv.forEach((key) => {
  if (!process.env[key]) {
    console.warn(`⚠️ Falta la variable de entorno: ${key}`);
  }
});

// Configuración de la conexión
const dbSettings = {
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  server: process.env.DB_SERVER,
  database: process.env.DB_DATABASE,
  port: 1433,
  options: {
    encrypt: false,
    trustServerCertificate: true,
  },
};

// Promesa de conexión al pool
export const poolPromise = new sql.ConnectionPool(dbSettings)
  .connect()
  .then((pool) => {
    console.log('✅ Conexión a SQL Server exitosa');
    return pool;
  })
  .catch((err) => {
    console.error('❌ Error de conexión a la base de datos:', err);
  });

// Exportar el objeto sql para consultas directas
export { sql };

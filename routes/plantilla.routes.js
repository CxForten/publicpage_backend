// routes/plantilla.routes.js
import express from 'express';
import XLSX from 'xlsx';
const router = express.Router();

router.get('/descargar-plantilla', (req, res) => {
  // Datos de la plantilla
  const datos = [
    ["Cédula"], // Cabecera
    ["0102030405"], // Ejemplo de cédula
    ["1712345678"], // Otra cédula de ejemplo
  ];

  // Crear workbook y hoja
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(datos);
  XLSX.utils.book_append_sheet(wb, ws, "Plantilla");

  // Generar buffer
  const archivoBuffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

  // Configurar respuesta para descarga
  res.setHeader('Content-Disposition', 'attachment; filename=plantillaCedulas.xlsx');
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');

  res.send(archivoBuffer);
});

export default router;
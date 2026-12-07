/**
 * Ejemplo completo de Route Handler en Next.js (App Router) con Streaming
 * para exportación masiva de datos a Excel sin desbordamiento de memoria.
 * 
 * Ubicación sugerida en proyecto: app/api/exportar-streaming/route.ts
 */

import { PassThrough } from 'stream';
import ExcelJS from 'exceljs';

// Obligatorio: runtime Node.js (no Edge) y dinámico para que no se cachee
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const passThroughStream = new PassThrough();

  // 1. Inicializar WorkbookWriter optimizado para streaming
  const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({
    stream: passThroughStream,
    useStyles: true,
    useSharedStrings: true,
  });

  const worksheet = workbook.addWorksheet('Auditoría');

  // Configuración de columnas
  worksheet.columns = [
    { header: 'N° Transacción', key: 'id', width: 18 },
    { header: 'Usuario', key: 'usuario', width: 28 },
    { header: 'Operación', key: 'operacion', width: 32 },
    { header: 'Monto Operación', key: 'monto', width: 18 },
    { header: 'Fecha', key: 'fecha', width: 22 },
  ];

  // 2. Proceso asíncrono de streaming con commit por fila
  (async () => {
    try {
      // Simulación de cursor o paginación desde la base de datos
      const totalRegistros = 50000;

      for (let i = 1; i <= totalRegistros; i++) {
        const row = worksheet.addRow({
          id: `TXN-${String(i).padStart(6, '0')}`,
          usuario: `operador_${i % 15}@empresa.com`,
          operacion: 'Abono a Cuenta Comercial',
          monto: 1250.75 * (i % 5 + 1),
          fecha: new Date().toISOString(),
        });

        // Formato de moneda en celda
        row.getCell('monto').numFmt = '"$"#,##0.00;("$"#,##0.00);"-"';

        // CRÍTICO: .commit() libera la memoria de la fila inmediatamente
        row.commit();

        // Ceder el control al bucle de eventos cada 5000 iteraciones
        if (i % 5000 === 0) {
          await new Promise((resolve) => setImmediate(resolve));
        }
      }

      // Finalizar hoja y libro
      worksheet.commit();
      await workbook.commit();
    } catch (error) {
      console.error('Error generando stream Excel:', error);
      passThroughStream.destroy(error as Error);
    }
  })();

  // 3. Conversión de Node PassThrough a Web ReadableStream
  const webStream = new ReadableStream({
    start(controller) {
      passThroughStream.on('data', (chunk) => controller.enqueue(chunk));
      passThroughStream.on('end', () => controller.close());
      passThroughStream.on('error', (err) => controller.error(err));
    },
    cancel() {
      passThroughStream.destroy();
    },
  });

  const fechaArchivo = new Date().toISOString().slice(0, 10);

  return new Response(webStream, {
    status: 200,
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="auditoria_masiva_${fechaArchivo}.xlsx"`,
      'Transfer-Encoding': 'chunked',
    },
  });
}

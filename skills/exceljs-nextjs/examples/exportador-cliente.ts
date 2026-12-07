/**
 * Ejemplo completo y reutilizable de exportación a Excel en el cliente (Navegador)
 * usando ExcelJS y TypeScript en Next.js (React 19 / 18).
 */

import ExcelJS from 'exceljs';

export type TipoFormatoColumna = 'texto' | 'moneda' | 'numero' | 'fecha' | 'badge';

export interface ColumnaExcel<T> {
  header: string;
  key?: string;
  width?: number;
  tipo?: TipoFormatoColumna;
  accessor: (fila: T, index: number) => string | number | null | undefined;
}

export interface OpcionesExportacionExcel<T> {
  titulo: string;
  subtitulo?: string;
  nombreArchivo: string;
  nombreHoja?: string;
  columnas: ColumnaExcel<T>[];
  datos: T[];
  resumenPie?: Record<string, string | number>;
}

export async function exportarExcelCliente<T>(opciones: OpcionesExportacionExcel<T>): Promise<void> {
  if (!opciones.datos || opciones.datos.length === 0) {
    throw new Error('No hay datos disponibles para exportar.');
  }

  // 1. Instanciar libro y configurar metadatos
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Sistema Web Next.js';
  workbook.created = new Date();

  // Sanitizar nombre de hoja (máximo 31 caracteres y sin caracteres prohibidos)
  const nombreHoja = (opciones.nombreHoja || 'Reporte')
    .replace(/[\\/?*[\]:]/g, ' ')
    .substring(0, 31);

  const worksheet = workbook.addWorksheet(nombreHoja, {
    views: [{ showGridLines: true }],
  });

  const totalCols = Math.max(opciones.columnas.length, 4);

  // Paleta de Colores ARGB Profesional (8 dígitos hex)
  const COLOR_HEADER_BG = 'FF1F4E78';   // Azul marino ejecutivo
  const COLOR_HEADER_TEXT = 'FFFFFFFF'; // Blanco puro
  const COLOR_ZEBRA = 'FFF9FAFB';       // Gris tint ultra suave para filas alternas
  const COLOR_BORDER = 'FFE5E7EB';      // Borde suave Tailwind gray-200
  const COLOR_TOTAL_BG = 'FFF3F4F6';    // Fondo totales gray-100

  // 2. Encabezado institucional superior
  worksheet.mergeCells(1, 1, 1, totalCols);
  const rowTitulo = worksheet.getRow(1);
  rowTitulo.height = 28;
  const cellTitulo = rowTitulo.getCell(1);
  cellTitulo.value = opciones.titulo.toUpperCase();
  cellTitulo.font = { name: 'Calibri', size: 13, bold: true, color: { argb: COLOR_HEADER_TEXT } };
  cellTitulo.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLOR_HEADER_BG } };
  cellTitulo.alignment = { horizontal: 'center', vertical: 'middle' };

  if (opciones.subtitulo) {
    worksheet.mergeCells(2, 1, 2, totalCols);
    const rowSub = worksheet.getRow(2);
    rowSub.height = 20;
    const cellSub = rowSub.getCell(1);
    cellSub.value = `${opciones.subtitulo} • Generado: ${new Date().toLocaleDateString()}`;
    cellSub.font = { name: 'Calibri', size: 9.5, italic: true, color: { argb: 'FF4B5563' } };
    cellSub.alignment = { horizontal: 'center', vertical: 'middle' };
  }

  const filaInicioTabla = opciones.subtitulo ? 4 : 3;

  // 3. Fila de Encabezados de Columna
  const rowHeader = worksheet.getRow(filaInicioTabla);
  rowHeader.height = 24;

  opciones.columnas.forEach((col, idx) => {
    const celda = rowHeader.getCell(idx + 1);
    celda.value = col.header;
    celda.font = { name: 'Calibri', size: 10, bold: true, color: { argb: COLOR_HEADER_TEXT } };
    celda.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLOR_HEADER_BG } };
    celda.alignment = {
      horizontal: col.tipo === 'moneda' || col.tipo === 'numero' ? 'right' : 'center',
      vertical: 'middle',
      wrapText: true,
    };
  });

  // 4. Filas de Datos con formato contable nativo
  let filaActual = filaInicioTabla + 1;

  opciones.datos.forEach((item, index) => {
    const row = worksheet.getRow(filaActual);
    const esZebra = index % 2 === 1;

    opciones.columnas.forEach((col, colIdx) => {
      const celda = row.getCell(colIdx + 1);
      const val = col.accessor(item, index);

      if (col.tipo === 'moneda') {
        celda.value = Number(val) || 0;
        celda.numFmt = '"$"#,##0.00;[Red]("$"#,##0.00);"-"';
        celda.alignment = { horizontal: 'right', vertical: 'middle' };
      } else if (col.tipo === 'numero') {
        celda.value = Number(val) || 0;
        celda.numFmt = '#,##0';
        celda.alignment = { horizontal: 'right', vertical: 'middle' };
      } else {
        celda.value = val !== null && val !== undefined ? String(val) : '-';
        celda.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
      }

      celda.font = { name: 'Calibri', size: 10, color: { argb: 'FF111827' } };
      if (esZebra) {
        celda.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLOR_ZEBRA } };
      }

      celda.border = {
        top: { style: 'thin', color: { argb: COLOR_BORDER } },
        bottom: { style: 'thin', color: { argb: COLOR_BORDER } },
        left: { style: 'thin', color: { argb: COLOR_BORDER } },
        right: { style: 'thin', color: { argb: COLOR_BORDER } },
      };
    });

    row.height = 20;
    filaActual++;
  });

  // 5. Pie de página opcional para totales
  if (opciones.resumenPie) {
    filaActual++;
    Object.entries(opciones.resumenPie).forEach(([concepto, valor]) => {
      const rowRes = worksheet.getRow(filaActual);
      rowRes.height = 22;

      const celdaK = rowRes.getCell(1);
      celdaK.value = concepto;
      celdaK.font = { name: 'Calibri', size: 10, bold: true };
      celdaK.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLOR_TOTAL_BG } };

      const celdaV = rowRes.getCell(2);
      if (typeof valor === 'number') {
        celdaV.value = valor;
        celdaV.numFmt = '"$"#,##0.00;("$"#,##0.00);"-"';
        celdaV.alignment = { horizontal: 'right', vertical: 'middle' };
      } else {
        celdaV.value = String(valor);
      }
      celdaV.font = { name: 'Calibri', size: 10, bold: true };
      celdaV.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLOR_TOTAL_BG } };

      filaActual++;
    });
  }

  // 6. Auto-ajuste de ancho de columnas con límites ergonómicos
  opciones.columnas.forEach((col, idx) => {
    const colNumber = idx + 1;
    const worksheetCol = worksheet.getColumn(colNumber);

    if (col.width) {
      worksheetCol.width = col.width;
    } else {
      let maxLen = col.header.length;
      opciones.datos.forEach((item, i) => {
        const val = col.accessor(item, i);
        if (val) {
          const lineas = String(val).split('\n');
          lineas.forEach((l) => {
            if (l.length > maxLen) maxLen = l.length;
          });
        }
      });
      worksheetCol.width = Math.min(Math.max(maxLen + 4, 12), 45);
    }
  });

  // 7. Descarga en navegador mediante Blob
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  const nombreLimpio = opciones.nombreArchivo.replace(/\.xlsx$/i, '');
  link.setAttribute('href', url);
  link.setAttribute('download', `${nombreLimpio}.xlsx`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

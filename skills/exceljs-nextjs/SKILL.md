---
name: exceljs-nextjs
description: "Guía integral y estándares de arquitectura para generar, estilizar, manipular, leer y descargar hojas de cálculo Excel (.xlsx) en Next.js (App Router y Pages) con TypeScript usando ExcelJS. Usar siempre que se requiera: crear reportes tabulares en Excel, exportar datos desde componentes cliente de React o Route Handlers de Next.js, aplicar estilos corporativos (colores ARGB, bordes, rellenos, fuentes, alineación, wrapText), formateo numérico contable nativo (numFmt), celdas fusionadas (mergeCells), fórmulas nativas (=SUM, =COUNTA), auto-ajuste de anchos de columna y alturas de fila, streaming masivo con WorkbookWriter para evitar fugas de memoria o desbordamiento OOM, o parsear e importar archivos Excel subidos por usuarios. Aplica a cualquier proyecto Next.js / TypeScript moderno."
license: MIT
metadata:
  version: '1.0.0'
---

# Excel con Next.js y TypeScript (ExcelJS)

Guía definitiva de ingeniería para la creación, estilización, manipulación y streaming de libros de cálculo `.xlsx` profesionales en aplicaciones Next.js y React con TypeScript estricto.

---

## 1. Matriz de Selección de Enfoque

| Escenario | Enfoque Técnico | Rendimiento | Ubicación / API |
| :--- | :--- | :--- | :--- |
| **Descarga en Cliente** (< 2,000 filas) | `workbook.xlsx.writeBuffer()` + `Blob` + `URL.createObjectURL` | Inmediato, corre en el navegador | Componente React (`'use client'`) |
| **Descarga en Servidor** (2,000 a 10,000 filas) | Route Handler (`app/api/.../route.ts`) + `NextResponse(buffer)` | No satura el cliente, protege datos | Servidor Node.js (`runtime = 'nodejs'`) |
| **Streaming Masivo** (> 10,000 a 500,000+ filas) | `ExcelJS.stream.xlsx.WorkbookWriter` + `PassThrough` + `.commit()` | O(1) memoria RAM constante | Route Handler streaming en chunks |
| **Lectura / Importación** | `workbook.xlsx.load(arrayBuffer)` | Rápido, validación tipada | Cliente o Servidor (FormData) |

---

## 2. Requisitos y Reglas Obligatorias en Toda Hoja de Cálculo

1. **Colores en Formato ARGB de 8 Dígitos:** ExcelJS exige estrictamente formato hexadecimal ARGB (`AARRGGBB`). Los códigos CSS tradicionales de 6 dígitos (`#RRGGBB` o `RRGGBB`) causan corrupción del archivo o fondos en blanco. Ejemplo: `FF1F4E78` (Azul), `FFFFFFFF` (Blanco).
2. **Celdas Fusionadas (`mergeCells`):** Escribir valor y estilos **ÚNICAMENTE en la celda superior izquierda** (top-left master anchor). Las celdas secundarias dentro del rango son de solo lectura (`MergedCell`).
3. **Fórmulas Nativas en Lugar de Resultados Hardcodeados:** Almacenar fórmulas como `{ formula: 'SUM(D4:D20)' }` para que la hoja recalcule dinámicamente si el usuario edita datos en Excel. Opcionalmente incluir `result` para previsualizadores web.
4. **Sanitización del Nombre de Hoja:** Máximo 31 caracteres. Eliminar obligatoriamente los caracteres prohibidos por Excel: `\`, `/`, `?`, `*`, `[`, `]`, `:`.
5. **Formato Numérico Contable (`numFmt`):** Los valores monetarios y numéricos deben guardarse como tipo `number` primitivo y formatearse con `numFmt`. Prohibido formatear números como strings (`"$ 1500"`).
6. **Líneas de Cuadrícula Visibles:** Siempre declarar `{ views: [{ showGridLines: true }] }` al crear la hoja para evitar que Excel oculte la cuadrícula por defecto.
7. **Auto-Ajuste Ergonómico de Columnas:** Calcular el ancho en base al contenido más largo (+ margen de 4 caracteres), acotando entre un mínimo (10-12) y un máximo (45-55) para prevenir columnas microscópicas o infinitas.
8. **Alturas Dinámicas para Texto Multilínea (`wrapText`):** Cuando una fila contiene celdas con saltos de línea (`\n`), calcular su altura proporcionalmente: `row.height = Math.max(22, totalLineas * 16 + 6)`.

---

## 3. Guía Rápida de Implementación

### A. Generación y Descarga en Cliente (Navegador)

```typescript
import ExcelJS from 'exceljs';

export async function descargarReporteCliente() {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Mi Empresa';
  workbook.created = new Date();

  const worksheet = workbook.addWorksheet('Resumen', {
    views: [{ showGridLines: true }],
  });

  // Configuración de columnas
  worksheet.columns = [
    { header: 'Código', key: 'codigo', width: 14 },
    { header: 'Descripción', key: 'descripcion', width: 32 },
    { header: 'Precio Unitario', key: 'precio', width: 18 },
  ];

  // Estilo de encabezado (Fila 1)
  const filaHeader = worksheet.getRow(1);
  filaHeader.height = 24;
  filaHeader.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  filaHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E78' } };
  filaHeader.alignment = { horizontal: 'center', vertical: 'middle' };

  // Agregar fila de datos
  const row = worksheet.addRow({
    codigo: 'PRD-001',
    descripcion: 'Servicio de Consultoría Técnica',
    precio: 1450.5,
  });

  // Formato contable nativo
  row.getCell('precio').numFmt = '"$"#,##0.00;[Red]("$"#,##0.00);"-"';
  row.getCell('precio').alignment = { horizontal: 'right', vertical: 'middle' };

  // Escribir a buffer y disparar descarga
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'reporte.xlsx';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
```

### B. Generación en Servidor Next.js (App Router Route Handler)

```typescript
// app/api/exportar/route.ts
import { NextResponse } from 'next/server';
import ExcelJS from 'exceljs';

export const runtime = 'nodejs'; // Obligatorio para ExcelJS
export const dynamic = 'force-dynamic';

export async function GET() {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Datos');

  worksheet.columns = [
    { header: 'ID', key: 'id', width: 10 },
    { header: 'Nombre', key: 'nombre', width: 30 },
  ];

  worksheet.addRow({ id: 1, nombre: 'Registro A' });

  const buffer = await workbook.xlsx.writeBuffer();

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="datos.xlsx"',
    },
  });
}
```

---

## 4. Fórmulas Nativas y Conversión de Columnas

Para generar rangos dinámicos en fórmulas (como `=SUM(D4:D50)` o `=COUNTA(A4:A50)`):

```typescript
export function numeroAColumnaExcel(n: number): string {
  let resultado = '';
  while (n > 0) {
    const resto = (n - 1) % 26;
    resultado = String.fromCharCode(65 + resto) + resultado;
    n = Math.floor((n - 1) / 26);
  }
  return resultado;
}

// Uso:
const colLetra = numeroAColumnaExcel(4); // 'D'
worksheet.getCell(`D51`).value = { formula: `SUM(D4:D50)` };
```

---

## 5. Documentación Detallada (Subdocumentos de Referencia)

Para detalles técnicos avanzados, consultar las guías complementarias en `references/`:

- [Estilos, Paletas ARGB y Formateo Contable](references/estilos-y-formatos.md): Diccionario completo de `numFmt`, bordes, alineación, saltos de línea y celdas fusionadas.
- [Rutas Next.js y Streaming con WorkbookWriter](references/streaming-y-rutas-nextjs.md): Manejo de grandes volúmenes (> 50,000 filas) sin consumir memoria RAM, puentes de streams Node a Web `ReadableStream`.
- [Lectura, Parseo e Importación](references/lectura-y-parseo-excel.md): Procesamiento de archivos `.xlsx` subidos por usuarios y normalización segura del tipo `CellValue`.

---

## 6. Ejemplos Prácticos Completos

- [Exportador Reutilizable para Clientes React](examples/exportador-cliente.ts): Componente/función utilitaria genérica con tipado estricto `<T>`.
- [Route Handler de Streaming Masivo](examples/route-handler-streaming.ts): Ejemplo listo para producción con `PassThrough` y `.commit()` continuo.

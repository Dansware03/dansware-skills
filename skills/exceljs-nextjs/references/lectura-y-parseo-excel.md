# Lectura, Parseo e Importación de Archivos Excel con ExcelJS

Guía para recibir, leer y procesar hojas de cálculo subidas por usuarios en Next.js con TypeScript, tanto en el cliente como en el servidor.

---

## 1. Patrón en Cliente: Parseo Directo en el Navegador

Permite validar la estructura del archivo antes de enviarlo a la API, ahorrando ancho de banda y ofreciendo feedback inmediato:

```typescript
import ExcelJS from 'exceljs';

export interface FilaImportada {
  codigo: string;
  nombre: string;
  precio: number;
}

/**
 * Lee un archivo .xlsx desde un File de input HTML y retorna datos tipados
 */
export async function parsearExcelDesdeInput(archivo: File): Promise<FilaImportada[]> {
  const arrayBuffer = await archivo.arrayBuffer();
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(arrayBuffer);

  const worksheet = workbook.worksheets[0];
  if (!worksheet) {
    throw new Error('El archivo no contiene ninguna hoja de cálculo.');
  }

  const filas: FilaImportada[] = [];

  // Recorrer filas omitiendo encabezados (comenzando en fila 2)
  worksheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    if (rowNumber === 1) return; // Omitir encabezado

    const codigo = extraerTextoCelda(row.getCell(1));
    const nombre = extraerTextoCelda(row.getCell(2));
    const precio = extraerNumeroCelda(row.getCell(3));

    if (codigo && nombre) {
      filas.push({ codigo, nombre, precio });
    }
  });

  return filas;
}
```

---

## 2. Patrón en Servidor: Procesamiento en Route Handler (FormData)

```typescript
// app/api/importar-catalogo/route.ts
import { NextResponse } from 'next/server';
import ExcelJS from 'exceljs';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('archivo') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No se subió ningún archivo' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(arrayBuffer);

    const worksheet = workbook.getWorksheet(1); // Primera hoja
    if (!worksheet) {
      return NextResponse.json({ error: 'Hoja vacía' }, { status: 400 });
    }

    const registros: Record<string, unknown>[] = [];
    let headers: string[] = [];

    worksheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
      if (rowNumber === 1) {
        // Mapear encabezados
        headers = row.values as string[];
      } else {
        const item: Record<string, unknown> = {};
        row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
          const headerKey = headers[colNumber];
          if (headerKey) {
            item[headerKey] = normalizarValorCelda(cell.value);
          }
        });
        registros.push(item);
      }
    });

    return NextResponse.json({ total: registros.length, registros });
  } catch (error) {
    console.error('Error importando Excel:', error);
    return NextResponse.json({ error: 'Error procesando el archivo' }, { status: 500 });
  }
}
```

---

## 3. Extracción Segura de Valores de Celdas (`CellValue`)

En ExcelJS, `cell.value` es un tipo de unión complejo (`CellValue`) que puede contener objetos o tipos primitivos:

| Tipo de Contenido | Estructura en `cell.value` | Cómo Extraer el Valor Real |
| :--- | :--- | :--- |
| **Primitivo** | `string \| number \| boolean \| Date` | Uso directo |
| **Fórmula** | `{ formula: string, result?: any }` | `cell.value.result ?? cell.value.formula` |
| **Texto Enriquecido** | `{ richText: [{ text: string, font?: ... }] }` | Unir textos: `cell.value.richText.map(t => t.text).join('')` |
| **Hipervínculo** | `{ text: string, hyperlink: string }` | `cell.value.text` |
| **Error** | `{ error: '#N/A' \| '#VALUE!' \| ... }` | Tratar como `null` o reportar error |

### Helper Universal de Normalización:

```typescript
import ExcelJS from 'exceljs';

export function normalizarValorCelda(valor: ExcelJS.CellValue): string | number | boolean | Date | null {
  if (valor === null || valor === undefined) return null;

  // Primitivos directos
  if (typeof valor === 'string' || typeof valor === 'number' || typeof valor === 'boolean') {
    return valor;
  }

  // Fechas nativas
  if (valor instanceof Date) {
    return valor;
  }

  // Fórmulas
  if (typeof valor === 'object' && 'formula' in valor) {
    return (valor as { result?: any }).result ?? null;
  }

  // Texto Enriquecido
  if (typeof valor === 'object' && 'richText' in valor) {
    return (valor as { richText: { text: string }[] }).richText.map((t) => t.text).join('');
  }

  // Hipervínculos
  if (typeof valor === 'object' && 'hyperlink' in valor) {
    return (valor as { text: string }).text;
  }

  return String(valor);
}

export function extraerTextoCelda(celda: ExcelJS.Cell): string {
  const norm = normalizarValorCelda(celda.value);
  return norm !== null ? String(norm).trim() : '';
}

export function extraerNumeroCelda(celda: ExcelJS.Cell): number {
  const norm = normalizarValorCelda(celda.value);
  if (typeof norm === 'number') return norm;
  if (typeof norm === 'string') {
    const limpio = norm.replace(/[^0-9.-]/g, '');
    const num = parseFloat(limpio);
    return isNaN(num) ? 0 : num;
  }
  return 0;
}
```

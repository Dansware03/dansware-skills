# Generación en Servidor, Rutas Next.js y Streaming con ExcelJS

Guía para implementar exportaciones de Excel de alto rendimiento en Next.js (App Router), mitigando problemas de memoria y optimizando la entrega al cliente.

---

## 1. Por qué y Cuándo Generar en el Servidor

| Criterio | Generación en Cliente (Navegador) | Generación en Servidor (Route Handler / Streaming) |
| :--- | :--- | :--- |
| **Tamaño de Datos** | < 2,000 filas | > 2,000 hasta cientos de miles de filas |
| **Consumo de Memoria** | RAM del dispositivo cliente | RAM del servidor (controlable vía streaming) |
| **Acceso a Base de Datos** | Datos previamente transferidos por API | Consulta directa en base de datos sin límite de payload |
| **Seguridad de Datos** | Expone campos sensibles en el cliente | Filtra columnas sensibles antes de empaquetar el archivo |
| **Impacto en UI** | Puede congelar el hilo principal de React | Cero bloqueo en la interfaz de usuario |

---

## 2. Configuración Esencial en Next.js App Router

ExcelJS depende de módulos nativos de Node.js (`stream`, `fs`, `buffer`). Por lo tanto:

1. **Runtime Node.js Obligatorio:** Debe ejecutarse en el runtime de Node.js, nunca en Edge runtime.
2. **Ruta Dinámica:** Las descargas no deben ser cacheadas estáticamente.

```typescript
// app/api/reportes/exportar/route.ts
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
```

---

## 3. Patrón 1: Buffer Clásico en Route Handler (< 10,000 filas)

Para reportes de tamaño moderado donde toda la información cabe cómodamente en memoria:

```typescript
// app/api/reportes/ventas/route.ts
import { NextResponse } from 'next/server';
import ExcelJS from 'exceljs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Sistema Administrativo';
    workbook.created = new Date();

    const worksheet = workbook.addWorksheet('Ventas');

    // Definición de columnas
    worksheet.columns = [
      { header: 'ID', key: 'id', width: 12 },
      { header: 'Cliente', key: 'cliente', width: 30 },
      { header: 'Fecha', key: 'fecha', width: 15 },
      { header: 'Monto Total', key: 'total', width: 18 },
    ];

    // Estilo de encabezados
    worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1F4E78' },
    };

    // Agregar filas
    const ventas = [
      { id: 'V-001', cliente: 'Acme Corp', fecha: '2026-11-17', total: 4500 },
      { id: 'V-002', cliente: 'Global Tech', fecha: '2026-11-17', total: 12800 },
    ];

    ventas.forEach((v) => {
      const row = worksheet.addRow(v);
      row.getCell('total').numFmt = '"$"#,##0.00;("$"#,##0.00);"-"';
    });

    // Generar buffer binario
    const buffer = await workbook.xlsx.writeBuffer();

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': 'attachment; filename="reporte_ventas.xlsx"',
      },
    });
  } catch (error) {
    console.error('Error generando archivo Excel:', error);
    return NextResponse.json(
      { error: 'Error al generar el reporte' },
      { status: 500 }
    );
  }
}
```

---

## 4. Patrón 2: Streaming de Gran Escala con `WorkbookWriter` (> 10,000 filas)

Cuando el reporte maneja decenas de miles de filas, crear un `Workbook` en memoria causará desbordamiento (`ERR_STRING_TOO_LONG` o caída por OOM). Se debe usar `ExcelJS.stream.xlsx.WorkbookWriter`:

```typescript
// app/api/reportes/historico-streaming/route.ts
import ExcelJS from 'exceljs';
import { PassThrough } from 'stream';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const passThroughStream = new PassThrough();

  // 1. Inicializar WorkbookWriter conectado al stream Node.js
  const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({
    stream: passThroughStream,
    useStyles: true,
    useSharedStrings: true,
  });

  const worksheet = workbook.addWorksheet('Auditoría Completa');
  worksheet.columns = [
    { header: 'ID Log', key: 'id', width: 14 },
    { header: 'Usuario', key: 'usuario', width: 28 },
    { header: 'Acción', key: 'accion', width: 35 },
    { header: 'Fecha Registro', key: 'fecha', width: 22 },
  ];

  // 2. Procesar y escribir de manera asíncrona
  (async () => {
    try {
      // Simular paginación o cursor de base de datos
      for (let i = 1; i <= 100000; i++) {
        const row = worksheet.addRow({
          id: `LOG-${i}`,
          usuario: `operador_${i % 20}@empresa.com`,
          accion: `Actualización de inventario SKU-${1000 + (i % 500)}`,
          fecha: new Date().toISOString(),
        });

        // REGLA CRÍTICA: .commit() libera la fila de la memoria RAM inmediatamente
        row.commit();

        // Ceder el control al event loop periódicamente para evitar saturar el thread
        if (i % 5000 === 0) {
          await new Promise((resolve) => setImmediate(resolve));
        }
      }

      // Finalizar la hoja y el libro
      worksheet.commit();
      await workbook.commit();
    } catch (error) {
      console.error('Error en streaming de Excel:', error);
      passThroughStream.destroy(error as Error);
    }
  })();

  // 3. Puente: Convertir Node.js PassThrough stream a Web API ReadableStream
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

  // 4. Retornar respuesta Web con transferencia en chunks
  return new Response(webStream, {
    status: 200,
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="auditoria_masiva.xlsx"',
      'Transfer-Encoding': 'chunked',
    },
  });
}
```

> **¡Atención! Reglas de Oro con `WorkbookWriter`:**
> - Cada fila DEBE invocar `row.commit()`. Si no se invoca, ExcelJS mantiene las referencias en RAM, anulando el beneficio del streaming.
> - Al terminar de poblar los datos, invoca `worksheet.commit()` y luego `await workbook.commit()`.
> - En modo streaming no se pueden editar celdas previas ya confirmadas (`committed`). Diseña la escritura de arriba hacia abajo secuencialmente.

---

## 5. Consumo en Componente Cliente de React (`'use client'`)

Patrón robusto con manejo de estados de carga, feedback de error y descarga automática:

```tsx
'use client';

import React, { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export function BotonExportarExcel({ endpoint, nombreArchivo }: { endpoint: string; nombreArchivo: string }) {
  const [cargando, setCargando] = useState(false);

  const ejecutarDescarga = async () => {
    try {
      setCargando(true);
      const respuesta = await fetch(endpoint, {
        method: 'GET',
      });

      if (!respuesta.ok) {
        throw new Error(`Error en el servidor: ${respuesta.statusText}`);
      }

      // Convertir respuesta a Blob
      const blob = await respuesta.blob();
      const url = window.URL.createObjectURL(blob);

      // Disparador de descarga nativa
      const link = document.createElement('a');
      link.href = url;
      link.download = nombreArchivo.endsWith('.xlsx') ? nombreArchivo : `${nombreArchivo}.xlsx`;
      document.body.appendChild(link);
      link.click();

      // Limpieza de memoria en el navegador
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast.success('Reporte descargado correctamente');
    } catch (error) {
      console.error('Error al descargar:', error);
      toast.error('No se pudo descargar el archivo Excel');
    } finally {
      setCargando(false);
    }
  };

  return (
    <button
      onClick={ejecutarDescarga}
      disabled={cargando}
      className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
    >
      {cargando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
      {cargando ? 'Generando archivo...' : 'Exportar a Excel'}
    </button>
  );
}
```

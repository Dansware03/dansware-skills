# Referencia de Estilos, Formatos y Celdas en ExcelJS

Guía técnica detallada para el formateo profesional, estilización visual y configuración de celdas en hojas de cálculo con ExcelJS y TypeScript.

---

## 1. Reglas de Colores ARGB (Alpha, Red, Green, Blue)

ExcelJS requiere estrictamente el formato hexadecimal **ARGB de 8 caracteres** (`AARRGGBB`). Los códigos hexadecimales CSS estándar de 6 caracteres (`#RRGGBB` o `RRGGBB`) fallan o generan colores opacos o corrompidos en el motor OpenXML.

```typescript
// ✅ CORRECTO: 8 caracteres hexadecimales con canal Alfa al inicio (FF = 100% opaco)
const colorBlanco = { argb: 'FFFFFFFF' };
const colorNegro = { argb: 'FF000000' };
const colorAzulCorporativo = { argb: 'FF1F4E78' };
const colorVerdeExito = { argb: 'FF00B050' };
const colorRojoAlerta = { argb: 'FFFF0000' };
const colorFondoZebra = { argb: 'FFF9F9F9' };

// ❌ INCORRECTO: Causa corrupción de archivo o renderizado en blanco
const colorInvalido1 = { argb: '#1F4E78' }; // El caracter '#' está prohibido en ExcelJS
const colorInvalido2 = { argb: '1F4E78' };  // Faltan los 2 caracteres del canal Alfa (FF)
```

---

## 2. Tipografía (`font`)

La propiedad `font` se aplica a celdas individuales o a filas enteras (`row.font`):

```typescript
cell.font = {
  name: 'Calibri',      // 'Segoe UI' | 'Arial' | 'Calibri' | 'Times New Roman'
  size: 11,             // Tamaño en puntos
  bold: true,           // Negrita
  italic: false,        // Cursiva
  underline: false,     // Subrayado (true | 'double' | false)
  strike: false,        // Tachado
  color: { argb: 'FFFFFFFF' },
};
```

---

## 3. Rellenos y Fondos (`fill`)

El tipo de relleno más común para celdas y encabezados es `'pattern'` con `'solid'`:

```typescript
// Fondo sólido uniforme
cell.fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FF1F4E78' }, // Color de fondo principal
};

// Limpiar relleno (fondo transparente)
cell.fill = {
  type: 'pattern',
  pattern: 'none',
};
```

---

## 4. Bordes (`border`)

Los bordes se definen por cada lado (`top`, `bottom`, `left`, `right`, `diagonal`):

```typescript
const bordeFino = { style: 'thin' as const, color: { argb: 'FFD9D9D9' } };
const bordeMedio = { style: 'medium' as const, color: { argb: 'FF1F4E78' } };
const bordeDoble = { style: 'double' as const, color: { argb: 'FF000000' } };

// Aplicación completa a celda
cell.border = {
  top: bordeFino,
  bottom: bordeFino,
  left: bordeFino,
  right: bordeFino,
};

// Borde inferior contable para totales (borde doble inferior)
cellTotales.border = {
  top: bordeFino,
  bottom: bordeDoble,
};
```

### Estilos de borde disponibles:
- `'thin'` (fino estándar)
- `'medium'` (grosor medio, ideal para cabeceras)
- `'thick'` (grueso destacado)
- `'double'` (doble línea, estándar contable de balances)
- `'dotted'`, `'dashed'`, `'dashDot'`, `'slantDashDot'`

---

## 5. Alineación y Ajuste de Texto (`alignment`)

```typescript
cell.alignment = {
  horizontal: 'left',   // 'left' | 'center' | 'right' | 'justify' | 'fill'
  vertical: 'middle',   // 'top' | 'middle' | 'bottom'
  wrapText: true,       // Salto de línea automático dentro de la celda
  indent: 1,            // Sangría de celda
  textRotation: 0,      // Rotación en grados (-90 a 90, o 255 para vertical)
};
```

> **Regla de Usabilidad:**
> - Textos, nombres, descripciones: `horizontal: 'left'`, `vertical: 'middle'`.
> - Códigos, IDs, fechas, estados: `horizontal: 'center'`, `vertical: 'middle'`.
> - Monedas, importes, cantidades numéricas: `horizontal: 'right'`, `vertical: 'middle'`.

---

## 6. Formatos Numéricos (`numFmt`)

El formato numérico nativo de Excel garantiza que los datos sigan siendo operables matemáticamente sin perder su máscara visual:

| Tipo | Máscara `numFmt` | Ejemplo Renderizado | Notas |
| :--- | :--- | :--- | :--- |
| **Moneda Entera** | `'"$"#,##0;[Red]("$"#,##0);"-"'` | `$150,000` o `-$25,000` | Negativos en rojo, ceros como guión |
| **Moneda con Decimales** | `'"$"#,##0.00;[Red]("$"#,##0.00);"-"'` | `$1,250.50` | Formato bancario estricto |
| **Moneda Local (COP/VES/USD)** | `'"USD "#,##0.00;[Red]"-USD "#,##0.00;"-"'` | `USD 1,500.00` | Prefijo de moneda explícito |
| **Número Entero** | `'#,##0'` | `15,420` | Separador de miles sin decimales |
| **Número Decimal** | `'#,##0.00'` | `3.14` | 2 decimales fijos |
| **Porcentaje** | `'0.0%'` | `15.5%` | **Almacenar como fracción `0.155`** |
| **Fecha Corta** | `'yyyy-mm-dd'` | `2026-11-17` | Formato ISO interoperable |
| **Fecha y Hora** | `'yyyy-mm-dd hh:mm'` | `2026-11-17 14:30` | 24 horas |
| **Texto Forzado** | `'@'` | `00124` | Mantiene ceros a la izquierda |

```typescript
// Ejemplo de aplicación
const celdaPrecio = row.getCell(3);
celdaPrecio.value = 15420.5; // Almacenar como NUMBER primitivo
celdaPrecio.numFmt = '"$"#,##0.00;("$"#,##0.00);"-"';
```

---

## 7. Celdas Fusionadas (`mergeCells`) y Gotchas

Al fusionar celdas (`worksheet.mergeCells('A1:C2')` o `worksheet.mergeCells(1, 1, 2, 3)`):

1. **Celda Maestra:** Solo la celda superior izquierda (top-left anchor) almacena el valor y estilo principal.
2. **Celdas Hijas (MergedCells):** Las celdas secundarias dentro del área combinada se convierten en instancias de `MergedCell`. Sus propiedades `.value` no deben asignarse directamente.
3. **Bordes en Rangos Combinados:** Para que el contorno del recuadro combinado no aparezca incompleto en Excel, es necesario iterar el perímetro de las celdas del rango o aplicar el borde a toda la fila/columna.

```typescript
// ✅ CORRECTO
worksheet.mergeCells('B2:E2');
const celdaTitulo = worksheet.getCell('B2');
celdaTitulo.value = 'RESUMEN EJECUTIVO';
celdaTitulo.alignment = { horizontal: 'center', vertical: 'middle' };
celdaTitulo.fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FF1F4E78' },
};
```

---

## 8. Fórmulas Nativas

ExcelJS escribe fórmulas directamente en el XML de OpenXML. No ejecuta un motor de cálculo interno en tiempo de ejecución.

### Asignación de Fórmula Simple:
```typescript
// Cadena directa
worksheet.getCell('C10').value = { formula: 'SUM(C2:C9)' };

// Con resultado precargado (recomendado para previsualizadores web)
worksheet.getCell('C10').value = {
  formula: 'SUM(C2:C9)',
  result: 45000,
};
```

### Conversión de Número de Columna a Letra:
Para construir rangos dinámicos en fórmulas (ej. `=SUM(H4:H25)`):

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
```

---

## 9. Dimensionamiento Inteligente de Columnas y Filas

Evita que los textos colisionen o aparezcan truncados (`###` o textos cortados):

```typescript
// 1. Cálculo dinámico de ancho con límites ergonómicos
worksheet.columns.forEach((columna) => {
  let maxLongitud = 10;
  columna.eachCell?.({ includeEmpty: false }, (celda) => {
    const valor = celda.value ? celda.value.toString() : '';
    // Si contiene saltos de línea (\n), tomar la línea más larga
    const lineas = valor.split('\n');
    lineas.forEach((l) => {
      if (l.length > maxLongitud) maxLongitud = l.length;
    });
  });
  // Margen de seguridad: caracteres + 4, mínimo 12, máximo 50
  columna.width = Math.min(Math.max(maxLongitud + 4, 12), 50);
});

// 2. Altura dinámica para celdas multilínea (wrapText)
const totalLineas = textoMultilinea.split('\n').length;
row.height = Math.max(22, totalLineas * 16 + 6);
```

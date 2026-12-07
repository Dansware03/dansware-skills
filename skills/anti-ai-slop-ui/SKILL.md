---
name: anti-ai-slop-ui
description: Guía práctica de diseño e ingeniería UI/UX para detectar y eliminar el aspecto genérico de interfaces generadas por IA ("AI slop"). Úsala al diseñar, implementar o auditar pantallas móviles (Jetpack Compose), aplicaciones Web y documentos/comprobantes generados (PDF, tickets de báscula/romana, imágenes de planilla).
---

# Anti-AI-Slop UI/UX: Estándares de Oficio y Diseño Limpio

Esta skill define criterios concretos para evitar que las interfaces de usuario, pantallas móviles, vistas web y documentos generados parezcan plantillas genéricas de IA ("AI slop"). El objetivo es lograr interfaces **sobrias, legibles, densas cuando corresponde y auténticas**, donde cada borde, color y palabra cumple una función real.

---

## 1. Señales Visuales de "AI Slop" (Qué detectar y eliminar)

| Señal de AI Slop | Por qué delata a la IA | Corrección de oficio |
|---|---|---|
| **Cajas dentro de cajas (*Boxes-inside-boxes*)** | Tarjetas con `BorderStroke` dentro de otras tarjetas con borde y sombra para agrupar cualquier dato. | Usa **espacio en blanco** y **líneas finas (*hairline rules*)** de `0.5dp–1dp` (`1px` en web) o un cambio sutil de superficie plana. |
| **Barras laterales de acento (*Single-sided accent bars*)** | Franjas verticales de color (`4dp` / `border-l-4`) pegadas al borde izquierdo de cada tarjeta sin valor jerárquico. | Elimina la barra lateral. Usa tipografía en negrita o un indicador semántico puntual solo si indica estado activo real. |
| **Sobrecarga de badges tipo "Skittles"** | Píldoras multicolores de alta saturación por toda la pantalla (azul, morado, naranja, verde, rosa compitiendo entre sí). | Reserva **1 solo color de acento primario** para los CTA principales. Usa texto plano, peso tipográfico o indicadores neutros/sobrios para metadatos. |
| **Píldoras por todas partes y radios desparejos (*Pill-everywhere / Mismatched radii*)** | Usar `CircleShape` / `rounded-full` en botones grandes, inputs y KPIs, o mezclar radios sin relación geométrica. | Aplica **radios concéntricos**: contenedor exterior `12dp` (`12px`), controles internos `8dp` (`8px`). Reserva la forma píldora únicamente para chips de filtro o etiquetas pequeñas puntuales. |
| **Jerarquía tipográfica tímida o plana** | Títulos, subtítulos y valores numéricos con tamaños y pesos casi idénticos (`14sp` regular vs `15sp` medium). | Crea **contraste tipográfico real**: cifras/títulos principales con peso fuerte (`Bold`/`SemiBold`) y tamaño claro frente a metadatos atenuados (`#526058` / `onSurfaceVariant`). |
| **Deriva de espaciado (*Spacing drift*)** | Paddings arbitrarios (`7dp`, `10dp`, `13dp`, `18dp`) que rompen el ritmo visual entre bloques. | Aplica una **grilla estricta de 4dp / 8dp** (`4, 8, 12, 16, 24, 32`). |
| **Emojis decorativos** | Emojis (`🚀`, `✨`, `📊`, `🐄`, `✅`) en títulos de sección, botones profesionales, estados vacíos o comprobantes. | Elimina emojis decorativos en UI profesional y documentos. Usa iconografía vectorial sobria (Material Symbols / Lucide) solo cuando aporte reconocimiento rápido. |
| **Contenedores pastel sobreteñidos** | Fondos verdes/azules/ámbar al 15–25% de opacidad en cada fila, KPI o cabecera, reduciendo el contraste y ensuciando el lienzo. | Usa lienzo neutro (`#FFFFFF` / `surface`) o superficies tenues neutras (`surfaceContainerLow`). Reserva el tinte suave solo para un estado de alerta/selección activo puntual. |

---

## 2. Errores Funcionales y de UX Típicos de IA

1. **Solo camino feliz (*Happy-path-only*):**
   - Pantallas que asumen que siempre hay datos, conexión y textos cortos.
   - **Regla:** Diseña siempre los 4 estados: **Cargando (*loading*)**, **Vacío (*empty*)**, **Error accionable (*error*)** y **Desbordamiento (*overflow*)** (textos largos con `ellipsis`/salto controlado y listas con scroll).
2. **Contraste WCAG deficiente:**
   - Texto gris claro sobre fondos pastel o sobre tarjetas tintadas.
   - **Regla:** Garantiza contraste mínimo **WCAG AA (4.5:1 para texto normal, 3:1 para texto grande e iconos)**.
3. **Objetivos táctiles `< 48dp`:**
   - Botones de acción, chips, iconos de borrar o controles de teclado apretados en `32dp` o `36dp`.
   - **Regla:** Todo elemento interactivo en móvil debe tener al menos **`48dp × 48dp`** de área táctil real.
4. **Escalado de escritorio en móvil (*Desktop-on-mobile*):**
   - Tablas de 6 columnas comprimidas, diálogos anchos con márgenes mínimos o botones críticos fuera del alcance del pulgar.
   - **Regla:** Prioriza flujo vertical, acciones principales en la zona inferior alcanzable con el pulgar y tarjetas/filas escaneables en una sola lectura.
5. **Texto de relleno verborreico (*Verbose AI filler copy*):**
   - Subtítulos obvios bajo cada encabezado (*"Aquí puedes ver y gestionar el historial completo de tus pesajes realizados..."*), diálogos con párrafos redundantes o etiquetas largas.
   - **Regla:** Si el título se explica solo, elimina el subtítulo. Usa microcopy directo, preciso y en español natural (2–5 palabras por etiqueta).

---

## 3. Reglas Específicas de Oficio por Plataforma

### 3.1 Mobile (Jetpack Compose / Android)

- **Estructura y separación:**
  - Reemplaza tarjetas anidadas con `BorderStroke` por filas limpias separadas con `HorizontalDivider(thickness = 0.5.dp)` o `1.dp` y `16.dp` de padding horizontal.
  - Si usas `Surface` o `Card`, apóyate en contraste sutil de superficie (`surface` vs `surfaceContainerLow`) antes que en bordes gruesos.
- **Grilla y radios concéntricos:**
  - Espaciados estrictos en múltiplos de `4.dp` / `8.dp` (`4.dp`, `8.dp`, `12.dp`, `16.dp`, `24.dp`).
  - Contenedores exteriores `12.dp` (`RoundedCornerShape(12.dp)`); controles interiores (botones, inputs, teclados) `8.dp` (`RoundedCornerShape(8.dp)`).
- **Tipografía y números:**
  - Usa `fontFeatureSettings = "tnum"` (números tabulares) en todos los pesos, cantidades, precios y KPIs para evitar saltos horizontales al actualizar cifras.
  - Diferencia claramente valor primario (`Bold`, alto contraste) vs etiqueta secundaria (`Medium`/`Regular`, color atenuado).
- **Color y ergonomía:**
  - Máximo **1 color de acento primario** reservado para el CTA principal y el indicador activo.
  - Objetivos táctiles `>= 48.dp` y retroalimentación háptica (`HapticFeedbackType`) en teclados numéricos y confirmaciones críticas.

### 3.2 Web (HTML / CSS / Tailwind / React)

- **Superficies y bordes:**
  - Evita combinar simultáneamente fondo tintado + borde grueso + sombra pronunciada. Elige **1** mecanismo de separación: línea fina `1px` (`border-neutral-200`), o cambio de fondo neutro, o espaciado generoso.
- **Grilla y radios:**
  - Mantén escala estricta de `4px`/`8px` (`gap-2`, `gap-4`, `p-4`, `p-6`).
  - Aplica relación concéntrica: si el contenedor es `rounded-xl` (`12px`) con `p-2` (`8px`), los botones internos deben ser `rounded-lg` (`8px`).
- **Tablas y métricas:**
  - Aplica `tabular-nums` (`font-variant-numeric: tabular-nums`) y alineación a la derecha en columnas numéricas.
  - Prevé `min-w-0` y `truncate` o `line-clamp` para evitar roturas de layout con nombres largos.
- **Copy y estados:**
  - Skeletons sobrios sin brillos exagerados; estados vacíos con 1 título corto + 1 acción clara (sin ilustraciones gigantes ni párrafos de relleno).

### 3.3 Documentos Generados, PDFs e Imágenes de Comprobantes (Planillas / Tickets de Romana)

Los comprobantes, planillas de pesaje (imagen WhatsApp o PDF Carta) y recibos deben lucir como **documentos contables o tickets de báscula reales impresos con oficio**, nunca como capturas de tarjetas web redondeadas.

- **Lienzo y tinta:**
  - Papel blanco limpio (`#FFFFFF`), tinta principal oscura (`#111814`), tinta secundaria/etiquetas (`#526058`).
  - **Prohibido** encerrar encabezados, tablas y totales en múltiples cajas redondeadas anidadas con fondos pastel.
- **Líneas y ritmo tabular:**
  - Usa **líneas horizontales y verticales nítidas (*hairline rules*, `1px–2px`)** para estructurar encabezado, columnas y totales.
  - Si la tabla es densa, usa un sombreado cebra (*zebra striping*) casi imperceptible (`#F7F9F8`) solo en filas pares para guiar la vista.
- **Uso estricto del color:**
  - **1 solo acento institucional** (ej. verde bosque `#14452F`) reservado exclusivamente para la línea de encabezado y los totales de columna / cierre.
  - Usa un tono cálido sobrio únicamente si necesitas distinguir el **Total a Pagar** monetario al pie del documento.
- **Anatomía de datos:**
  - Encabezados de columna declarativos y concisos (`N° | Kilos (kg) | Anim.` o `N° | Kilos (kg)`).
  - Números tabulares alineados a la derecha; total inmediato de columna (`Total:`) justo debajo de las filas reales (sin filas fantasma).
  - Resumen vertical limpio al pie del documento.

---

## 4. Checklists Accionables (Hacer / No Hacer)

### Checklist Rápido de Auditoría Pre-Entrega

#### ✅ HACER (Do)
- [ ] **Aplicar grilla 4/8dp:** Todo padding, margen y `Arrangement.spacedBy` es múltiplo de `4dp` (`4, 8, 12, 16, 24, 32`).
- [ ] **Usar radios concéntricos:** `12dp` exterior, `8dp` interior (sin mezclar radios arbitrarios).
- [ ] **Separar con aire y líneas finas:** Usar `HorizontalDivider` (`0.5dp–1dp`) y whitespace en lugar de tarjetas dentro de tarjetas.
- [ ] **Forzar números tabulares:** `tnum` / `tabular-nums` en todo peso, conteo, monto o tabla.
- [ ] **Limitar el color de acento:** 1 acento primario para CTAs y totales críticos; el resto en escala neutra con alto contraste.
- [ ] **Validar ergonomía y accesibilidad:** Objetivos táctiles `>= 48dp` en móvil y contraste WCAG AA (`>= 4.5:1`).
- [ ] **Cubrir los 4 estados:** Verificar `loading`, `empty`, `error` y textos/números largos (`overflow`).
- [ ] **Redactar microcopy seco y claro:** Etiquetas directas en español sin explicaciones obvias.

#### ❌ NO HACER (Don't)
- [ ] **No anidar tarjetas con bordes:** Nunca metas una `Card` con `BorderStroke` dentro de otra `Card` con borde.
- [ ] **No usar barras laterales de acento gratuitas:** Evita franjas verticales de color a la izquierda de las tarjetas.
- [ ] **No abusar de píldoras ("Skittles"):** No conviertas cada estado, categoría o KPI en una cápsula de color saturado.
- [ ] **No usar `CircleShape` en todo:** No redondees al máximo botones rectangulares, inputs o contenedores de métricas.
- [ ] **No poner emojis decorativos:** Cero emojis en encabezados, botones, diálogos o comprobantes generados.
- [ ] **No teñir todo con pastel:** Evita fondos verdes/azules/amarillos suaves en cada bloque o cabecera de documento.
- [ ] **No escribir relleno de IA:** Elimina subtítulos obvios como *"Visualiza aquí el detalle de..."* o *"Presiona el botón para continuar"*.
- [ ] **No dejar tablas o recibos como tarjetas web:** En PDFs e imágenes de planilla, usa papel blanco, reglas finas y tipografía contable real.

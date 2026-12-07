---
name: diseno-ui-anti-ia
description: >-
  Guía y auditoría de diseño UI/UX artesanal anti-IA para aplicaciones web modernas.
  Úsala siempre que diseñes, audites o refactorices interfaces, landing pages, paneles
  o componentes para eliminar patrones genéricos de IA (AI slop) y lograr un acabado
  editorial, intencional y humano.
---

# Diseño UI/UX Artesanal (Anti-IA)

Esta skill define estándares estrictos para detectar y erradicar los patrones repetitivos
que generan las IAs (como Google AI Studio, v0 o LLMs por defecto) y transformar cualquier
interfaz en un producto con dirección de arte real, jerarquía clara y cero clichés.

Consulta [patrones-ia-evitar.md](./references/patrones-ia-evitar.md) para ver ejemplos
detallados de qué eliminar y cómo reemplazarlo en Tailwind CSS v4 y React.

## 1. Los Patrones Repetitivos de la IA ("AI Slop") que Debes Eliminar

1. **Gradientes Neón / Índigo-Púrpura y Blobs Difuminados:** Fondos oscuros con halos radiales violetas/azules decorativos detrás de cada título.
2. **Fatiga de Bordes ("Caja dentro de Caja"):** Encerrar cada sección, grid, tarjeta y sub-tarjeta en `border border-white/10 rounded-2xl` en lugar de usar espacio negativo y contraste de superficie.
3. **Cinta Transportadora Simétrica:** Hero centrado -> 3 tarjetas idénticas con ícono en cajita redondeada -> sección dividida 50/50 -> footer.
4. **Sobredosis de Glassmorphism:** `backdrop-blur` y transparencias apiladas que reducen el contraste de lectura sin aportar jerarquía.
5. **Epidemia de Eyebrows y Puntos Decorativos:** Etiquetas en mayúsculas con `tracking-widest` encima de cada título y bolitas de estado (`animate-pulse`) puramente ornamentales.
6. **Tipografía Sin Carácter:** Usar la misma fuente con pesos y `letter-spacing` por defecto, sin contraste de escala ni `tabular-nums` en cifras/horarios.
7. **Microcopys Genéricos y Métricas Inventadas:** Textos vacíos ("Tu mejor experiencia...", "Soluciones integrales") o contadores falsos.
8. **UI Invisible en Móvil / Accesibilidad Rota:** Acciones ocultas solo en `:hover`, contraste insuficiente en textos secundarios y ausencia de `:focus-visible`.

## 2. Reglas de Diseño Artesanal

### Paleta y Superficies
- Define tokens en `:root` (`app/globals.css`) y úsalos consistentemente: **1 fondo base**, **1-2 superficies elevadas** con diferencia tonal real, **1 color de marca** y **1 acento funcional** reservado únicamente para la acción principal y estados activos.
- Elimina al menos el **50% de los bordes**: agrupa mediante espaciado generoso (`py-20`, `gap-8`), ritmo tipográfico y cambios sutiles de fondo entre bandas.

### Tipografía y Jerarquía
- Aplica `tracking-tight` (`-0.025em` / `-0.03em`) y `leading-[1.05]` en titulares grandes (`h1`, `h2`) para compactar el bloque visual.
- Usa `tabular-nums` en relojes, frecuencias, horarios, precios y contadores para evitar saltos visuales.
- Limita las etiquetas superiores (*eyebrows*) a un máximo de 1-2 lugares estratégicos en toda la página; usa texto directo y concreto.

### Composición y Ritmo
- Rompe la simetría: combina un Hero con alineación editorial fuerte y punto focal real (fotografía auténtica o reproductor/herramienta principal) con bandas alternadas (lista editorial, grid asimétrico, fila horizontal).
- No pongas tarjetas dentro de tarjetas. Si un bloque ya tiene fondo elevado, sus elementos internos deben respirar con espacio o divisores simples (`divide-y`), no con otra caja con borde.
- Muestra contenido real del dominio (locutores, horarios reales, comercios reales, controles útiles) por encima de adornos abstractos.

### Interacción, Movimiento y Accesibilidad
- Nunca uses `transition-all`. Anima solo propiedades compuestas (`transform`, `opacity`) o colores específicos (`transition-colors duration-200`).
- Garantiza `:focus-visible` de alto contraste en cada botón, enlace y control interactivo.
- Respeta `prefers-reduced-motion: reduce` y asegura que toda acción importante sea accesible con un toque en móvil (sin depender de `hover`).

## 3. Flujo de Auditoría y Refactorización UI

Al recorrer cualquier vista o componente existente:
1. **Inspeccionar:** Lee el archivo completo del componente/página e identifica qué patrones de la Sección 1 están presentes.
2. **Consultar Modern Web Guidance:** Verifica prácticas HTML/CSS modernas (diálogos nativos, `overflow-x: clip`, `text-wrap: balance`, contraste, accesibilidad) antes de editar.
3. **Simplificar y Elevar:** Reduce contenedores redundantes, ajusta jerarquía tipográfica, limpia copy genérico, unifica tokens y mejora estados táctiles/teclado.
4. **Verificar:** Ejecuta `npm run typecheck`, `npm run lint` y `npm run build` confirmando 0 errores y 0 advertencias.

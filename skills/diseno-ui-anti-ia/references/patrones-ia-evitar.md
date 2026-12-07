# Patrones Repetitivos de IA vs. Soluciones Artesanales

Referencia práctica para auditar componentes React + Tailwind CSS v4.

## 1. Tarjetas dentro de Tarjetas -> Superficies Limpias
- **Patrón IA:** `<div className="rounded-2xl border border-white/10 bg-white/5 p-6"><div className="rounded-xl border border-white/10 bg-black/40 p-4">...</div></div>`
- **Corrección:** Usa un solo contenedor por unidad semántica o elimina el borde externo usando únicamente cambio de superficie y padding amplio. Para listas dentro de una sección, usa `divide-y divide-white/8` en lugar de N cajas redondeadas idénticas.

## 2. Eyebrows en Cada Sección -> Jerarquía Tipográfica Directa
- **Patrón IA:** Poner `<span className="text-xs font-bold uppercase tracking-[0.2em] text-amber-400">NUESTROS SERVICIOS</span>` encima de cada `<h2>`.
- **Corrección:** Deja que el `<h2>` hable por sí solo con buen tamaño, peso y `tracking-tight`, acompañado si acaso de una línea descriptiva breve debajo. Reserva los badges/etiquetas para estados reales (ej. `EN VIVO`, horarios o categorías funcionales).

## 3. Ícono Flotante en Cajita Redondeada -> Contenido Primero
- **Patrón IA:** Cada bloque de una grilla de 3 columnas empieza con `<div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-400/10 text-amber-400"><Icon /></div>`.
- **Corrección:** Usa numeración editorial (`01`, `02`), fotografías reales del dominio, o integra el ícono inline junto al título/dato solo cuando aporte comprensión inmediata.

## 4. Transiciones y Contención
- **Patrón IA:** `transition-all duration-300 hover:scale-105` en tarjetas grandes.
- **Corrección:** `transition-[transform,border-color,background-color] duration-200` o `transition-colors duration-200`. Evita escalar tarjetas completas con texto denso (emborrona fuentes y mueve el layout vecino); aplica el cambio en el borde, el fondo o la imagen interna (`group-hover:scale-[1.03]`).

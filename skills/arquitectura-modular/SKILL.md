---
name: arquitectura-modular
description: Directrices estrictas de diseño, enrutamiento (App Router) y organización de código modular orientado a dominios para aplicaciones Next.js + Supabase. Úsala al estructurar módulos, Server Actions, esquemas Zod y páginas delgadas.
---

# Arquitectura Modular Orientada a Dominios (Next.js + Supabase)

Esta Skill define un estándar arquitectónico modular basado en **Next.js App Router** y **Supabase**, siguiendo el principio de menor esfuerzo pragmático (menos archivos, cero abstracciones innecesarias y estricto apego al esquema de base de datos validado).

## 1. Visión General y Mapa de Carpetas

El código se divide en tres áreas principales (`app/`, `modulos/` y `compartido/`):

```text
src/
├── app/            # Enrutamiento (Páginas delgadas)
│   ├── (acceso)/   # Rutas públicas (Login, recuperación)
│   └── (sistema)/  # Rutas privadas (Panel principal y módulos)
├── modulos/        # Lógica de Negocio (Dominios del proyecto)
│   ├── <dominio-a>/
│   ├── <dominio-b>/
│   └── <dominio-c>/
└── compartido/     # UI base (shadcn/ui), utilidades, guardias y layouts
```

## 2. Estructura Interna Obligatoria por Módulo

Si modificas o creas código dentro de un módulo (ej. `modulos/pedidos/`), mantén esta jerarquía sin inventar carpetas innecesarias:

- **`tipos/`**: Interfaces TypeScript alineadas exactamente con los tipos devueltos por Supabase.
- **`esquemas/`**: Esquemas Zod con los mismos nombres de columnas de la base de datos.
- **`servicios/`**: Server Actions (`"use server"`). Único lugar donde se ejecutan consultas y mutaciones a Supabase.
- **`componentes/`**: UI específica del módulo. Formularios con `react-hook-form` + `zod`.

## 3. Reglas de Negocio y Arquitectura

1. **Anti-Invención de BD:** Las Server Actions deben consumir estrictamente las tablas y columnas validadas del esquema existente. **No inventes tablas ni columnas no solicitadas.**
2. **Cero Lógica en el Enrutador:** Los archivos `page.tsx` en `app/` son *Thin Pages*: solo extraen parámetros de la URL, verifican sesión/rol y renderizan el componente del módulo correspondiente.
3. **Consistencia de Idioma:** Mantén un idioma consistente en identificadores, esquemas, Server Actions y comentarios según la convención del proyecto.
4. **Revalidación Directa:** Tras cualquier mutación en `servicios/` (Insert/Update/Delete), invoca `revalidatePath()` para mantener sincronizada la UI sin estado complejo en cliente.
5. **Branding por Tokens:** Evita colores quemados (ej. `bg-blue-500`); usa variables semánticas del sistema de diseño (`bg-primary`, `bg-background`, `text-card-foreground`).

## 4. Patrón de Resolución de Errores (Anti-adivinanza)

Si una Server Action o componente falla por un error de Supabase o Next.js, **DETENTE**. No iterar a ciegas. Lee el log, revisa la documentación oficial de Supabase/Next.js y aplica la solución de raíz en un solo intento.

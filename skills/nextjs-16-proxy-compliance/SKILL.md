---
name: nextjs-16-proxy-compliance
description: "Guía de cumplimiento para la arquitectura de Proxy (proxy.ts, antes middleware.ts) en Next.js 16+. Usar al crear o auditar proxy.ts, migrar middleware.ts, configurar skipProxyUrlNormalize o refrescar sesiones en el límite de red."
---

# Next.js 16 Proxy Compliance

Esta instrucción detalla el cambio arquitectónico introducido en Next.js 16 donde la capa de "Middleware" ha evolucionado y sido renombrada a "Proxy" (`proxy.ts`), ejecutándose en el runtime de Node.js para hacer explícito el límite de red.

## 🚀 Cambios Principales

A partir de Next.js 16, el archivo `middleware.ts` ha sido renombrado a `proxy.ts` para reflejar mejor su función como capa de enrutamiento y límite de red.

### 1. Renombrado de Archivos

- **Anterior**: `middleware.ts` | `middleware.js`
- **Nuevo**: `proxy.ts` | `proxy.js`
- **Ubicación**: Sigue siendo la raíz del proyecto o dentro de `src/`.

### 2. Cambios en la Firma de Exportación

La función principal que maneja las peticiones ya no debe exportarse como `middleware`, sino como `proxy`.

```typescript
// ✅ Correcto (Next.js 16)
export async function proxy(request: NextRequest) {
  // Lógica de enrutamiento/auth ligera
}
```

### 3. Configuración del Segmento

Las opciones de configuración en el objeto `config` han cambiado sus nombres para coincidir con la nueva terminología:

- `skipMiddlewareUrlNormalize` ➡️ `skipProxyUrlNormalize`

## 🛠️ Reglas para el Asistente (Antigravity)

1.  **Validar Versión**: Antes de sugerir renombrar un archivo `proxy.ts`, verifica `package.json`. Si la versión de `next` es >= 16.0.0, **no pidas renombrarlo a middleware**.
2.  **Arquitectura de Red**: Reconoce que `proxy.ts` es el estándar para:
    - Manipulación ligera de peticiones.
    - Manejo de cabeceras y cookies.
    - Redirecciones y reescrituras (rewrites).
    - Session refreshing (especialmente con Supabase SSR).
3.  **Lógica de Negocio**: Si detectas lógica pesada en `proxy.ts`, recomienda moverla a Server Components o Route Handlers, manteniendo el `proxy` ligero en el límite de red (ejecutándose en runtime Node.js).

## 📄 Referencias

- [Next.js Documentation: Renaming Middleware to Proxy](https://nextjs.org/docs/messages/middleware-to-proxy)
- [Antigravity Skills Doc](https://antigravity.google/docs/skills)

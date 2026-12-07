---
name: deploy-to-netlify
description: Despliegue de aplicaciones Next.js en Netlify. Usar cuando el usuario pida desplegar el proyecto, publicar a producción, crear un preview deployment, configurar Netlify CLI o gestionar variables de entorno para Netlify.
license: MIT
metadata:
  version: '1.0.0'
---

# Despliegue en Netlify (Next.js)

Guía universal para desplegar y gestionar aplicaciones Next.js en Netlify usando **Netlify CLI**, el archivo de configuración `netlify.toml` (cuando se requiera) y el servidor MCP de Netlify.

---

## 1. Configuración Base (Zero-Config y `netlify.toml`)

Netlify detecta automáticamente aplicaciones Next.js (v13.5 a v16+) y aplica el runtime oficial basado en **OpenNext** sin configuración manual. **No es necesario** instalar ni declarar `@netlify/plugin-nextjs` en `netlify.toml` salvo que necesites fijar una versión específica del adaptador (práctica no recomendada por Netlify para recibir mejoras automáticas).

Si necesitas personalizar el build o fijar la versión de Node.js (Next.js 16 requiere **Node.js 20.9+**):

```toml
[build]
  command = "npm run build"
  publish = ".next"

[build.environment]
  NODE_VERSION = "20"
```

---

## 2. Variables de Entorno en Netlify

Configura las variables requeridas por tu aplicación (por ejemplo, si usas Supabase u otros servicios):

```bash
netlify env:set NEXT_PUBLIC_SUPABASE_URL "https://xxx.supabase.co"
netlify env:set NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY "sb_pub_xxx"
```

---

## 3. Flujo de Despliegue con Netlify CLI

### Paso 1: Verificar Estado de Autenticación

```bash
netlify status
```

### Paso 2: Vincular el Proyecto (si no está vinculado)

```bash
# Vincular con un sitio existente o crear uno nuevo
netlify link
# o inicializar uno nuevo:
netlify init
```

### Paso 3: Validar Build Local Antes de Desplegar

Siempre ejecuta la validación completa en local:

```bash
npm run format
npm run lint
npm run build
```

### Paso 4: Desplegar

#### A. Despliegue de Prueba / Vista Previa (Draft / Preview)

Genera una URL temporal para pruebas:

```bash
netlify deploy --build
```

#### B. Despliegue a Producción (Live)

Despliega directamente a la URL final de producción:

```bash
netlify deploy --prod --build
```

---

## 4. Uso de Herramientas MCP de Netlify

Si las herramientas MCP de Netlify están disponibles (`ServerName: "netlify"`):

- `netlify-project-services-reader`: Consultar configuración del sitio y estado.
- `netlify-deploy-services-reader`: Consultar historial de despliegues y logs.
- `netlify-deploy-services-updater`: Disparar o reintentar builds.

---

## 5. Reglas y Buenas Prácticas para Netlify

1. **Evitar características propietarias de Vercel:** No utilizar APIs exclusivas de Vercel Edge que no sean compatibles con Node.js / Netlify Functions estándar.
2. **Turbopack y Next.js Build:** El comando `npm run build` genera el artefacto compatible que el runtime oficial de Netlify (basado en OpenNext) adapta automáticamente a la infraestructura de Netlify sin configuración manual.
3. **Reportar URLs:** Siempre entregar al usuario el enlace generado del Preview o Production deploy al finalizar la tarea.

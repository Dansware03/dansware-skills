---
name: nextjs-16-password-recovery
description: "Estándares y soluciones para el flujo de recuperación de contraseñas, PKCE (exchangeCodeForSession) y manejo correcto de cookies con NextResponse.redirect en Next.js 16 y @supabase/ssr. Usar al implementar auth callbacks, restablecimiento de claves o redirecciones con sesión."
---

# 🔑 Recuperación de Contraseñas y PKCE — Next.js 16 + Supabase SSR

Este Skill documenta el estándar de implementación para flujos de autenticación PKCE (Proof Key for Code Exchange) y restablecimiento de contraseñas utilizando Next.js 16 (App Router) y la librería `@supabase/ssr`.

---

## 1. El Problema de Pérdida de Cookies con `NextResponse.redirect`

En Next.js 15 y 16, cuando ejecutas `supabase.auth.exchangeCodeForSession(code)` dentro de un manejador de ruta (Route Handler), `@supabase/ssr` intenta escribir las cookies de sesión llamando al store global `cookies()` de `next/headers`.

Sin embargo, si luego creas y retornas una redirección mediante `NextResponse.redirect(url)`, Next.js genera una **nueva instancia de respuesta HTTP** que **no hereda automáticamente las cookies mutadas en el store global** durante la misma petición. El navegador realiza la redirección pero descarta las cookies de sesión, forzando al usuario a volver a iniciar sesión.

---

## 2. Patrón de Implementación Correcto (Route Handler)

Para garantizar que el navegador reciba las cookies de sesión junto con el redireccionamiento `307`, debemos **instanciar la respuesta primero** e inyectar las cookies directamente sobre dicho objeto `NextResponse.redirect` dentro del método `setAll` del cliente de Supabase.

### Código Estándar (`app/api/auth/callback/route.ts`)

```typescript
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/panel'

  // 1. Determinar el origen final (soporte para desarrollo local y proxies/balanceadores)
  const forwardedHost = request.headers.get('x-forwarded-host')
  const isLocalEnv = process.env.NODE_ENV === 'development'
  let targetOrigin = origin

  if (!isLocalEnv && forwardedHost) {
    targetOrigin = `https://${forwardedHost}`
  }

  const redirectUrl = new URL(next, targetOrigin).toString()

  // 2. Crear el objeto de respuesta de redirección primero
  const response = NextResponse.redirect(redirectUrl)

  if (code) {
    const cookieStore = await cookies()

    // 3. Crear el cliente inyectando cookies en la respuesta explícitamente
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll()
          },
          setAll(cookiesToSet) {
            try {
              cookiesToSet.forEach(({ name, value, options }) => {
                // Escribir en el store de cookies general de Next.js
                cookieStore.set(name, value, options)
                // Escribir explícitamente en el objeto NextResponse de redirección
                response.cookies.set(name, value, options)
              })
            } catch (err) {
              console.error('Error setting cookies in callback:', err)
            }
          },
        },
      }
    )

    // 4. Intercambiar el código por la sesión
    const { error } = await supabase.auth.exchangeCodeForSession(code)

    if (!error) {
      return response // Retorna la redirección con las cabeceras Set-Cookie inyectadas
    }
  }

  // Redirigir a la página de error si el intercambio falla
  return NextResponse.redirect(
    `${targetOrigin}/error-autenticacion?error=No+se+pudo+intercambiar+el+codigo+de+autenticacion`
  )
}
```

---

## 3. Configuración de Comodines en Supabase (`config.toml`)

Dado que Next.js añade parámetros dinámicos a la ruta de redirección (como `?next=/actualizar-clave`), el archivo `supabase/config.toml` debe estar configurado para aceptar comodines en lugar de rutas exactas:

```toml
[auth]
site_url = "http://127.0.0.1:3000"
additional_redirect_urls = [
  "http://localhost:3000/**",
  "http://127.0.0.1:3000/**",
  "https://127.0.0.1:3000/**"
]
```

> [!NOTE]
> Cualquier cambio en `supabase/config.toml` requiere reiniciar la instancia local para aplicarse:
>
> ```bash
> npx supabase stop
> npx supabase start
> ```

---
name: field-security-hardening
description: >-
  Guía de seguridad por tipo de campo de formulario. Úsala al crear, auditar o
  blindar formularios contra XSS, inyección SQL, ReDoS, inyección de cabeceras,
  desbordamiento y otros ataques a nivel de campo. Cubre encoding de salida
  por contexto, regex seguras, y validación de confianza cero. Aplica a cualquier
  lenguaje, plataforma o framework.
---

# Blindaje de Seguridad por Tipo de Campo

> Skill universal — agnóstica de lenguaje, framework y plataforma.
> Complementa `field-validation-patterns` y `field-preformatting`.

## Principio Rector

**Validación de entrada NO previene XSS ni inyección.** La validación decide si el dato es aceptable. La seguridad se logra con encoding de salida contextual y consultas parametrizadas. Son funciones DISTINTAS.

---

## Arquitectura de Seguridad por Capas

```
┌─────────────────────────────────────────────────┐
│  ENTRADA (Input)                                │
│  ┌───────────────────────────────────────────┐  │
│  │ 1. Validación: ¿Cumple formato esperado? │  │
│  │    → Sí: continuar / No: RECHAZAR (400)   │  │
│  └───────────────────────────────────────────┘  │
│  ┌───────────────────────────────────────────┐  │
│  │ 2. Sanitización: ¿Necesita limpieza?      │  │
│  │    → Solo si acepta HTML/markup            │  │
│  │    → Usar DOMPurify / bleach / similar     │  │
│  └───────────────────────────────────────────┘  │
├─────────────────────────────────────────────────┤
│  ALMACENAMIENTO (Storage)                       │
│  • Guardar dato LIMPIO, sin encoding HTML       │
│  • Usar consultas parametrizadas SIEMPRE        │
│  • NUNCA concatenar strings en queries          │
├─────────────────────────────────────────────────┤
│  SALIDA (Output)                                │
│  ┌───────────────────────────────────────────┐  │
│  │ 3. Encoding contextual al renderizar      │  │
│  │    → HTML: entidades / React: automático  │  │
│  │    → URL: percent-encoding                │  │
│  │    → JS: unicode escaping                 │  │
│  │    → CSS: hex escaping                    │  │
│  └───────────────────────────────────────────┘  │
└─────────────────────────────────────────────────┘
```

> [!CAUTION]
> El error más común: sanitizar la entrada para "prevenir XSS" y luego renderizar sin encoding. La entrada puede venir de CUALQUIER fuente (API, BD, CSV, webhook). El encoding de salida es la defensa real.

---

## 1. Prevención de XSS por Contexto de Renderizado

### Contextos y Estrategias de Encoding

| Contexto | Ejemplo | Encoding Requerido | Caracteres a Escapar |
|:---------|:--------|:-------------------|:---------------------|
| Cuerpo HTML | `<div>{dato}</div>` | HTML Entity Encoding | `& → &amp;` `< → &lt;` `> → &gt;` `" → &quot;` `' → &#x27;` |
| Atributo HTML | `<input value="{dato}">` | Attribute Encoding | Todos los no-alfanuméricos → `&#xHH;` |
| JavaScript | `let x = "{dato}";` | JS Unicode Escaping | No-alfanuméricos → `\uXXXX` |
| URL / Query param | `<a href="/buscar?q={dato}">` | Percent Encoding | RFC 3986 `encodeURIComponent()` |
| CSS | `background: url({dato})` | CSS Hex Escaping | No-alfanuméricos → `\HH` |
| JSON en HTML | `<script>let d = {json};</script>` | JSON + HTML Encoding | Doble encoding: serializar JSON, luego escapar HTML |

> [!TIP]
> **React, Angular, Vue, Svelte** aplican HTML encoding automáticamente en la interpolación por defecto (`{}`, `{{ }}`, `{}`). El riesgo aparece con:
> - React: `dangerouslySetInnerHTML`
> - Angular: `[innerHTML]` sin pipe `sanitize`
> - Vue: `v-html`
> - Svelte: `{@html}`
> 
> **Regla:** NUNCA usar estas directivas con datos del usuario sin sanitización previa con DOMPurify.

### Esquemas de URL Peligrosos

Campos que aceptan URLs deben bloquear estos protocolos en el servidor:

```
PROTOCOLOS_PROHIBIDOS = ["javascript:", "data:", "vbscript:", "blob:"]

función validarURL(url):
  url_lower = url.trim().minúsculas()
  PARA CADA protocolo EN PROTOCOLOS_PROHIBIDOS:
    SI url_lower.empiezaCon(protocolo):
      RECHAZAR
  SI NO url_lower.empiezaCon("https://") Y NO url_lower.empiezaCon("http://"):
    RECHAZAR
  retornar url
```

---

## 2. Prevención de Inyección SQL

### Regla Absoluta: Consultas Parametrizadas

```
❌ NUNCA:
  query = "SELECT * FROM usuarios WHERE cedula = '" + cedulaInput + "'"
  
✅ SIEMPRE:
  query = "SELECT * FROM usuarios WHERE cedula = $1", [cedulaInput]
```

| ORM / Driver | Método Seguro | Método Peligroso |
|:-------------|:-------------|:-----------------|
| Supabase JS | `.eq('campo', valor)` | `.rpc()` con SQL crudo sin params |
| Prisma | Todos los métodos del cliente | `$queryRawUnsafe()` |
| Drizzle | Query builder tipado | `sql.raw()` sin placeholder |
| pg (Node.js) | `client.query($1, [val])` | Template strings en query |
| SQLAlchemy | `text(:param).bindparams()` | `f"SELECT {val}"` |
| Django ORM | QuerySets | `raw()` con f-strings |

> [!WARNING]
> Supabase con RLS activado mitiga inyección SQL a nivel de política, pero NO es sustituto de consultas parametrizadas. Un endpoint sin RLS expone todo.

---

## 3. Regex Seguras (Anti-ReDoS)

### Anatomía de un Regex Vulnerable

```
VULNERABLE (backtracking exponencial):
  (a+)+         → cuantificador anidado
  (a|aa)+       → alternación con overlap
  (.*a){10}     → wildcard + cuantificador repetido
  ([a-zA-Z]+)*  → grupo con cuantificador + cuantificador externo

SEGURO:
  [a-zA-Z]{1,50}     → cuantificador acotado, sin anidamiento
  ^\d{5,9}$           → caracteres fijos, longitud acotada
  ^[\p{L}\s'-]{2,100}$ → set de caracteres sin ambigüedad
```

### Reglas para Escribir Regex Seguras

1. **NUNCA anidar cuantificadores:** `(a+)+` es siempre vulnerable
2. **Acotar longitudes:** Usar `{min,max}` en vez de `+` o `*`
3. **Truncar input ANTES del regex:** `input.slice(0, maxLength)` antes de `.test()`
4. **Evitar wildcards repetidos:** `.*` dentro de un grupo cuantificado es peligroso
5. **Preferir character classes:** `[a-zA-Z0-9]` sobre `\w` (que incluye `_`)
6. **Anclar siempre:** Usar `^...$` para forzar match completo
7. **Probar con herramientas:** Usar [regex101.com](https://regex101.com) con "Debug" para visualizar backtracking
8. **Considerar RE2:** En servidores con alto volumen, usar Google RE2 (tiempo lineal garantizado)

### Catálogo de Regex Seguras por Tipo de Campo

| Campo | Regex | Notas |
|:------|:------|:------|
| Nombre | `^[\p{L}\s'.\u00B7-]{2,100}$/u` | Unicode, sin cuantificadores anidados |
| Email (básico) | `^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$` | No es RFC completo, pero es segura |
| Cédula VE | `^[1-9]\d{4,8}$` | 5-9 dígitos, sin cero inicial |
| Teléfono E.164 | `^\+[1-9]\d{1,14}$` | Máx 15 dígitos + prefijo |
| UUID v4 | `^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$` | Exacta, sin backtracking |
| Alfanumérico | `^[a-zA-Z0-9]{1,50}$` | Acotado |
| URL | `^https?:\/\/[^\s]{1,2048}$` | Simple, solo estructura básica |
| Fecha ISO | `^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$` | YYYY-MM-DD, sin backtracking |

---

## 4. Inyección de Cabeceras HTTP (CRLF Injection)

Campos cuyo valor termina en cabeceras HTTP (redirecciones, cookies, headers custom) deben rechazar:

```
CARACTERES_PROHIBIDOS_HEADERS = ["\r", "\n", "\r\n", "%0d", "%0a"]

función validarParaHeader(valor):
  PARA CADA char EN CARACTERES_PROHIBIDOS_HEADERS:
    SI valor.contiene(char):
      RECHAZAR
  retornar valor
```

> [!NOTE]
> En Next.js, los headers de `redirect()` y `cookies().set()` escapan automáticamente CRLF en versiones modernas. Pero la validación explícita es defensa en profundidad.

---

## 5. Prevención de Desbordamiento (Overflow / DoS)

| Control | Implementación | Propósito |
|:--------|:---------------|:----------|
| Longitud máxima por campo | `maxlength` en HTML + validación servidor | Prevenir DoS por payloads gigantes |
| Tamaño máximo de request body | Configurar en servidor/proxy (ej: 1MB) | Prevenir envío de archivos enormes como texto |
| Rate limiting en endpoints de formulario | Middleware con ventana deslizante | Prevenir brute force y spam |
| Límite de campos por request | Validar `Object.keys(body).length <= N` | Prevenir parameter pollution |
| Profundidad de JSON | Validar profundidad máxima de objetos anidados | Prevenir stack overflow en parsers |

**Límites recomendados por tipo:**

| Tipo de Campo | Max Chars | Max Bytes (UTF-8) |
|:-------------|:----------|:-------------------|
| Nombre | 100 | 400 |
| Email | 254 | 254 |
| Teléfono | 16 | 16 |
| Cédula/ID | 20 | 20 |
| Dirección | 500 | 2000 |
| Comentario/textarea | 5000 | 20000 |
| URL | 2048 | 2048 |
| Contraseña | 128 | 512 |
| JSON payload completo | — | 1MB |

---

## 6. Seguridad Específica por Tipo de Campo

### Campos de Archivo (upload)

```
VALIDACIONES OBLIGATORIAS:
  1. Verificar extensión contra allowlist (no denylist)
  2. Verificar MIME type real (magic bytes), no confiar en Content-Type del header
  3. Límite de tamaño estricto
  4. Renombrar archivo (UUID) — nunca usar el nombre original del usuario
  5. Almacenar fuera del directorio público / servir a través de signed URLs
  6. Escanear con antivirus en producción (si aplica)

EXTENSIONES_PELIGROSAS = [".exe", ".bat", ".cmd", ".sh", ".php", 
                          ".jsp", ".asp", ".py", ".rb", ".js",
                          ".svg", ".html", ".htm"]
```

### Campos Ocultos (hidden fields)

```
REGLA: Tratar campos ocultos EXACTAMENTE igual que campos visibles.
  - Validar tipo, longitud, formato
  - Verificar contra valores esperados
  - Firmar con HMAC si contienen estado sensible (IDs, tokens)
  
  // Regla: Si un hidden field lleva un ID o estado,
  // verificar en servidor que el usuario tiene permiso sobre ese recurso
```

### Campos de Búsqueda

```
RIESGOS: SQL injection, XSS reflejado, DoS por queries costosas

VALIDACIONES:
  1. Longitud máxima: 200 caracteres
  2. Escapar para el motor de búsqueda usado (full-text, LIKE, Elasticsearch)
  3. Rate limiting estricto (1 búsqueda/segundo)
  4. NUNCA reflejar el término de búsqueda sin encoding HTML
```

---

## 7. Formularios Multi-paso (Wizards)

```
REGLA CRÍTICA:
  1. Validar cada paso al completarlo (no solo al final)
  2. RE-VALIDAR TODO en el envío final
  3. No confiar en datos almacenados en sesión/localStorage entre pasos
  4. Datos de pasos anteriores pueden ser manipulados
  5. Usar token CSRF en cada paso

  // Nota: En Next.js con Server Actions, el CSRF lo maneja
  // el framework automáticamente. No reinventar.
```

---

## 8. Tabla de Amenazas por Tipo de Campo

| Tipo de Campo | XSS | SQL Injection | ReDoS | CRLF | Overflow | Mitigación Principal |
|:-------------|:---:|:----:|:-----:|:----:|:--------:|:---------------------|
| Nombre | ⚠️ | ⚠️ | ⚠️ | ❌ | ⚠️ | Allowlist Unicode + maxlength |
| Email | ⚠️ | ⚠️ | ⚠️ | ⚠️ | ❌ | Regex simple + confirmación |
| Teléfono | ❌ | ⚠️ | ❌ | ❌ | ❌ | Solo dígitos + longitud |
| Número/ID | ❌ | ⚠️ | ❌ | ❌ | ❌ | Solo dígitos + rango |
| Fecha | ❌ | ⚠️ | ❌ | ❌ | ❌ | type="date" + rango servidor |
| URL | 🔴 | ⚠️ | ⚠️ | ⚠️ | ⚠️ | Allowlist protocolos + encoding |
| Textarea | 🔴 | ⚠️ | ⚠️ | ⚠️ | 🔴 | maxlength + encoding salida |
| Selector | ❌ | ⚠️ | ❌ | ❌ | ❌ | Allowlist valores en servidor |
| Archivo | 🔴 | ❌ | ❌ | ❌ | 🔴 | Magic bytes + rename + signed URL |
| Contraseña | ❌ | ⚠️ | ⚠️ | ❌ | ⚠️ | Hashing (bcrypt) + maxlength |
| Búsqueda | 🔴 | 🔴 | ⚠️ | ⚠️ | ⚠️ | Rate limit + encoding + parameterized |
| Hidden | ⚠️ | 🔴 | ❌ | ⚠️ | ⚠️ | Validar igual que visible + HMAC |

**Leyenda:** ❌ No aplica · ⚠️ Riesgo medio · 🔴 Riesgo alto

---

## Checklist de Seguridad por Campo

- [ ] Cada campo tiene longitud máxima en cliente Y servidor
- [ ] Ningún campo concatena su valor en strings SQL — todo parametrizado
- [ ] Datos de usuario se renderizan con encoding contextual (HTML/URL/JS)
- [ ] No se usa `dangerouslySetInnerHTML` / `v-html` / `[innerHTML]` con datos de usuario
- [ ] URLs validadas contra allowlist de protocolos (`https://`, `http://`)
- [ ] Regex usadas no tienen cuantificadores anidados (anti-ReDoS)
- [ ] Input se trunca ANTES de aplicar regex
- [ ] Selectores/enums se validan contra lista blanca en servidor
- [ ] Campos ocultos reciben la misma validación que campos visibles
- [ ] Formularios multi-paso re-validan TODO al envío final
- [ ] Rate limiting aplicado a endpoints de formulario
- [ ] Archivos: validar magic bytes, renombrar con UUID, almacenar fuera de público
- [ ] CSRF protegido (automático en Server Actions / frameworks modernos)
- [ ] Datos de sesión/cookies no se confían sin re-validación servidor

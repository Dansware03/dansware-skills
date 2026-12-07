---
name: field-validation-patterns
description: >-
  Patrones universales de validación de campos de formulario aplicables a cualquier
  lenguaje, plataforma o framework. Úsala siempre que crees, audites o modifiques
  formularios con campos de texto, numéricos, fecha, email, teléfono, documentos de
  identidad, URLs, contraseñas, selectores o áreas de texto libre. Cubre reglas de
  tipo, longitud, formato, rango y lógica contextual por cada tipo de campo.
---

# Patrones de Validación de Campos de Formulario

> Skill universal — agnóstica de lenguaje, framework y plataforma.

## Principio Rector

**Allowlist, nunca Denylist.** Define exactamente qué acepta cada campo; rechaza todo lo demás.

---

## Capas de Defensa (Aplicar TODAS)

| Capa | Responsable | Propósito |
|:-----|:------------|:----------|
| 1. HTML nativo | `type`, `maxlength`, `min`, `max`, `pattern`, `required` | UX inmediata, reducir errores antes de enviar |
| 2. Sanitización en `onChange` | Función que filtra caracteres no permitidos en tiempo real | Impedir que el usuario escriba datos inválidos |
| 3. Validación en esquema (Zod, Yup, Joi, etc.) | Esquema declarativo con `.refine()` para lógica de negocio | Validación estructurada pre-envío |
| 4. Validación servidor / API | Server Action, endpoint, middleware | Seguridad real — nunca confiar en el cliente |
| 5. Restricciones en BD | `CHECK`, `NOT NULL`, tipos correctos, triggers | Última línea de defensa, integridad absoluta |

> [!IMPORTANT]
> Las capas 1 y 2 son solo UX. Las capas 4 y 5 son las que realmente protegen. Nunca omitas la validación del servidor.

---

## Catálogo de Tipos de Campo

### 1. Nombres de Personas (nombre, apellido, nombre completo)

| Propiedad | Regla |
|:----------|:------|
| Caracteres permitidos | Letras Unicode (incluye acentos: á, é, ñ, ü, ç, ø), espacios, apóstrofos (`'`), guiones (`-`), puntos (`.`) |
| Caracteres prohibidos | Números, símbolos especiales (`@#$%^&*`), emojis |
| Longitud mínima | 2 caracteres |
| Longitud máxima | 50-100 caracteres |
| Regex segura (ReDoS-safe) | `^[\p{L}\s'.·-]{2,100}$` (con flag Unicode) |
| Sanitizador | `valor.replace(/[^\p{L}\s'.\u00B7-]/gu, "").slice(0, 100)` |
| Atributos HTML | `type="text"` `maxlength="100"` `autocomplete="given-name"` `autocapitalize="words"` |

> [!WARNING]
> NO uses `^[a-zA-Z]+$` — excluye nombres válidos como José, O'Connor, Müller, Ñoño.

**Anti-patrón a evitar:**
```
❌ /^[a-zA-Z]+$/           — Falla con acentos
❌ /^[a-zA-ZáéíóúñÑ ]+$/   — Incompleto, falta ü, ç, ø y más
✅ /^[\p{L}\s'.\u00B7-]+$/u — Unicode completo
```

### 2. Campos Numéricos (cédula, cantidad, código, edad)

| Propiedad | Regla |
|:----------|:------|
| Caracteres permitidos | Solo dígitos `0-9` |
| Cero inicial | Prohibido excepto cuando el formato lo exige (ej: códigos postales) |
| Longitud | Definir `minLength` y `maxLength` según contexto |
| Regex segura | `^[1-9]\d{0,N}$` (sin cero inicial) o `^\d{M,N}$` (con cero) |
| Sanitizador | `valor.replace(/\D/g, "").slice(0, maxLength)` |
| Atributos HTML | `type="text"` `inputmode="numeric"` `maxlength="N"` `pattern="[0-9]*"` |

> [!TIP]
> Usa `type="text"` + `inputmode="numeric"` en lugar de `type="number"` para cédulas y códigos. `type="number"` permite `e`, `+`, `-` y notación científica, y oculta ceros iniciales.

**Subcategorías comunes:**

| Campo | Min | Max | Formato | Notas |
|:------|:----|:----|:--------|:------|
| Cédula venezolana (V) | 5 dígitos | 9 dígitos | `^[1-9]\d{4,8}$` | Sin puntos ni guiones |
| Cédula escolar MPPE | 12 chars | 12 chars | `^[VE]\d{11}$` | Prefijo V o E + 11 dígitos |
| Teléfono local | 7 dígitos | 7 dígitos | `^\d{7}$` | Sin código de área |
| Teléfono con área | 10-11 dígitos | 11 dígitos | `^\d{10,11}$` | Incluye código de área |
| Código postal | 4-5 dígitos | 5 dígitos | `^\d{4,5}$` | Según país |
| Edad | 1 | 3 dígitos | `^(?:[1-9]\d{0,2})$` | Validar rango lógico (0-150) |
| Cantidad/Stock | 1+ | 6 dígitos | `^[1-9]\d{0,5}$` | Sin cero |

### 3. Campos de Fecha

| Propiedad | Regla |
|:----------|:------|
| Tipo HTML | `type="date"` (nativo del navegador) |
| Atributo `min` | Calcular dinámicamente según contexto |
| Atributo `max` | Calcular dinámicamente según contexto |
| Formato de almacenamiento | ISO 8601: `YYYY-MM-DD` |
| Validación servidor | Parsear como `Date`, verificar que no sea `Invalid Date` |

**Rangos por contexto de negocio:**

| Contexto | `min` | `max` | Ejemplo |
|:---------|:------|:------|:--------|
| Fecha de nacimiento (estudiante) | `hoy - edadMaxAños` | `hoy - edadMinAños` | min: hoy-20a, max: hoy-2a |
| Fecha de nacimiento (adulto/representante) | `hoy - 120 años` | `hoy - edadMinAños` | min: hoy-120a, max: hoy-15a |
| Fecha de evento futuro | `hoy` | `hoy + rangoMax` | min: hoy, max: hoy+2a |
| Fecha de documento/emisión | `fecha_razonable_pasada` | `hoy` | min: 2000-01-01, max: hoy |
| Período/año escolar | `inicio_periodo` | `fin_periodo` | Según calendario académico |

> [!CAUTION]
> NUNCA usar `max={new Date().toISOString().split('T')[0]}` para fechas de nacimiento. Un bebé nacido hoy no puede ser estudiante. Calcular siempre `hoy - edadMínimaRequerida`.

**Función de cálculo (pseudocódigo):**
```
función calcularLimiteFecha(añosAtras):
  fecha = fechaActual()
  fecha.año -= añosAtras
  retornar fecha.formatoISO()  // "YYYY-MM-DD"
```

### 4. Email

| Propiedad | Regla |
|:----------|:------|
| Longitud máxima | 254 caracteres (RFC 5321) |
| Regex básica segura | `^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$` |
| Atributos HTML | `type="email"` `maxlength="254"` `autocomplete="email"` `autocapitalize="off"` `autocorrect="off"` |
| Normalización | Convertir a minúsculas antes de almacenar |
| Validación real | Enviar correo de confirmación (no solo regex) |

> [!NOTE]
> La regex no puede validar al 100% un email según RFC. Mantenerla simple y verificar por correo de confirmación.

### 5. Teléfono

| Propiedad | Regla |
|:----------|:------|
| Formato de almacenamiento | E.164: `+[código_país][número]` (ej: `+584121234567`) |
| Regex E.164 | `^\+[1-9]\d{1,14}$` |
| Longitud máxima | 16 caracteres (con `+`) |
| Atributos HTML | `type="tel"` `maxlength="16"` `autocomplete="tel"` `inputmode="tel"` |
| UX recomendada | Selector de bandera/código de país + campo numérico libre |
| Sanitizador | `valor.replace(/[^\d+]/g, "")` (conservar `+` al inicio) |

### 6. URL

| Propiedad | Regla |
|:----------|:------|
| Longitud máxima | 2048 caracteres |
| Protocolos permitidos | Solo `https://` y `http://` — BLOQUEAR `javascript:`, `data:`, `vbscript:` |
| Regex segura | `^https?:\/\/[^\s]{1,2048}$` |
| Atributos HTML | `type="url"` `maxlength="2048"` |

> [!CAUTION]
> Siempre validar el protocolo en el servidor. Un campo URL con `javascript:alert(1)` es un vector XSS directo.

### 7. Contraseña

| Propiedad | Regla mínima recomendada |
|:----------|:------------------------|
| Longitud mínima | 8 caracteres (NIST 800-63B recomienda 8+) |
| Longitud máxima | 72-128 caracteres (límite de bcrypt: 72 bytes) |
| Complejidad | Al menos: 1 mayúscula, 1 minúscula, 1 número. Caracteres especiales opcionales |
| Atributos HTML | `type="password"` `minlength="8"` `maxlength="128"` `autocomplete="new-password"` |
| Nunca | Truncar silenciosamente, almacenar en texto plano, enviar por email |

### 8. Selectores (dropdown, radio, checkbox)

| Propiedad | Regla |
|:----------|:------|
| Validación OBLIGATORIA | El valor enviado DEBE existir en la lista de opciones válidas del servidor |
| Nunca confiar | Que el valor viene de un `<select>` — puede ser manipulado |
| Servidor | Validar contra enum, tabla de referencia o array hardcodeado |

```
// Regla: Nunca confiar en el cliente para selectores
SI valor_recibido NO ESTÁ EN opciones_válidas:
  RECHAZAR con error 400
```

### 9. Área de Texto Libre (textarea, comentarios, descripciones)

| Propiedad | Regla |
|:----------|:------|
| Longitud máxima | Definir según contexto (500, 1000, 5000 chars) |
| Caracteres | Permitir Unicode amplio pero con límite de longitud |
| Sanitización | Escapar HTML en la salida, nunca en la entrada |
| Atributos HTML | `maxlength="N"` `rows="4"` |
| Normalizar Unicode | `valor.normalize("NFC")` antes de almacenar |

---

## Reglas de UX para Validación

1. **No validar mientras el usuario escribe** — Validar al perder foco (`onBlur`) o al enviar
2. **Mostrar feedback positivo** — Checkmark verde sutil cuando el campo es válido tras blur
3. **Mensajes de error constructivos** — Decir QUÉ está mal y CÓMO corregirlo
4. **Scroll al primer error** — Al enviar, enfocar el primer campo con error
5. **Labels encima del campo** — Nunca a la izquierda; mejora velocidad de lectura
6. **Placeholder ≠ Label** — El placeholder es ejemplo de formato, no sustituto del label
7. **Mostrar contador de caracteres** en campos con límite (textarea, descripciones)

---

## Checklist de Implementación

- [ ] Cada campo tiene `maxlength` / `max` / `min` en el HTML
- [ ] Cada campo tiene sanitizador en `onChange` que filtra caracteres no válidos
- [ ] Cada campo tiene validación en esquema (Zod/Yup/Joi)
- [ ] Cada campo tiene validación equivalente en el servidor
- [ ] Selectores/enums se validan contra lista blanca en el servidor
- [ ] Fechas usan rangos calculados dinámicamente, no `today` genérico
- [ ] Campos numéricos usan `inputmode="numeric"` en vez de `type="number"`
- [ ] Mensajes de error son específicos y constructivos
- [ ] Se normalizan datos antes de almacenar (trim, lowercase emails, NFC Unicode)
- [ ] Las restricciones de BD (`CHECK`, tipos, `NOT NULL`) reflejan las validaciones del frontend

---
name: field-preformatting
description: >-
  Patrones universales de preformateo, normalización y limpieza automática de campos
  de formulario. Úsala al crear o auditar campos que requieran capitalización de nombres,
  formateo de documentos, normalización de teléfonos, emails, o limpieza de espacios.
  Aplica a cualquier lenguaje, plataforma o framework.
---

# Preformateo y Normalización de Campos

> Skill universal — agnóstica de lenguaje, framework y plataforma.

## Principio Rector

**Normalizar SIN destruir.** El preformateo mejora la consistencia de los datos sin alterar su significado. Ante la duda, preservar la entrada original del usuario.

---

## Cuándo Preformatear

| Momento | Acción | Ejemplo |
|:--------|:-------|:--------|
| `onChange` / tiempo real | Sanitización de caracteres no permitidos | Filtrar números de un campo de nombre |
| `onBlur` (pierde foco) | Normalización cosmética | Trim, colapsar espacios dobles |
| Pre-envío (submit) | Transformación final | Capitalización, formato de documento |
| Servidor (antes de guardar) | Normalización canónica | `.normalize("NFC")`, lowercase email, trim |

> [!IMPORTANT]
> Nunca preformatear destructivamente en `onChange` mientras el usuario escribe. Solo sanitizar (filtrar caracteres inválidos). Las transformaciones cosméticas van en `onBlur` o pre-envío.

---

## 1. Nombres de Personas

### Regla de Oro: NO auto-capitalizar agresivamente

Los nombres son identidad cultural. Auto-forzar Title Case rompe nombres legítimos:
- ❌ `mcdonald` → `Mcdonald` (correcto: `McDonald`)
- ❌ `de la fuente` → `De La Fuente` (puede ser `de la Fuente`)
- ❌ `o'brien` → `O'Brien` (correcto, pero difícil de generalizar)
- ❌ `van der berg` → `Van Der Berg` (puede ser `van der Berg`)

### Estrategia Recomendada: Capitalización Suave

```
función capitalizarNombreSuave(texto):
  // Paso 1: trim y colapsar espacios múltiples
  texto = texto.trim().reemplazar(/\s+/g, " ")
  
  // Paso 2: capitalizar primera letra de cada palabra
  texto = texto.reemplazar(/\b\w/g, letra => letra.mayúsculas())
  
  // Nota: no intentar manejar partículas (de, del, von, van, mc, mac)
  // ya que la preferencia es personal y cultural.
  // Almacenar lo que el usuario escribe. Si quiere "de la Cruz", respetar.
  
  retornar texto
```

### Cuándo Aplicar

| Escenario | Aplicar capitalización suave | Justificación |
|:----------|:---------------------------:|:-------------|
| Registro inicial de usuario | ✅ Sí, como sugerencia | Corrige `JUAN PEREZ` → `Juan Perez` |
| Edición de perfil por el usuario | ❌ No | Respetar la preferencia del usuario |
| Importación masiva de datos | ✅ Sí | Normalizar datos inconsistentes |
| Búsquedas/filtros | ❌ No — usar `ILIKE` o `.toLowerCase()` | Comparar case-insensitive |

### Implementación por Plataforma

**JavaScript / TypeScript:**
```javascript
// Sanitizador en onChange — solo filtrar caracteres no válidos
const sanitizarNombre = (valor) =>
  valor.replace(/[^\p{L}\s'.\u00B7-]/gu, "").slice(0, 100);

// Normalización en onBlur — capitalización suave + trim
const normalizarNombre = (valor) =>
  valor
    .trim()
    .replace(/\s+/g, " ")
    .replace(/\b\p{L}/gu, (l) => l.toUpperCase());
```

**SQL (PostgreSQL):**
```sql
-- Función de capitalización suave para nombres
CREATE OR REPLACE FUNCTION capitalizar_nombre(texto TEXT)
RETURNS TEXT AS $$
  SELECT initcap(btrim(regexp_replace(texto, '\s+', ' ', 'g')));
$$ LANGUAGE sql IMMUTABLE;
```

**Python:**
```python
import re
import unicodedata

def sanitizar_nombre(valor: str) -> str:
    """Eliminar caracteres no permitidos en nombres."""
    return re.sub(r'[^\w\s\'.·-]', '', valor, flags=re.UNICODE)[:100]

def normalizar_nombre(valor: str) -> str:
    """Capitalización suave + normalización."""
    texto = re.sub(r'\s+', ' ', valor.strip())
    return texto.title()
```

---

## 2. Documentos de Identidad

### Normalización Estándar

```
función normalizarDocumento(valor, tipo):
  // Paso 1: eliminar todo excepto dígitos y letras permitidas
  valor = valor.trim().mayúsculas()
  
  SEGÚN tipo:
    caso "cedula_venezolana":
      valor = valor.reemplazar(/\D/g, "")  // solo dígitos
      valor = valor.reemplazar(/^0+/, "")   // quitar ceros iniciales
      valor = valor.cortar(0, 9)            // máximo 9 dígitos
      
    caso "cedula_escolar_mppe":
      // Formato: [V|E] + 11 dígitos = 12 caracteres total
      prefijo = valor[0] si valor[0] en ["V","E"] sino ""
      digitos = valor.reemplazar(/\D/g, "").cortar(0, 11)
      valor = prefijo + digitos
      
    caso "rif_venezolano":
      // Formato: [VJEPG]-XXXXXXXX-X
      tipo_rif = valor[0] si valor[0] en ["V","J","E","P","G"] sino ""
      digitos = valor.reemplazar(/\D/g, "").cortar(0, 9)
      valor = tipo_rif + digitos
      
    caso "pasaporte":
      valor = valor.reemplazar(/[^A-Z0-9]/g, "").cortar(0, 20)
  
  retornar valor
```

### Tabla de Formatos por País/Documento

| Documento | Formato | Longitud | Sanitizador |
|:----------|:--------|:---------|:------------|
| Cédula venezolana | Solo dígitos, sin ceros iniciales | 5-9 | `.replace(/\D/g, "").replace(/^0+/, "").slice(0,9)` |
| Cédula escolar MPPE | `[VE]` + 11 dígitos | 12 exacto | Prefijo + `.replace(/\D/g, "").slice(0,11)` |
| RIF venezolano | `[VEJPGC]` + 8 dígitos + dígito verificador | 10 | Prefijo + dígitos |
| DNI argentino | Solo dígitos | 7-8 | `.replace(/\D/g, "").slice(0,8)` |
| CPF brasileño | Solo dígitos | 11 | `.replace(/\D/g, "").slice(0,11)` |
| SSN (EEUU) | Solo dígitos | 9 | `.replace(/\D/g, "").slice(0,9)` |
| Pasaporte | Alfanumérico mayúsculas | 6-20 | `.replace(/[^A-Z0-9]/g, "").slice(0,20)` |

---

## 3. Teléfonos

### Normalización

```
función normalizarTelefono(valor):
  // Preservar + al inicio, eliminar todo lo demás que no sea dígito
  tienePrefix = valor.trim().empiezaCon("+")
  digitos = valor.reemplazar(/\D/g, "")
  
  SI tienePrefix:
    retornar "+" + digitos.cortar(0, 15)
  SINO:
    retornar digitos.cortar(0, 15)
```

**Formato de display vs almacenamiento:**
| Almacenamiento (BD) | Display (UI) |
|:--------------------|:-------------|
| `+584121234567` | `+58 412-123-4567` |
| `04121234567` | `0412-123-4567` |

> [!TIP]
> Almacenar siempre el formato limpio (solo dígitos + prefijo). Formatear al mostrar.

---

## 4. Email

```
función normalizarEmail(valor):
  retornar valor.trim().minúsculas()
```

Simple. No hay más. El email se guarda en minúsculas, sin espacios.

---

## 5. Direcciones

```
función normalizarDireccion(valor):
  retornar valor
    .trim()
    .reemplazar(/\s+/g, " ")       // colapsar espacios
    .reemplazar(/\n{3,}/g, "\n\n")  // máximo 2 saltos de línea
    .cortar(0, 500)                 // límite razonable
```

> [!NOTE]
> NO capitalizar direcciones automáticamente. Contienen mezclas de abreviaciones, números y nombres que el auto-formato rompe.

---

## 6. Espacios en Blanco — Reglas Universales

| Operación | Cuándo | Qué Hace |
|:----------|:-------|:---------|
| `trim()` | Siempre, en `onBlur` y servidor | Elimina espacios al inicio y final |
| Colapsar espacios | `onBlur` y servidor | `"Juan   Perez"` → `"Juan Perez"` |
| Eliminar saltos de línea | Campos de una línea (`input`) | `"Juan\nPerez"` → `"Juan Perez"` |
| Preservar saltos de línea | Campos multilínea (`textarea`) | Solo limitar cantidad máxima |
| Normalizar Unicode | Servidor, antes de guardar | `.normalize("NFC")` — forma canónica |

---

## 7. Números y Montos

```
función normalizarMonto(valor, decimales = 2):
  // Eliminar todo excepto dígitos, punto y coma
  limpio = valor.reemplazar(/[^\d.,]/g, "")
  
  // Convertir coma decimal a punto (formato estándar)
  limpio = limpio.reemplazar(",", ".")
  
  // Parsear como número
  numero = parseFloat(limpio)
  
  SI esNaN(numero):
    retornar null  // inválido
  
  // Redondear a decimales requeridos
  retornar numero.fijarDecimales(decimales)
```

---

## Checklist de Preformateo

- [ ] Todos los campos de texto aplican `trim()` antes de guardar
- [ ] Espacios múltiples se colapsan a uno solo
- [ ] Emails se almacenan en minúsculas
- [ ] Documentos de identidad se almacenan sin puntos ni guiones
- [ ] Teléfonos se almacenan en formato limpio (dígitos + prefijo `+`)
- [ ] Unicode se normaliza a NFC en el servidor
- [ ] Nombres aplican capitalización suave solo como sugerencia, no forzada
- [ ] Montos usan punto como separador decimal en almacenamiento
- [ ] Campos de una línea no contienen saltos de línea
- [ ] La transformación cosmética se aplica en `onBlur`, no en `onChange`

---
name: crear-habilidades
description: Crea nuevas habilidades (skills) completas para agentes de IA en idioma español, siguiendo la especificación oficial de Agent Skills. Úsala cuando el usuario pida crear, diseñar o estructurar una habilidad nueva, o cuando necesites empaquetar conocimiento especializado en una skill reutilizable con su SKILL.md, scripts, referencias y assets.
license: MIT
metadata:
  autor: Dansware
  version: "1.0.0"
  idioma: español
  etiquetas: [skills, agentes, generador, español, meta-skill]
---

# Crear Habilidades para Agentes de IA

Esta habilidad te permite diseñar y crear habilidades (skills) completas y bien estructuradas para agentes de IA, siguiendo la especificación oficial de **Agent Skills** (agentskills.io). Todas las instrucciones, documentación y el contenido generado deben estar en **español**.

---

## Especificación de Estructura de una Skill

Toda skill válida debe seguir esta estructura de directorios:

```
nombre-de-la-skill/
├── SKILL.md            # REQUERIDO: metadatos + instrucciones
├── scripts/            # Opcional: scripts ejecutables
├── references/         # Opcional: documentación de referencia
└── assets/             # Opcional: plantillas, recursos, datos
```

La skill se coloca **dentro** del directorio `.agents/skills/` en la raíz del workspace (también compatible con `.agent/skills/`):

```
.agents/
└── skills/
    └── nombre-de-la-skill/
        ├── SKILL.md
        ├── scripts/
        ├── references/
        └── assets/
```

---

## Formato del archivo SKILL.md

Cada SKILL.md tiene dos secciones: **frontmatter YAML** (metadatos) y **cuerpo markdown** (instrucciones).

### Frontmatter YAML (obligatorio)

```yaml
---
name: nombre-de-la-skill
description: Descripción de qué hace la skill y cuándo usarla. Incluye palabras clave específicas que ayuden al agente a identificar cuándo activarla.
license: MIT
metadata:
  autor: nombre-del-autor
  version: "1.0.0"
  etiquetas: [etiqueta1, etiqueta2]
---
```

### Reglas del campo `name`

- Entre 1 y 64 caracteres
- Solo letras minúsculas (a-z) y guiones (-)
- No puede empezar ni terminar con guion
- No puede tener guiones consecutivos (--)
- **Debe coincidir** con el nombre del directorio padre

Ejemplos válidos: `analisis-datos`, `revision-codigo`, `crear-habilidades`
Ejemplos inválidos: `Analisis-Datos` (mayúsculas), `-skill` (empieza con guion)

### Reglas del campo `description`

- Entre 1 y 1024 caracteres
- Debe describir **qué hace** la skill y **cuándo usarla**
- Incluye disparadores (triggers) concretos: qué palabras clave o situaciones activan esta skill

Ejemplo bueno:
```
description: Extrae texto y tablas de archivos PDF, rellena formularios PDF y combina múltiples PDFs. Usar cuando se trabaje con documentos PDF o cuando el usuario mencione PDFs, formularios o extracción de documentos.
```

Ejemplo malo:
```
description: Ayuda con PDFs.
```

### Campo `compatibility` (opcional)

Solo incluirlo si la skill requiere un entorno específico:

```yaml
compatibility: Requiere Python 3.10+ y acceso a internet
```

### Campo `allowed-tools` (opcional, experimental)

Lista de herramientas pre-aprobadas separadas por espacios:

```yaml
allowed-tools: Bash(git:*) Read Write
```

---

## Cuerpo del SKILL.md (instrucciones)

El cuerpo debe contener:

1. **Descripción general** — Qué hace la skill y para quién es útil
2. **Árbol de decisión** — Cuándo usar cada referencia o seguir cada camino
3. **Instrucciones paso a paso** — Cómo ejecutar las tareas principales
4. **Casos extremos** — Situaciones especiales y cómo manejarlas
5. **Referencias a archivos** — Links a `references/`, `scripts/` y `assets/` relevantes

### Divulgación progresiva (Progressive Disclosure)

El sistema carga la skill en tres fases:
1. **Metadatos (~100 tokens)**: Solo `name` y `description` al inicio
2. **Instrucciones (<5000 tokens recomendado)**: Cuerpo del SKILL.md al activarse
3. **Recursos (según necesidad)**: Archivos en `scripts/`, `references/`, `assets/`

> **Recomendación:** Mantén el cuerpo del SKILL.md por debajo de 5000 tokens. Mueve el contenido detallado a `references/`.

---

## Directorios opcionales

### `scripts/`
Scripts ejecutables que la skill puede usar:
- Deben ser autocontenidos o documentar sus dependencias claramente
- Incluir mensajes de error útiles
- Manejar casos extremos

### `references/`
Documentación técnica detallada. Archivos comunes:
- `REFERENCIA.md` — Referencia técnica completa
- `FORMULARIOS.md` — Plantillas de formularios
- Archivos por dominio: `base-de-datos.md`, `seguridad.md`, etc.

### `assets/`
Recursos estáticos:
- Plantillas (documentos, configuraciones)
- Imágenes (diagramas, ejemplos)
- Archivos de datos (tablas, esquemas)

---

## Flujo de trabajo para crear una nueva skill

### Paso 1 — Analizar el dominio

Antes de crear la skill, responde estas preguntas:
- ¿Cuál es el propósito principal de la skill?
- ¿Qué tareas específicas resuelve?
- ¿Qué palabras clave o situaciones deben activarla?
- ¿Necesita scripts, referencias o assets?
- ¿Tiene dependencias de entorno específicas?

### Paso 2 — Elegir el nombre

- Usar kebab-case (minúsculas con guiones)
- Ser descriptivo pero conciso
- Evitar palabras genéricas como "mi-skill" o "util"
- El nombre del directorio **debe ser idéntico** al valor del campo `name` en el frontmatter

### Paso 3 — Crear la estructura de directorios

```
.agents/skills/nombre-elegido/
├── SKILL.md
├── scripts/       (solo si hay scripts)
├── references/    (solo si hay documentación extensa)
└── assets/        (solo si hay plantillas o recursos)
```

### Paso 4 — Escribir el SKILL.md

1. Completar el frontmatter YAML con todos los campos requeridos
2. Escribir el cuerpo en markdown, estructurado con encabezados `##`
3. Usar referencias relativas para links internos: `[guía](references/guia.md)`
4. Incluir árbol de decisión si la skill tiene múltiples flujos

### Paso 5 — Crear archivos de soporte (si aplica)

- **Scripts:** Crear en `scripts/` con comentarios claros y manejo de errores
- **Referencias:** Crear archivos `.md` detallados en `references/`
- **Assets:** Copiar o crear plantillas en `assets/`

### Paso 6 — Validar la skill

Verificar que:
- [ ] El campo `name` en el YAML coincide con el nombre del directorio
- [ ] La `description` describe qué hace Y cuándo usarla
- [ ] El cuerpo tiene instrucciones claras y accionables
- [ ] Los archivos referenciados existen en los subdirectorios correctos
- [ ] El nombre sigue las reglas de formato (solo minúsculas y guiones)

---

## Plantilla completa de SKILL.md

```markdown
---
name: nombre-de-la-skill
description: Descripción clara de qué hace la skill (qué tareas resuelve) y cuándo usarla (disparadores concretos, palabras clave del usuario).
license: MIT
metadata:
  autor: nombre-del-autor
  version: "1.0.0"
  etiquetas: [etiqueta1, etiqueta2, etiqueta3]
---

# Título de la Skill

Descripción de una o dos líneas de lo que hace esta skill.
Cuándo debe activarse esta skill.

---

## Referencia Rápida

| Tarea | Archivo de Referencia |
|-------|----------------------|
| Tarea principal 1 | [referencia1.md](references/referencia1.md) |
| Tarea principal 2 | [referencia2.md](references/referencia2.md) |

---

## Árbol de Decisión

**¿Situación A?**
→ Hacer X
→ Consultar [referencia1.md](references/referencia1.md)

**¿Situación B?**
→ Hacer Y
→ Ejecutar `scripts/script.sh`

---

## Instrucciones Paso a Paso

### Tarea Principal

1. Primer paso
2. Segundo paso
3. Tercer paso

---

## Casos Extremos

- **Caso especial 1:** Cómo manejarlo
- **Caso especial 2:** Cómo manejarlo
```

---

> **Nota:** Para skills globales disponibles en todos tus proyectos de Antigravity, colócalas en `~/.gemini/antigravity/skills/` (o `~/.gemini/config/skills/`).

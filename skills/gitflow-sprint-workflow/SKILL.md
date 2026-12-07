---
name: gitflow-sprint-workflow
description: Guía normativa para la gestión de ramas por sprint, commits atómicos y flujo de trabajo GitFlow simplificado. Úsala al planificar ramas de sprint/tarea, redactar commits atómicos por tarea o integrar cambios hacia develop y main.
---

# GitFlow Sprint Workflow — Estrategia de Desarrollo

Esta Skill define un estándar de trabajo basado en **GitFlow simplificado por sprints**. El objetivo es mantener un historial limpio, evitar conflictos de código masivos y asegurar la estabilidad de `main`.

## 1. Estructura de Ramas (GitFlow Simplificado)

### Ramas de Estabilidad

- **`main`**: El código estable y productivo. **NUNCA** se hace commit directo aquí. Solo recibe merges tras una revisión exitosa al final del sprint o release.
- **`develop`**: Rama de integración principal. Aquí es donde los desarrolladores unen sus piezas antes de pasar a producción.

### Ramas de Seguimiento (Sprint)

Se crean desde `develop` o `main` al iniciar cada ciclo:

- `sprint-1/base-infraestructura`
- `sprint-2/gestion-usuarios`
- `sprint-3/configuracion-general`

### Ramas de Tarea (Features / Fixes)

Cada desarrollador crea una rama desde la rama del sprint actual o desde `develop` para su tarea específica:

- `feat/S3-tema-dinamico`
- `feat/S3-config-form`
- `feat/S3-upload-archivos`

---

## 2. Regla de Oro: 1 Tarea = 1 Commit

Para facilitar la auditoría y la reversión de cambios, mantenemos la granularidad:

1. Finaliza una tarea atómica (ej: crear un componente o endpoint).
2. Prepara los archivos del cambio (`git add <archivos>`).
3. `git commit -m "feat/S3: [Descripción corta y clara]"`
4. **No acumules múltiples funcionalidades no relacionadas en un solo commit.**

---

## 3. Nomenclatura Recomendada y Diferenciación

Es clave diferenciar el uso de guiones (`-`) en nombres de ramas y dos puntos (`:`) en mensajes de commit:

### A. Nombres de Ramas (Usar guion `-`)

| Tipo                | Prefijo     | Ejemplo de Rama                |
| :------------------ | :---------- | :----------------------------- |
| **Nueva Función**   | `feat/`     | `feat/<sprint>-form-data`      |
| **Corrección**      | `fix/`      | `fix/<sprint>-color-picker`    |
| **Documentación**   | `docs/`     | `docs/<sprint>-update-readme`  |
| **Refactorización** | `refactor/` | `refactor/<sprint>-theme-hook` |

### B. Mensajes de Commit (Usar dos puntos `:`)

- **Formato:** `<prefijo>/<sprint>: <descripción concisa>`
- _Ejemplo Feat:_ `git commit -m "feat/S3: agregar selector de color para branding dinámico"`
- _Ejemplo Fix:_ `git commit -m "fix/S3: corregir inicialización nula de la paleta activa"`
- _Ejemplo Refactor:_ `git commit -m "refactor/S3: mover inyector de estilos a componente cliente"`

---

## 4. Flujo de Trabajo (Paso a Paso)

1. **Inicio**: Situarse en la rama de integración activa (`git checkout develop` o la rama del sprint).
2. **Extracción**: Crear rama de tarea (`git checkout -b feat/S3-tarea`).
3. **Desarrollo**: Escribir código y seguir la regla de 1 Tarea = 1 Commit.
4. **Integración**: Al terminar, abrir un Pull Request hacia la rama de integración activa.
5. **Cierre**: Al final del ciclo, tras validar pruebas y build, fusionar la rama de integración hacia `main`.

> [!IMPORTANT]
> El cumplimiento de este flujo garantiza que, si un cambio rompe algo, solo afecte a su rama de tarea y no bloquee el progreso del equipo. No realices commits directos en `main` ni en la rama de integración sin revisión previa.

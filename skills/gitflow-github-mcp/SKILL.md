---
name: gitflow-github-mcp
description: "Flujo de trabajo estricto con GitFlow y gestión automatizada de Issues, ramas y Pull Requests mediante GitHub MCP. Usar cuando el usuario pida planificar tareas, crear issues, ramas feature/bugfix/hotfix/release, commits semánticos o gestionar el ciclo de vida del repositorio."
license: MIT
metadata:
  version: "1.0.0"
  etiquetas: ["gitflow", "github", "mcp", "issues", "branches", "pull-requests"]
---

# GitFlow & GitHub MCP Workflow

Esta skill define el protocolo estándar para trabajar con el modelo de ramas **GitFlow** y la integración con el servidor **GitHub MCP** en este repositorio.

---

## 1. Estructura de Ramas (GitFlow)

El repositorio mantiene dos ramas de larga duración y tres tipos de ramas temporales:

| Rama                                | Propósito                                               | Rama Base / Origen | Destino de Merge                                     |
| ----------------------------------- | ------------------------------------------------------- | ------------------ | ---------------------------------------------------- |
| `main`                              | Código en producción (despliegues estables).            | —                  | Protegida (solo merges de `release/*` o `hotfix/*`). |
| `develop`                           | Rama principal de desarrollo e integración activa.      | `main`             | `main` (a través de releases).                       |
| `feature/<id-issue>-<nombre-corto>` | Nuevas funcionalidades o módulos.                       | `develop`          | `develop` (vía PR).                                  |
| `bugfix/<id-issue>-<nombre-corto>`  | Correcciones de errores durante desarrollo.             | `develop`          | `develop` (vía PR).                                  |
| `hotfix/<id-issue>-<nombre-corto>`  | Correcciones urgentes y críticas en producción.         | `main`             | `main` y `develop`.                                  |
| `release/v<version>`                | Preparación de versión y pruebas finales de entrega.    | `develop`          | `main` y `develop`.                                  |

---

## 2. Convención de Nomenclatura de Ramas y Commits

### 2.1 Ramas

- `feature/#12-auth-login`
- `feature/#15-modulo-facturacion`
- `bugfix/#22-error-calculo-impuestos`
- `hotfix/#30-cors-api-proxy`
- `release/v1.0.0`

### 2.2 Commits Semánticos (Conventional Commits)

Formato obligatorio: `<tipo>(<alcance>): <descripción concisa>`

- `feat(auth)`: nueva funcionalidad.
- `fix(pagos)`: corrección de un bug.
- `refactor(domain)`: refactorización sin cambios en el comportamiento externo.
- `test(pedidos)`: adición o corrección de pruebas.
- `docs(readme)`: cambios exclusivamente en documentación.
- `chore(deps)`: tareas de mantenimiento, dependencias o configuración CI/CD.

Ejemplo:

```bash
feat(pedidos): agregar caso de uso para registro de órdenes (#15)
```

---

## 3. Gestión de Issues mediante GitHub MCP

Al planificar o recibir una nueva funcionalidad, bug o tarea, el flujo debe crear el issue en GitHub antes de escribir código.

### 3.1 Herramienta GitHub MCP: `issue_write`

- **Servidor:** `github-mcp-server`
- **Tool:** `issue_write`
- **Operación:** `method: "create"`

### 3.2 Plantilla para Creación de Issues

```json
{
  "ServerName": "github-mcp-server",
  "ToolName": "issue_write",
  "Arguments": {
    "owner": "<owner>",
    "repo": "<repo>",
    "method": "create",
    "title": "feat(modulo): breve descripcion de la funcionalidad",
    "labels": ["enhancement"],
    "body": "## Descripción\nExplicación clara del requerimiento y valor para el proyecto.\n\n## Criterios de Aceptación\n- [ ] Criterio 1\n- [ ] Criterio 2\n\n## Tareas Técnicas\n- [ ] Modelado de dominio\n- [ ] Implementación de servicios/datos\n- [ ] Vista o endpoint\n- [ ] Tests unitarios y validación de build"
  }
}
```

---

## 4. Ciclo de Vida de una Tarea (Paso a Paso)

```
[1. Crear Issue con GitHub MCP]
               │
               ▼
[2. Crear rama: feature/#<id>-<nombre> desde develop]
               │
               ▼
[3. Desarrollar respetando la arquitectura y convenciones del proyecto]
               │
               ▼
[4. Validar calidad: lint, typecheck, tests y build]
               │
               ▼
[5. Commit semántico referenciando el issue (#<id>)]
               │
               ▼
[6. Crear Pull Request hacia develop con GitHub MCP (create_pull_request)]
```

---

## 5. Reglas de Oro

1. **Nunca hacer commits directos en `main`**.
2. **Siempre verificar el build antes de solicitar merge:** Todo branch debe pasar las validaciones del proyecto (format, lint, types, tests, build) antes de fusionarse.
3. **Cerrar issues con commits o PRs:** Incluir `Closes #<id>` o `Fixes #<id>` en la descripción del Pull Request.

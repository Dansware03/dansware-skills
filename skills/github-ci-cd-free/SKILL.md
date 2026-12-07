---
name: github-ci-cd-free
description: >
  Gestiona y mantiene actualizados los archivos de GitHub CI/CD (.github/dependabot.yml
  y .github/workflows/*.yml) para repositorios privados multi-módulo en la capa gratuita
  de GitHub (2,000 min/mes de Actions, alertas de Dependabot gratuitas). Garantiza la
  compatibilidad con arquitecturas backend/desktop/mobile/web y workflows de aprobación
  de Pull Requests. Úsala al agregar workflows, actualizar ecosistemas de Dependabot o
  verificar la compatibilidad con el plan Free.
---

# GitHub CI/CD en Plan Free

Guía de referencia para mantener los archivos de GitHub actualizados y correctamente
configurados para un repositorio **privado** multi-módulo en la **capa gratuita (Free) de GitHub**.

---

## 🏗️ Estructura del repositorio

```
proyecto/ (repositorio privado, plan Free)
├── backend/    → Base de datos / BaaS (migraciones SQL, edge functions, Docker)
├── desktop/    → Python / Arquitectura Hexagonal (requirements.txt o pyproject.toml)
├── mobile/     → Kotlin / Android (build.gradle o build.gradle.kts)
└── .github/
    ├── dependabot.yml
    └── workflows/
        └── pr-approval.yml
```

---

## 📋 Límites del Plan Gratuito (GitHub Free)

| Recurso                         | Límite Free                                         |
| ------------------------------- | --------------------------------------------------- |
| GitHub Actions (repos privados) | **2,000 minutos/mes**                               |
| Almacenamiento de Packages      | 500 MB                                              |
| Alertas de Dependabot           | **Gratis en todos los planes**                      |
| PRs de Dependabot abiertos      | Sin límite oficial (recomendado: ≤5 por ecosistema) |
| Branch protection rules         | ❌ Solo disponible en GitHub Pro/Team y superiores  |
| Required status checks          | ❌ Solo con branch protection (requiere pago)       |

> ⚠️ **Las Branch Protection Rules NO están disponibles en el plan Free para repos privados.**
> El workflow de pr-approval.yml funciona y reporta el estado, pero sin branch protection
> no puede _bloquear_ físicamente la fusión. Para bloquear fusiones sin aprobación,
> se necesita mínimo **GitHub Pro ($4/mes)** o usar un repositorio **público**.

---

## 📁 Archivo: `.github/dependabot.yml`

### Qué hace

Dependabot revisa automáticamente las dependencias de los tres módulos y crea
Pull Requests cuando hay actualizaciones disponibles o vulnerabilidades detectadas.

### Ecosistemas configurados

| Ecosistema       | Directorio | Qué revisa                                  |
| ---------------- | ---------- | ------------------------------------------- |
| `github-actions` | `/`        | Versiones de Actions en todos los workflows |
| `pip`            | `/desktop` | `requirements.txt` o `pyproject.toml`       |
| `gradle`         | `/mobile`  | `build.gradle` o `build.gradle.kts`         |

> ⚠️ El ecosistema `composer` (PHP) fue eliminado porque Supabase **no usa PHP**.
> El backend de Supabase son migraciones SQL + Docker, que no requieren Dependabot.

### Prerequisitos para que Dependabot funcione

Para **pip** (`/desktop`), debe existir uno de:

```
desktop/requirements.txt
desktop/pyproject.toml
desktop/Pipfile
```

Para **gradle** (`/mobile`), debe existir:

```
mobile/build.gradle
mobile/build.gradle.kts
mobile/app/build.gradle
```

### Cuándo actualizar `dependabot.yml`

- ✅ Al agregar un **nuevo módulo** al repositorio
- ✅ Al cambiar el gestor de dependencias (ej. de `requirements.txt` a `pyproject.toml`)
- ✅ Si el directorio de algún módulo cambia de nombre
- ✅ Si se crea un registro privado de paquetes que Dependabot necesita autenticar

### Cómo agregar un nuevo ecosistema

```yaml
# Ejemplo: agregar npm para un futuro módulo web
- package-ecosystem: "npm"
  directory: "/web"
  schedule:
    interval: "monthly"
    day: "monday"
    time: "09:00"
    timezone: "UTC"
  labels:
    - "dependabot"
    - "web"
  reviewers:
    - "<tech-lead-username>"
  open-pull-requests-limit: 5
```

---

## 📁 Archivo: `.github/workflows/pr-approval.yml`

### Qué hace

Verifica que el Líder Técnico (`<tech-lead-username>`) haya aprobado activamente un PR
antes de marcarlo como listo para fusión. Usa la API de GitHub para consultar
las revisiones activas del PR y reporta el estado como check de GitHub Actions.

### Flujo de ejecución

```
PR abierto/actualizado    →  El job se ejecuta con estado "pending"
                              └→ Si ya hay aprobación del Tech Lead: ✅ PASS
                              └→ Si no hay aprobación aún: ❌ FAIL (en espera)

Tech Lead aprueba el PR   →  El job se vuelve a ejecutar automáticamente
                              └→ Detecta la aprobación: ✅ PASS

Tech Lead descarta review →  El job se vuelve a ejecutar automáticamente
                              └→ Ya no hay aprobación activa: ❌ FAIL
```

### Limitación clave (Plan Free)

Sin **Branch Protection Rules** (que requieren plan de pago para repositorios privados),
el workflow puede reportar FAIL pero **no bloquea físicamente la fusión**. Para
verdaderamente bloquear la fusión:

**Opción A (sin costo):** Hacer el repositorio **público** → Branch Protection Rules disponibles.
**Opción B ($4/mes):** Actualizar a **GitHub Pro** → Branch Protection Rules en repos privados.
**Opción C (ya implementado):** Confiar en el proceso del equipo + el check visible en la UI.

### Cuándo actualizar `pr-approval.yml`

- ✅ Si el nombre de usuario del Tech Lead cambia
- ✅ Si se necesita agregar un segundo aprobador obligatorio
- ✅ Si se quiere cambiar las ramas objetivo del check
- ✅ Si el equipo crece y se necesita una lógica de aprobación por área

### Cómo agregar un segundo aprobador requerido

```yaml
# En el step 'Obtener revisiones del PR', cambiar:
const APROBADORES_REQUERIDOS = ['<tech-lead-username>', '<otro-aprobador>'];

const aprobaciones = reviews.filter(
r => r.state === 'APPROVED' && APROBADORES_REQUERIDOS.includes(r.user.login)
);

// Verificar que TODOS los aprobadores requeridos hayan aprobado
const aprobadoresPendientes = APROBADORES_REQUERIDOS.filter(
aprobador => !reviews.some(r => r.state === 'APPROVED' && r.user.login === aprobador)
);

const tieneAprobacion = aprobadoresPendientes.length === 0;
```

---

## ⚙️ Configuración requerida en GitHub (manual)

Para maximizar la efectividad del workflow, configurar en:
**Settings → Branches → Add branch ruleset** (o Branch protection rule):

```
Rama protegida: main (y develop si existe)

✓ Require a pull request before merging
  ✓ Require approvals: 1
  ✓ Dismiss stale pull request approvals when new commits are pushed

✓ Require status checks to pass before merging
  → Agregar check: "Verificar aprobación del Tech Lead"
```

> Esta configuración está disponible **solo con GitHub Pro o repositorio público**.

---

## 🔄 Ecosistemas de Dependabot válidos para este proyecto

| Ecosistema       | Cuándo usar                                                            |
| ---------------- | ---------------------------------------------------------------------- |
| `github-actions` | **Siempre** — mantiene Actions actualizadas                            |
| `pip`            | Cuando `/desktop` tenga `requirements.txt` o `pyproject.toml`          |
| `gradle`         | Cuando `/mobile` tenga `build.gradle` o `build.gradle.kts`             |
| `docker`         | Si `/backend` o algún módulo añade `Dockerfile` o `docker-compose.yml` |
| `npm`            | Si se agrega un módulo web/frontend con `package.json`                 |
| `bundler`        | ❌ NO usar (es para Ruby)                                              |
| `composer`       | ❌ NO usar (es para PHP — Supabase no lo usa)                          |

---

## 🚨 Errores comunes y soluciones

| Error                                              | Causa                           | Solución                                              |
| -------------------------------------------------- | ------------------------------- | ----------------------------------------------------- |
| Dependabot no crea PRs para `/desktop`             | No existe `requirements.txt`    | Crear el archivo con las dependencias                 |
| Dependabot no crea PRs para `/mobile`              | No existe `build.gradle`        | Asegurarse de que el módulo Android esté inicializado |
| El check de aprobación siempre aparece "skipped"   | El PR fue abierto sin trigger   | Agregar un commit vacío o cerrar/abrir el PR          |
| El check falla en el primer `pull_request` trigger | Normal — aún no hay aprobación  | El check pasará cuando el aprobador dé su review      |
| `composer` ecosystem error                         | Ecosistema equivocado eliminado | ✅ Ya corregido en el archivo actual                  |

---

## 📊 Consumo estimado de minutos de GitHub Actions (Plan Free)

| Workflow                                  | Minutos por ejecución | Ejecuciones/mes estimadas | Total/mes   |
| ----------------------------------------- | --------------------- | ------------------------- | ----------- |
| `pr-approval.yml`                         | ~0.5 min              | ~20 PRs × 3 eventos = 60  | ~30 min     |
| PRs de Dependabot (si se crean CI checks) | Sin CI adicional      | —                         | 0 min       |
| **Total estimado**                        |                       |                           | **~30 min** |

Margen disponible: **~1970 minutos/mes** para futuros workflows de CI/CD.

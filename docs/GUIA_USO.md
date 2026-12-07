# Guía de Uso e Instalación (`Dansware03/dansware-skills`)

Esta guía explica cómo instalar, actualizar y utilizar las **60 Agent Skills** de `Dansware03/dansware-skills` en **Google Antigravity**, **Claude Code**, **Cursor** y otros agentes compatibles con el estándar **Agent Skills**.

---

## 1. Requisitos previos

- **Node.js 18+** (para ejecutar `npx skills`).
- Un agente de desarrollo compatible (por ejemplo, **Google Antigravity**, Claude Code, Cursor o Codex).

---

## 2. Cómo instalar skills

La forma recomendada es usar la CLI `npx skills` directamente desde el repositorio de GitHub:

### Listar todas las skills disponibles
```bash
npx skills add Dansware03/dansware-skills --list
```

### Instalar una skill específica (en el proyecto actual)
```bash
npx skills add Dansware03/dansware-skills --skill nextjs
```

### Instalar varias skills o un Pack completo
Puedes pasar múltiples nombres separados por espacios después de `--skill`:
```bash
npx skills add Dansware03/dansware-skills --skill postgresql-table-design sqlite-ops convenciones-local-first
```
> Consulta **[`PACKS.md`](PACKS.md)** para copiar comandos prearmados según tu stack.

### Instalar todas las 60 skills
```bash
npx skills add Dansware03/dansware-skills --all
```

### Instalar de forma global (`-g`)
Agrega la bandera `-g` para que la skill quede disponible en **todos** tus proyectos, no solo en el repositorio actual:
```bash
npx skills add Dansware03/dansware-skills --skill extractor-de-contexto -g
```

---

## 3. Uso en Google Antigravity: Local vs. Global

Google Antigravity descubre automáticamente las skills instaladas mediante sus archivos `SKILL.md` y las activa cuando tu solicitud coincide con la `description` de la skill (o cuando la mencionas explícitamente).

| Modo | Dónde se instala | Cuándo usarlo |
| :--- | :--- | :--- |
| **Local (Proyecto)** | Dentro del repositorio actual (`.agents/skills/<nombre>/`) | Ideal para skills específicas del stack del proyecto (ej. `nextjs`, `android-media3-streaming`, `pyside6-hexagonal-desktop`). Permite versionar o compartir la configuración con el equipo. |
| **Global (`-g`)** | En tu directorio de usuario (`~/.agents/skills/<nombre>/`) | Ideal para skills transversales que usas en cualquier proyecto (ej. `commit-work`, `extractor-de-contexto`, `anti-ai-slop-ui`, `gitflow-sprint-workflow`). |

### Cómo invocar una skill en el chat
1. **Automático:** Describe tu tarea normalmente (por ejemplo: *"Crea una migración en PostgreSQL para la tabla de facturas con IGTF en Venezuela"*). El agente leerá las skills relevantes (`postgresql-table-design`, `facturacion-fiscal-ve`) antes de actuar.
2. **Explícito:** Puedes pedirle al agente directamente: *"Usa la skill `nextjs-16-proxy-compliance` para auditar mi archivo `proxy.ts`"*.

---

## 4. Cómo actualizar o gestionar skills

Para mantener tus skills al día con las últimas mejoras del repositorio:

```bash
# Verificar actualizaciones disponibles
npx skills check

# Actualizar todas las skills instaladas a la última versión
npx skills update

# Reinstalar o sobrescribir una skill puntual desde el repositorio
npx skills add Dansware03/dansware-skills --skill <nombre>
```

Si instalaste una skill en un proyecto y ya no la necesitas, simplemente elimina su carpeta dentro de `.agents/skills/<nombre>` (local) o `~/.agents/skills/<nombre>` (global), o usa `npx skills remove <nombre>` si tu versión de la CLI lo soporta.

---

## 5. Estructura interna de una Skill

Cada skill en `skills/<nombre>/` sigue la especificación oficial de **Agent Skills**:

```text
skills/<nombre>/
├── SKILL.md          # Obligatorio: frontmatter YAML (name, description) + instrucciones
├── references/       # Opcional: guías técnicas, esquemas o normativa detallada
├── scripts/          # Opcional: scripts auxiliares (ej. auditoría en Python)
└── assets/           # Opcional: plantillas o recursos estáticos
```

### Anatomía de `SKILL.md`
1. **Frontmatter YAML** al inicio del archivo:
   ```yaml
   ---
   name: nombre-de-la-skill
   description: Qué hace exactamente la skill y cuándo debe activarla el agente.
   ---
   ```
2. **Cuerpo en Markdown**: Reglas, arquitectura, ejemplos de código, listas de verificación y restricciones que el agente sigue al ejecutar la tarea.

> ¿Quieres crear tus propias skills siguiendo este estándar en español? Instala [`crear-habilidades`](../skills/crear-habilidades/SKILL.md):
> ```bash
> npx skills add Dansware03/dansware-skills --skill crear-habilidades
> ```

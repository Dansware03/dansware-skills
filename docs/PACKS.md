# Guía detallada de Packs de Skills (`Dansware03/dansware-skills`)

Esta guía agrupa las **60 skills** del repositorio en **packs temáticos** listos para instalar según el tipo de proyecto que estés construyendo. Cada pack incluye su objetivo, el stack tecnológico que cubre, el listado de skills con su función específica y el comando exacto para instalarlo con `npx skills add`.

> **Tip:** Todos los comandos instalan las skills en el **proyecto actual** (modo local). Si prefieres tenerlas disponibles en todos tus repositorios, agrega `-g` al final del comando. Más detalles en [`GUIA_USO.md`](GUIA_USO.md).

---

## Índice de Packs

1. [Pack Web Next.js & React](#1-pack-web-nextjs--react)
2. [Pack Android & Jetpack Compose](#2-pack-android--jetpack-compose)
3. [Pack App Radio / Streaming Media3](#3-pack-app-radio--streaming-media3)
4. [Pack Python & Desktop PySide6](#4-pack-python--desktop-pyside6)
5. [Pack Bases de Datos PostgreSQL / SQLite](#5-pack-bases-de-datos-postgresql--sqlite)
6. [Pack MikroTik & Redes ISP](#6-pack-mikrotik--redes-isp)
7. [Pack Normativa Venezuela](#7-pack-normativa-venezuela)
8. [Pack Arquitectura, GitFlow, CI/CD & Calidad](#8-pack-arquitectura-gitflow-cicd--calidad)
9. [Pack UI Anti-IA, Formularios & Copywriting/Marketing](#9-pack-ui-anti-ia-formularios--copywritingmarketing)
10. [Skills complementarias de Edge IA & Web Ligera](#10-skills-complementarias-de-edge-ia--web-ligera)

---

## 1. Pack Web Next.js & React

- **Objetivo:** Construir aplicaciones web modernas full-stack con arquitectura modular por dominios, autenticación PKCE segura, control de acceso por roles, exportación a Excel y despliegue continuo.
- **Stack cubierto:** Next.js 16+ (App Router, `proxy.ts`, `'use cache'`), React 19 (`<ViewTransition>`), TypeScript, Supabase (`@supabase/ssr`, RLS), Zod, ExcelJS, Netlify.
- **Skills incluidas (10):**
  - [`nextjs`](../skills/nextjs/SKILL.md): Reglas actualizadas de Next.js 16+, Turbopack y APIs asíncronas.
  - [`nextjs-app-router-patterns`](../skills/nextjs-app-router-patterns/SKILL.md): Server Components, Server Actions, Suspense y estrategias de caché.
  - [`nextjs-16-proxy-compliance`](../skills/nextjs-16-proxy-compliance/SKILL.md): Migración y auditoría de `proxy.ts` (antes `middleware.ts`).
  - [`nextjs-16-password-recovery`](../skills/nextjs-16-password-recovery/SKILL.md): Flujo PKCE y manejo correcto de cookies en `NextResponse.redirect` con Supabase.
  - [`arquitectura-modular`](../skills/arquitectura-modular/SKILL.md): Organización por dominios, páginas delgadas y esquemas Zod.
  - [`roles-y-cargos`](../skills/roles-y-cargos/SKILL.md): Control de acceso binario (`ADMIN` vs rol operativo) en rutas, Actions y RLS.
  - [`react-composition-patterns`](../skills/react-composition-patterns/SKILL.md): Compound components, context y eliminación de props booleanas excesivas.
  - [`react-view-transitions`](../skills/react-view-transitions/SKILL.md): Transiciones de vista nativas con React 19 y Next.js.
  - [`exceljs-nextjs`](../skills/exceljs-nextjs/SKILL.md): Generación e importación de `.xlsx` con estilos corporativos y streaming sin OOM.
  - [`deploy-to-netlify`](../skills/deploy-to-netlify/SKILL.md): Configuración de builds, previews, variables de entorno y producción en Netlify.

**Comando de instalación:**
```bash
npx skills add Dansware03/dansware-skills --skill nextjs nextjs-app-router-patterns nextjs-16-proxy-compliance nextjs-16-password-recovery arquitectura-modular roles-y-cargos react-composition-patterns react-view-transitions exceljs-nextjs deploy-to-netlify
```

> **Combinación recomendada:** Suma [`postgresql-table-design`](../skills/postgresql-table-design/SKILL.md) del Pack 5 y [`diseno-ui-anti-ia`](../skills/diseno-ui-anti-ia/SKILL.md) del Pack 9.

---

## 2. Pack Android & Jetpack Compose

- **Objetivo:** Desarrollar, probar y publicar aplicaciones Android nativas de calidad de producción con arquitectura limpia, UI responsiva y cumplimiento total de Google Play.
- **Stack cubierto:** Kotlin, Jetpack Compose, Material 3, MVVM, Hilt, Room 3, DataStore, Paging 3, JUnit 5, MockK, Turbine, Google Play Console (`targetSdk 36`).
- **Skills incluidas (6):**
  - [`android-kotlin-compose`](../skills/android-kotlin-compose/SKILL.md): Arquitectura MVVM multi-módulo, Hilt, Room 3, DataStore y Paging 3.
  - [`compose-previews`](../skills/compose-previews/SKILL.md): Patrón Stateful/Stateless, diseño adaptativo y cuádruples `@Preview` (teléfono/tablet, claro/oscuro).
  - [`kotlin-testing-android`](../skills/kotlin-testing-android/SKILL.md): Unit tests, UI tests con `composeTestRule`, Room en memoria y flujos offline-first.
  - [`android-adaptive-assets`](../skills/android-adaptive-assets/SKILL.md): Dimensiones, zonas seguras, drawables/mipmaps por flavor y auditoría con Python.
  - [`play-store-android`](../skills/play-store-android/SKILL.md): Políticas obligatorias, minimización de permisos, cifrado y tamaño de AAB.
  - [`android-play-store-release`](../skills/android-play-store-release/SKILL.md): Checklist completo de firma, build AAB, foreground services, In-App Update/Review y subida a Play Console.

**Comando de instalación:**
```bash
npx skills add Dansware03/dansware-skills --skill android-kotlin-compose compose-previews kotlin-testing-android android-adaptive-assets play-store-android android-play-store-release
```

---

## 3. Pack App Radio / Streaming Media3

- **Objetivo:** Crear aplicaciones de radio y streaming de audio en vivo multi-dispositivo con reproducción estable en segundo plano, metadatos ICY y controles adaptativos.
- **Stack cubierto:** AndroidX Media3 (`MediaSessionService`, ExoPlayer), HLS/Shoutcast, Hilt, Gradle Version Catalogs, Jetpack Compose, Coil 3, Android Mobile, Android TV, Wear OS, Android Auto.
- **Skills incluidas (5):**
  - [`android-radio-architecture`](../skills/android-radio-architecture/SKILL.md): Scaffold Gradle multi-módulo, Version Catalogs, Hilt y reglas de capas Clean Architecture.
  - [`android-media3-streaming`](../skills/android-media3-streaming/SKILL.md): Motor de streaming en `:core:media`, AudioFocus, parsing ICY y `MediaController`.
  - [`android-radio-compose-ui`](../skills/android-radio-compose-ui/SKILL.md): Pantallas de reproductor, `StateFlow`, `WindowSizeClass`, sleep timer y accesibilidad.
  - [`android-adaptive-assets`](../skills/android-adaptive-assets/SKILL.md): Íconos, banners TV, recursos Wear OS y assets de Play Store.
  - [`android-play-store-release`](../skills/android-play-store-release/SKILL.md): Publicación y suplementos específicos para TV, Wear OS y servicios de reproducción en primer plano.

**Comando de instalación:**
```bash
npx skills add Dansware03/dansware-skills --skill android-radio-architecture android-media3-streaming android-radio-compose-ui android-adaptive-assets android-play-store-release
```

---

## 4. Pack Python & Desktop PySide6

- **Objetivo:** Construir aplicaciones de escritorio robustas para Windows 10/11 con arquitectura desacoplada, tema nativo oscuro/claro, generación de PDFs y compilación limpia con Nuitka.
- **Stack cubierto:** Python 3.12–3.14+, PySide6 (Qt 6.8–6.12), Nuitka, `asyncio`, `docxtpl`, `docx2pdf` / LibreOffice, `pytest` / `pytest-qt`, `uv` / `pyproject.toml`, `cProfile`.
- **Skills incluidas (8):**
  - [`pyside6-hexagonal-desktop`](../skills/pyside6-hexagonal-desktop/SKILL.md): Estructura Hexagonal (Ports & Adapters con `Protocol`), workers y compatibilidad Nuitka.
  - [`hexagonal-pyside6-di`](../skills/hexagonal-pyside6-di/SKILL.md): Inyección de dependencias manual (`AppContainer`) sin librerías externas.
  - [`pyside6-darkmode-win`](../skills/pyside6-darkmode-win/SKILL.md): Modo oscuro/claro nativo con `colorScheme()`, estilo `windows11` y efecto Mica.
  - [`testing-python-desktop`](../skills/testing-python-desktop/SKILL.md): Tests de dominio con fakes, integración SQLite `:memory:` y widgets con `pytest-qt`.
  - [`async-python-patterns`](../skills/async-python-patterns/SKILL.md): Concurrencia no bloqueante con `asyncio` y `async/await`.
  - [`pdf-generation-python`](../skills/pdf-generation-python/SKILL.md): Reportes y documentos PDF dinámicos desde plantillas `.docx` con Jinja2.
  - [`python-packaging`](../skills/python-packaging/SKILL.md): Empaquetado moderno PEP 621/639/735 con `uv`, `hatchling` o `setuptools`.
  - [`python-performance-optimization`](../skills/python-performance-optimization/SKILL.md): Perfilado de CPU/memoria y optimización de cuellos de botella.

**Comando de instalación:**
```bash
npx skills add Dansware03/dansware-skills --skill pyside6-hexagonal-desktop hexagonal-pyside6-di pyside6-darkmode-win testing-python-desktop async-python-patterns pdf-generation-python python-packaging python-performance-optimization
```

> **Combinación recomendada:** Suma [`sqlite-ops`](../skills/sqlite-ops/SKILL.md) y [`convenciones-local-first`](../skills/convenciones-local-first/SKILL.md) del Pack 5 si tu app trabaja offline con sincronización.

---

## 5. Pack Bases de Datos PostgreSQL / SQLite

- **Objetivo:** Garantizar integridad de datos, alto rendimiento en consultas y coherencia estructural entre bases de datos locales embebidas y servidores PostgreSQL/Supabase.
- **Stack cubierto:** PostgreSQL 15–19, Supabase RLS, SQLite 3.45–3.55+ (WAL, `STRICT`, `EXPLAIN QUERY PLAN`), arquitectura Local-First multiplataforma.
- **Skills incluidas (3):**
  - [`postgresql-table-design`](../skills/postgresql-table-design/SKILL.md): Modelado de tablas, tipos, índices, particionamiento y políticas RLS.
  - [`sqlite-ops`](../skills/sqlite-ops/SKILL.md): Configuración óptima de SQLite embebido (WAL, `busy_timeout`, foreign keys, transacciones atómicas).
  - [`convenciones-local-first`](../skills/convenciones-local-first/SKILL.md): Nomenclatura y convenciones compartidas entre Python, Kotlin y PostgreSQL.

**Comando de instalación:**
```bash
npx skills add Dansware03/dansware-skills --skill postgresql-table-design sqlite-ops convenciones-local-first
```

---

## 6. Pack MikroTik & Redes ISP

- **Objetivo:** Diseñar, asegurar y automatizar redes ISP/Hotspot sobre RouterOS v7, así como construir aplicaciones Android/Kotlin que administren routers MikroTik vía REST API.
- **Stack cubierto:** MikroTik RouterOS v7 (7.24+ / 7.25+), REST API, `.rsc` scripting, IPv4/IPv6 Dual-Stack, Firewall Stateful, PCQ/HTB/CAKE QoS, Kotlin, Ktor, OkHttp, Room.
- **Skills incluidas (7):**
  - [`mikrotik-ros-api`](../skills/mikrotik-ros-api/SKILL.md): Cliente Kotlin/Ktor con HTTP Basic, certificados self-signed y manejo de respuestas String.
  - [`mikrotik-hotspot-api`](../skills/mikrotik-hotspot-api/SKILL.md): Gestión CRUD de `/ip/hotspot`, tickets, sesiones activas y caché offline en Room.
  - [`mikrotik-system-api`](../skills/mikrotik-system-api/SKILL.md): Diagnóstico de `/system` e `/interface`, recursos, ARP, logs y reboot controlado.
  - [`mikrotik-ip-networking`](../skills/mikrotik-ip-networking/SKILL.md): Subnetting CIDR, IP Pools, DHCP, Bridges e IPv6 (SLAAC, DHCPv6-PD).
  - [`mikrotik-firewall-sec`](../skills/mikrotik-firewall-sec/SKILL.md): Firewall Stateful, Address-Lists de aislamiento/corte, NAT, Mangle y hardening.
  - [`mikrotik-traffic-qos`](../skills/mikrotik-traffic-qos/SKILL.md): Planes de velocidad con PCQ, Queue Tree HTB, prioridades Mangle y CAKE.
  - [`mikrotik-scripting`](../skills/mikrotik-scripting/SKILL.md): Scripts `.rsc`, schedulers y webhooks con `/tool fetch`.

**Comando de instalación:**
```bash
npx skills add Dansware03/dansware-skills --skill mikrotik-ros-api mikrotik-hotspot-api mikrotik-system-api mikrotik-ip-networking mikrotik-firewall-sec mikrotik-traffic-qos mikrotik-scripting
```

---

## 7. Pack Normativa Venezuela

- **Objetivo:** Incorporar reglas legales, tributarias y educativas oficiales de Venezuela sin errores de cálculo ni incumplimientos normativos en sistemas POS, ERP o escolares.
- **Stack cubierto:** Agnóstico de stack (Web, Desktop o Móvil) — Normativa SENIAT, Imprenta Digital / Impresora Fiscal, IVA, IGTF 3%, tasa BCV, MPPE / SAIME.
- **Skills incluidas (2):**
  - [`facturacion-fiscal-ve`](../skills/facturacion-fiscal-ve/SKILL.md): Reglas fiscales de facturación, notas de crédito/débito y cobros multimoneda en Venezuela.
  - [`cedula-escolar-venezuela`](../skills/cedula-escolar-venezuela/SKILL.md): Cálculo y validación de la Cédula Escolar de 12 dígitos y transición a Cédula de Identidad.

**Comando de instalación:**
```bash
npx skills add Dansware03/dansware-skills --skill facturacion-fiscal-ve cedula-escolar-venezuela
```

---

## 8. Pack Arquitectura, GitFlow, CI/CD & Calidad

- **Objetivo:** Estandarizar la arquitectura de software, el flujo de trabajo en Git/GitHub, la automatización de CI/CD en capa gratuita, la documentación técnica y el comportamiento preciso de los agentes.
- **Stack cubierto:** Clean/Hexagonal/DDD, Git, GitHub MCP, GitHub Actions & Dependabot (Free Tier), TSDoc/TypeDoc, Sphinx (reST), Agent Skills Spec.
- **Skills incluidas (9):**
  - [`architecture-patterns`](../skills/architecture-patterns/SKILL.md): Clean Architecture, Hexagonal y Domain-Driven Design.
  - [`gitflow-github-mcp`](../skills/gitflow-github-mcp/SKILL.md): Gestión automatizada de Issues, ramas y PRs con GitHub MCP.
  - [`gitflow-sprint-workflow`](../skills/gitflow-sprint-workflow/SKILL.md): Ramas por sprint, commits atómicos e integración hacia `develop` y `main`.
  - [`commit-work`](../skills/commit-work/SKILL.md): Commits limpios, acotados y revisables.
  - [`github-ci-cd-free`](../skills/github-ci-cd-free/SKILL.md): Workflows de Actions y Dependabot optimizados para el límite de 2,000 min/mes.
  - [`documentacion-codigo`](../skills/documentacion-codigo/SKILL.md): TSDoc para TypeScript/React y TypeDoc bajo filosofía YAGNI.
  - [`docstrings-sphinx`](../skills/docstrings-sphinx/SKILL.md): Docstrings en formato Sphinx (reST) para Python.
  - [`extractor-de-contexto`](../skills/extractor-de-contexto/SKILL.md): Protocolo anti-alucinaciones para recopilar requisitos antes de programar.
  - [`crear-habilidades`](../skills/crear-habilidades/SKILL.md): Creación de nuevas Agent Skills en español siguiendo la especificación oficial.

**Comando de instalación:**
```bash
npx skills add Dansware03/dansware-skills --skill architecture-patterns gitflow-github-mcp gitflow-sprint-workflow commit-work github-ci-cd-free documentacion-codigo docstrings-sphinx extractor-de-contexto crear-habilidades
```

---

## 9. Pack UI Anti-IA, Formularios & Copywriting/Marketing

- **Objetivo:** Elevar el acabado visual y la seguridad de interfaces de usuario, eliminar clichés de diseño generado por IA y optimizar textos de conversión con analítica accionable.
- **Stack cubierto:** Web, Jetpack Compose, documentos PDF/impresos, Design Tokens, validación y sanitización zero-trust, Copywriting SaaS, Analytics.
- **Skills incluidas (10):**
  - [`anti-ai-slop-ui`](../skills/anti-ai-slop-ui/SKILL.md): Auditoría UI/UX anti-IA para apps móviles, web y documentos generados.
  - [`diseno-ui-anti-ia`](../skills/diseno-ui-anti-ia/SKILL.md): Diseño artesanal editorial para aplicaciones web y landing pages.
  - [`design-system-patterns`](../skills/design-system-patterns/SKILL.md): Sistemas de diseño con tokens, theming y librerías de componentes.
  - [`field-preformatting`](../skills/field-preformatting/SKILL.md): Normalización y limpieza automática de campos de formulario.
  - [`field-validation-patterns`](../skills/field-validation-patterns/SKILL.md): Reglas universales de validación por tipo de campo.
  - [`field-security-hardening`](../skills/field-security-hardening/SKILL.md): Blindaje contra XSS, SQLi, ReDoS y desbordamientos a nivel de campo.
  - [`copywriting`](../skills/copywriting/SKILL.md): Redacción persuasiva enfocada en conversión.
  - [`copy-editing`](../skills/copy-editing/SKILL.md): Edición sistemática de textos comerciales existentes.
  - [`marketing-ideas`](../skills/marketing-ideas/SKILL.md): Estrategias de crecimiento y lanzamiento para SaaS.
  - [`analytics-tracking`](../skills/analytics-tracking/SKILL.md): Implementación de eventos y medición de métricas clave.

**Comando de instalación:**
```bash
npx skills add Dansware03/dansware-skills --skill anti-ai-slop-ui diseno-ui-anti-ia design-system-patterns field-preformatting field-validation-patterns field-security-hardening copywriting copy-editing marketing-ideas analytics-tracking
```

---

## 10. Skills complementarias de Edge IA & Web Ligera

Si tu proyecto requiere inferencia de IA serverless en el edge o un backend web ligero sin frameworks:

- [`cloudflare-workers-ai`](../skills/cloudflare-workers-ai/SKILL.md): Despliegue de LLMs y embeddings en Cloudflare Workers AI con `wrangler`.
- [`vanilla-web-ops`](../skills/vanilla-web-ops/SKILL.md): Backend nativo en PHP 8 (PDO) + frontend con Vanilla JS sin bloat.

```bash
npx skills add Dansware03/dansware-skills --skill cloudflare-workers-ai vanilla-web-ops
```

# Dansware Skills

> **Colección profesional de 60 Agent Skills listas para producción**, diseñadas para potenciar agentes de IA en proyectos Web (Next.js 16 / React 19), Android (Kotlin / Jetpack Compose / Media3), Desktop (Python / PySide6), Redes MikroTik (RouterOS v7), Bases de Datos, Normativa de Venezuela, UI/UX Anti-IA y flujos de ingeniería.

[![Total Skills](https://img.shields.io/badge/Skills-60-0A66C2?style=flat-square)](#-cat%C3%A1logo-completo-de-las-60-skills)
[![Agent Skills Spec](https://img.shields.io/badge/Agent_Skills-Compatible-10B981?style=flat-square)](docs/GUIA_USO.md)
[![CLI](https://img.shields.io/badge/CLI-npx_skills_add-111827?style=flat-square)](#-instalaci%C3%B3n-r%C3%A1pida)

Compatible de forma nativa con **`npx skills add`**, **Google Antigravity**, **Claude Code**, **Cursor**, **Codex** y cualquier agente que siga el estándar **Agent Skills (`SKILL.md`)**.

---

## Navegación rápida

- [Instalación rápida](#-instalaci%C3%B3n-r%C3%A1pida)
- [Packs de Skills recomendados](#-packs-de-skills-recomendados-por-tipo-de-proyecto)
- [Catálogo completo de las 60 skills](#-cat%C3%A1logo-completo-de-las-60-skills)
- [Guía detallada de Packs (`docs/PACKS.md`)](docs/PACKS.md)
- [Guía de uso e instalación (`docs/GUIA_USO.md`)](docs/GUIA_USO.md)

---

## Instalación rápida

Usa la CLI oficial de Skills (`npx skills`) para explorar e instalar directamente desde `Dansware03/dansware-skills`:

```bash
# 1. Listar las 60 skills disponibles en el repositorio
npx skills add Dansware03/dansware-skills --list

# 2. Instalar una skill específica en el proyecto actual (local)
npx skills add Dansware03/dansware-skills --skill <nombre>

# 3. Instalar varias skills a la vez
npx skills add Dansware03/dansware-skills --skill nextjs arquitectura-modular postgresql-table-design

# 4. Instalar de forma global (-g) para usarla en todos tus proyectos
npx skills add Dansware03/dansware-skills --skill <nombre> -g

# 5. Instalar todas las 60 skills del repositorio
npx skills add Dansware03/dansware-skills --all
```

> ¿Dudas sobre instalación local vs. global en Google Antigravity, actualización o estructura de una skill? Consulta la **[Guía de Uso completa](docs/GUIA_USO.md)**.

---

## Packs de Skills recomendados por tipo de proyecto

En lugar de instalar todo a la vez, elige el pack que coincide con tu stack. Cada comando está listo para copiar y pegar (agrega `-g` al final si deseas instalarlo de forma global).

### 1. Pack Web Next.js & React
Ideal para aplicaciones Next.js 16+ (App Router), React 19, Supabase, control de roles y despliegue en Netlify.
```bash
npx skills add Dansware03/dansware-skills --skill nextjs nextjs-app-router-patterns nextjs-16-proxy-compliance nextjs-16-password-recovery arquitectura-modular roles-y-cargos react-composition-patterns react-view-transitions exceljs-nextjs deploy-to-netlify
```

### 2. Pack Android & Jetpack Compose
Para apps Android modernas con Kotlin, Compose, MVVM, Hilt, Room 3, previews responsivos, testing y publicación en Play Store.
```bash
npx skills add Dansware03/dansware-skills --skill android-kotlin-compose compose-previews kotlin-testing-android android-adaptive-assets play-store-android android-play-store-release
```

### 3. Pack App Radio / Streaming Media3
Especializado en apps de radio y streaming en vivo multi-dispositivo (Mobile, TV, Wear OS, Auto) con AndroidX Media3 y ExoPlayer.
```bash
npx skills add Dansware03/dansware-skills --skill android-radio-architecture android-media3-streaming android-radio-compose-ui android-adaptive-assets android-play-store-release
```

### 4. Pack Python & Desktop PySide6
Para aplicaciones de escritorio en Windows 10/11 con Python 3.12+, PySide6 (Qt 6), Arquitectura Hexagonal, Nuitka y PDFs.
```bash
npx skills add Dansware03/dansware-skills --skill pyside6-hexagonal-desktop hexagonal-pyside6-di pyside6-darkmode-win testing-python-desktop async-python-patterns pdf-generation-python python-packaging python-performance-optimization
```

### 5. Pack Bases de Datos PostgreSQL / SQLite
Para modelado relacional, índices, RLS, SQLite embebido en modo WAL y convenciones Local-First multiplataforma.
```bash
npx skills add Dansware03/dansware-skills --skill postgresql-table-design sqlite-ops convenciones-local-first
```

### 6. Pack MikroTik & Redes ISP
Para ingeniería de redes RouterOS v7, QoS, Firewall, scripting `.rsc` y apps Android/Kotlin conectadas a la REST API de MikroTik.
```bash
npx skills add Dansware03/dansware-skills --skill mikrotik-ros-api mikrotik-hotspot-api mikrotik-system-api mikrotik-ip-networking mikrotik-firewall-sec mikrotik-traffic-qos mikrotik-scripting
```

### 7. Pack Normativa Venezuela
Reglas técnicas, tributarias y educativas oficiales de Venezuela (SENIAT, IVA/IGTF, BCV, MPPE/SAIME).
```bash
npx skills add Dansware03/dansware-skills --skill facturacion-fiscal-ve cedula-escolar-venezuela
```

### 8. Pack Arquitectura, GitFlow & Testing
Para estandarizar arquitectura backend, ramas por sprint, GitHub MCP, CI/CD gratuito, docstrings y prevención de alucinaciones.
```bash
npx skills add Dansware03/dansware-skills --skill architecture-patterns gitflow-github-mcp gitflow-sprint-workflow commit-work github-ci-cd-free documentacion-codigo docstrings-sphinx extractor-de-contexto crear-habilidades
```

### 9. Pack UI Anti-IA, Formularios & Copywriting/Marketing
Para eliminar el aspecto genérico de IA en interfaces, blindar formularios y redactar copy de alta conversión con analítica.
```bash
npx skills add Dansware03/dansware-skills --skill anti-ai-slop-ui diseno-ui-anti-ia design-system-patterns field-preformatting field-validation-patterns field-security-hardening copywriting copy-editing marketing-ideas analytics-tracking
```

> Explora el detalle de objetivos, stacks cubiertos y flujos combinados en **[`docs/PACKS.md`](docs/PACKS.md)**.

---

## Catálogo completo de las 60 skills

Todas las skills verificadas del repositorio, agrupadas por especialidad.

### 1. Web, Next.js 16 & React 19 (11)

| Skill | Qué hace | Para qué se usaría | Comando de instalación |
| :--- | :--- | :--- | :--- |
| [`nextjs`](skills/nextjs/SKILL.md) | Define patrones de producción para Next.js 16+ y App Router (`proxy.ts`, params asíncronos, `'use cache'`, `revalidateTag`/`updateTag`, Turbopack). | Construir o migrar proyectos desde Next.js 15 a Next.js 16+ evitando APIs deprecadas. | `npx skills add Dansware03/dansware-skills --skill nextjs` |
| [`nextjs-app-router-patterns`](skills/nextjs-app-router-patterns/SKILL.md) | Aplica patrones avanzados de Server Components, Server Actions, rutas paralelas/interceptadas, streaming con Suspense y caché. | Diseñar arquitecturas de rutas, layouts complejos y estrategias de data fetching en App Router. | `npx skills add Dansware03/dansware-skills --skill nextjs-app-router-patterns` |
| [`nextjs-16-proxy-compliance`](skills/nextjs-16-proxy-compliance/SKILL.md) | Establece reglas de cumplimiento para `proxy.ts` (antes `middleware.ts`), `skipProxyUrlNormalize` y refresco de sesión en el límite de red. | Crear o auditar `proxy.ts` y migrar middlewares heredados en Next.js 16+. | `npx skills add Dansware03/dansware-skills --skill nextjs-16-proxy-compliance` |
| [`nextjs-16-password-recovery`](skills/nextjs-16-password-recovery/SKILL.md) | Resuelve flujos de recuperación de contraseñas, PKCE (`exchangeCodeForSession`) y cookies en `NextResponse.redirect` con `@supabase/ssr`. | Implementar auth callbacks, restablecimiento de claves y redirecciones seguras con sesión. | `npx skills add Dansware03/dansware-skills --skill nextjs-16-password-recovery` |
| [`arquitectura-modular`](skills/arquitectura-modular/SKILL.md) | Organiza aplicaciones Next.js + Supabase por dominios modulares, Server Actions tipados, esquemas Zod y páginas delgadas. | Mantener codebases Next.js escalables y desacoplados por módulo de negocio. | `npx skills add Dansware03/dansware-skills --skill arquitectura-modular` |
| [`roles-y-cargos`](skills/roles-y-cargos/SKILL.md) | Define control de accesos y roles binarios (`ADMIN` vs rol operativo) en Next.js y políticas RLS de Supabase. | Diseñar permisos, guardias de rutas/Server Actions, políticas RLS y menús condicionales. | `npx skills add Dansware03/dansware-skills --skill roles-y-cargos` |
| [`react-composition-patterns`](skills/react-composition-patterns/SKILL.md) | Guía de composición escalable para React 19 (compound components, render props, context providers sin proliferación de props booleanas). | Diseñar librerías de componentes o refactorizar UIs complejas con Shadcn / Base UI. | `npx skills add Dansware03/dansware-skills --skill react-composition-patterns` |
| [`react-view-transitions`](skills/react-view-transitions/SKILL.md) | Implementa animaciones nativas con la View Transition API de React 19 y Next.js (`<ViewTransition>`, `startViewTransition`, CSS). | Añadir transiciones fluidas entre rutas y componentes sin librerías pesadas. | `npx skills add Dansware03/dansware-skills --skill react-view-transitions` |
| [`exceljs-nextjs`](skills/exceljs-nextjs/SKILL.md) | Estándares para generar, estilizar, leer y transmitir archivos `.xlsx` en Next.js con ExcelJS (fórmulas, `numFmt`, streaming `WorkbookWriter`). | Exportar reportes contables/tabulares o importar hojas Excel sin desbordar memoria (OOM). | `npx skills add Dansware03/dansware-skills --skill exceljs-nextjs` |
| [`deploy-to-netlify`](skills/deploy-to-netlify/SKILL.md) | Flujo completo para desplegar aplicaciones Next.js en Netlify (preview deployments, Netlify CLI, variables de entorno y producción). | Publicar proyectos Next.js en Netlify y automatizar entornos de staging/producción. | `npx skills add Dansware03/dansware-skills --skill deploy-to-netlify` |
| [`vanilla-web-ops`](skills/vanilla-web-ops/SKILL.md) | Buenas prácticas para controladores nativos en PHP 8 (PDO, sesiones seguras) y manipulación DOM con Vanilla JS + `fetch`. | Desarrollar aplicaciones web ligeras sin frameworks ni dependencias innecesarias. | `npx skills add Dansware03/dansware-skills --skill vanilla-web-ops` |

---

### 2. Android, Jetpack Compose & Google Play (6)

| Skill | Qué hace | Para qué se usaría | Comando de instalación |
| :--- | :--- | :--- | :--- |
| [`android-kotlin-compose`](skills/android-kotlin-compose/SKILL.md) | Patrones de producción para Android con Kotlin, Jetpack Compose, MVVM, Hilt, Room 3, DataStore, Paging 3 y arquitectura multi-módulo. | Crear proyectos, pantallas, ViewModels y repositorios Android con estándares modernos. | `npx skills add Dansware03/dansware-skills --skill android-kotlin-compose` |
| [`compose-previews`](skills/compose-previews/SKILL.md) | Aplica el patrón Stateful/Stateless, diseño adaptativo (`WindowSizeClass`/`BoxWithConstraints`) y cuádruples `@Preview` (teléfono/tablet, claro/oscuro). | Diseñar o refactorizar pantallas Compose responsivas y verificables en Android Studio. | `npx skills add Dansware03/dansware-skills --skill compose-previews` |
| [`kotlin-testing-android`](skills/kotlin-testing-android/SKILL.md) | Estrategia de testing Android (API 26–36) con JUnit 5, MockK, Turbine, `composeTestRule`, Room en memoria y pruebas offline-first. | Cubrir con tests unitarios y de UI ViewModels, repositorios, pantallas y sincronización. | `npx skills add Dansware03/dansware-skills --skill kotlin-testing-android` |
| [`android-adaptive-assets`](skills/android-adaptive-assets/SKILL.md) | Especificación de drawables, mipmaps, zonas seguras y dimensiones exactas para Mobile, TV, Wear OS, Android Auto y Play Store, con auditoría Python. | Preparar y validar recursos gráficos multi-cliente y multi-dispositivo por flavor. | `npx skills add Dansware03/dansware-skills --skill android-adaptive-assets` |
| [`play-store-android`](skills/play-store-android/SKILL.md) | Directrices y políticas obligatorias de Google Play (minimización de permisos, cifrado de claves, reducción AAB, target SDK moderno). | Auditar cumplimiento de políticas antes de compilar versiones de producción. | `npx skills add Dansware03/dansware-skills --skill play-store-android` |
| [`android-play-store-release`](skills/android-play-store-release/SKILL.md) | Checklist integral de lanzamiento: firma, build AAB, `targetSdk 36`, foreground services, In-App Update/Review y suplementos TV/Wear OS. | Ejecutar el proceso completo de release y envío a Google Play Console sin rechazos. | `npx skills add Dansware03/dansware-skills --skill android-play-store-release` |

---

### 3. Android Radio & Streaming Media3 (3)

| Skill | Qué hace | Para qué se usaría | Comando de instalación |
| :--- | :--- | :--- | :--- |
| [`android-radio-architecture`](skills/android-radio-architecture/SKILL.md) | Define el scaffold Gradle multi-módulo, Version Catalogs, Hilt y Clean Architecture para apps de radio en Mobile, TV, Wear OS y Auto. | Estructurar módulos Gradle y límites de dependencias antes de escribir código de streaming. | `npx skills add Dansware03/dansware-skills --skill android-radio-architecture` |
| [`android-media3-streaming`](skills/android-media3-streaming/SKILL.md) | Implementa el motor de streaming en `:core:media` con AndroidX Media3 (`MediaSessionService`, ExoPlayer, HLS/Shoutcast, ICY metadata, AudioFocus). | Construir o mantener el servicio de reproducción de audio en vivo y su `MediaController`. | `npx skills add Dansware03/dansware-skills --skill android-media3-streaming` |
| [`android-radio-compose-ui`](skills/android-radio-compose-ui/SKILL.md) | Patrones de UI Compose para streaming (`StateFlow` + `collectAsStateWithLifecycle`, Material 3, Coil 3, navegación tipada, sleep timer, accesibilidad). | Desarrollar pantallas de reproductor y navegación en `:app-mobile`, `:app-tv` y `:app-wear`. | `npx skills add Dansware03/dansware-skills --skill android-radio-compose-ui` |

---

### 4. Python, Desktop PySide6 & PDF (8)

| Skill | Qué hace | Para qué se usaría | Comando de instalación |
| :--- | :--- | :--- | :--- |
| [`pyside6-hexagonal-desktop`](skills/pyside6-hexagonal-desktop/SKILL.md) | Implementa Arquitectura Hexagonal (Ports & Adapters con `Protocol`) en Python 3.12+ y PySide6 (Qt 6.8–6.12) compatible con Nuitka en Windows 10/11. | Diseñar o escalar aplicaciones de escritorio desacopladas con adaptadores SQLite y workers. | `npx skills add Dansware03/dansware-skills --skill pyside6-hexagonal-desktop` |
| [`hexagonal-pyside6-di`](skills/hexagonal-pyside6-di/SKILL.md) | Contenedor manual de inyección de dependencias (`AppContainer`) sin frameworks externos, mediante constructor injection compatible con Nuitka. | Cablear casos de uso, adaptadores SQLite, fakes de test y widgets PySide6 sin acoplamiento. | `npx skills add Dansware03/dansware-skills --skill hexagonal-pyside6-di` |
| [`pyside6-darkmode-win`](skills/pyside6-darkmode-win/SKILL.md) | Implementa Modo Oscuro/Claro nativo en PySide6 para Windows 10/11 usando `colorScheme()`, estilo `windows11` y efecto Mica. | Dar acabado nativo y soporte automático de tema del sistema a apps Qt en Windows. | `npx skills add Dansware03/dansware-skills --skill pyside6-darkmode-win` |
| [`testing-python-desktop`](skills/testing-python-desktop/SKILL.md) | Estrategia de pruebas para desktop Python: unit tests con repositorios fake en memoria, SQLite `:memory:` y widgets con `pytest-qt`. | Escribir suites de pruebas rápidas y confiables para lógica hexagonal e interfaz Qt. | `npx skills add Dansware03/dansware-skills --skill testing-python-desktop` |
| [`async-python-patterns`](skills/async-python-patterns/SKILL.md) | Patrones de concurrencia con `asyncio` y `async/await` para APIs asíncronas y operaciones I/O no bloqueantes. | Construir servicios Python de alto rendimiento o tareas concurrentes seguras. | `npx skills add Dansware03/dansware-skills --skill async-python-patterns` |
| [`python-packaging`](skills/python-packaging/SKILL.md) | Empaquetado moderno con `pyproject.toml` (PEP 621, PEP 639, PEP 735), `uv`, `hatchling`/`setuptools` y publicación en PyPI. | Distribuir librerías Python, herramientas CLI o paquetes internos reproducibles. | `npx skills add Dansware03/dansware-skills --skill python-packaging` |
| [`python-performance-optimization`](skills/python-performance-optimization/SKILL.md) | Perfilado y optimización de código Python con `cProfile`, profilers de memoria y buenas prácticas de rendimiento. | Detectar cuellos de botella, reducir consumo de RAM y acelerar procesos lentos. | `npx skills add Dansware03/dansware-skills --skill python-performance-optimization` |
| [`pdf-generation-python`](skills/pdf-generation-python/SKILL.md) | Motor de plantillas dinámicas con `docxtpl` (Jinja2 + `.docx`) y conversión a PDF vía `docx2pdf` o LibreOffice headless. | Generar constancias, facturas, certificados o reportes PDF desde plantillas Word editables. | `npx skills add Dansware03/dansware-skills --skill pdf-generation-python` |

---

### 5. Bases de Datos, Local-First & Cloud AI (4)

| Skill | Qué hace | Para qué se usaría | Comando de instalación |
| :--- | :--- | :--- | :--- |
| [`postgresql-table-design`](skills/postgresql-table-design/SKILL.md) | Reglas fundamentales de diseño de tablas, tipos de datos, índices, particionamiento y RLS en PostgreSQL (v15–19). | Crear esquemas, migraciones y políticas de seguridad robustas en Postgres/Supabase. | `npx skills add Dansware03/dansware-skills --skill postgresql-table-design` |
| [`sqlite-ops`](skills/sqlite-ops/SKILL.md) | Optimización y diseño para SQLite embebido (3.45–3.55+): modo WAL, `busy_timeout`, tablas `STRICT`, transacciones atómicas y `EXPLAIN QUERY PLAN`. | Garantizar rendimiento, integridad y cero bloqueos en bases locales Python o backend. | `npx skills add Dansware03/dansware-skills --skill sqlite-ops` |
| [`convenciones-local-first`](skills/convenciones-local-first/SKILL.md) | Estándares de nomenclatura y arquitectura Local-First unificados para Python/PySide6, Kotlin/Android y PostgreSQL/Supabase. | Mantener consistencia total entre modelos locales, sincronización y base remota. | `npx skills add Dansware03/dansware-skills --skill convenciones-local-first` |
| [`cloudflare-workers-ai`](skills/cloudflare-workers-ai/SKILL.md) | Construcción y despliegue de inferencia de IA en Cloudflare Workers AI con `wrangler`, `workers-ai-provider`, LLMs y embeddings. | Desplegar endpoints serverless de IA y búsqueda semántica en el edge. | `npx skills add Dansware03/dansware-skills --skill cloudflare-workers-ai` |

---

### 6. MikroTik RouterOS v7 & Redes ISP (7)

| Skill | Qué hace | Para qué se usaría | Comando de instalación |
| :--- | :--- | :--- | :--- |
| [`mikrotik-ros-api`](skills/mikrotik-ros-api/SKILL.md) | Cliente Kotlin/Ktor (OkHttp) para la REST API de RouterOS v7 con HTTP Basic, certificados self-signed, tipado String y modo LAN/remoto. | Implementar la capa de red `core/network/mikrotik/` en apps Android de gestión ISP. | `npx skills add Dansware03/dansware-skills --skill mikrotik-ros-api` |
| [`mikrotik-hotspot-api`](skills/mikrotik-hotspot-api/SKILL.md) | CRUD completo sobre `/ip/hotspot` vía REST API desde Android/Kotlin (usuarios, sesiones activas, perfiles, cookies y caché Room offline-first). | Desarrollar módulos de gestión de clientes Hotspot, tickets de acceso y cortes. | `npx skills add Dansware03/dansware-skills --skill mikrotik-hotspot-api` |
| [`mikrotik-system-api`](skills/mikrotik-system-api/SKILL.md) | Operaciones `/system` e `/interface` vía REST API en Android/Kotlin (CPU, RAM, uptime, routerboard, ARP, logs y reboot controlado). | Crear dashboards de estado del router, diagnóstico y monitoreo de hardware. | `npx skills add Dansware03/dansware-skills --skill mikrotik-system-api` |
| [`mikrotik-ip-networking`](skills/mikrotik-ip-networking/SKILL.md) | Planificación IPv4/IPv6 en RouterOS v7: CIDR, IP Pools por plan/VLAN, DHCP Server, Bridges y dual-stack con SLAAC y DHCPv6-PD. | Diseñar esquemas de direccionamiento, subredes, rutas y redes dual-stack ISP. | `npx skills add Dansware03/dansware-skills --skill mikrotik-ip-networking` |
| [`mikrotik-firewall-sec`](skills/mikrotik-firewall-sec/SKILL.md) | Seguridad perimetral en RouterOS v7: Stateful firewall, Address-Lists de corte/aislamiento, NAT, Mangle, ICMPv6 y hardening. | Blindar routers de borde, aislar clientes morosos y proteger servicios de administración. | `npx skills add Dansware03/dansware-skills --skill mikrotik-firewall-sec` |
| [`mikrotik-traffic-qos`](skills/mikrotik-traffic-qos/SKILL.md) | Control de ancho de banda y QoS: PCQ, Queue Tree HTB, marcado Mangle por prioridad (Gaming VIP, MGMT, planes) y CAKE anti-bufferbloat. | Configurar planes de velocidad equitativos y priorización de tráfico en ISP/Hotspot. | `npx skills add Dansware03/dansware-skills --skill mikrotik-traffic-qos` |
| [`mikrotik-scripting`](skills/mikrotik-scripting/SKILL.md) | Scripting nativo `.rsc` para RouterOS 7.24+/7.25+ (variables, arrays, `:if`/`:foreach`, `:do on-error`, schedulers y `/tool fetch` webhooks). | Automatizar tareas dentro del router, respaldos offline o integraciones con APIs externas. | `npx skills add Dansware03/dansware-skills --skill mikrotik-scripting` |

---

### 7. Normativa Venezuela (2)

| Skill | Qué hace | Para qué se usaría | Comando de instalación |
| :--- | :--- | :--- | :--- |
| [`facturacion-fiscal-ve`](skills/facturacion-fiscal-ve/SKILL.md) | Reglas técnicas y tributarias de facturación legal en Venezuela (SENIAT, Imprenta Digital API, Impresora Fiscal, IVA, IGTF 3% y tasa BCV). | Diseñar o auditar módulos POS, ERP, cobros multimoneda y notas de crédito/débito en Venezuela. | `npx skills add Dansware03/dansware-skills --skill facturacion-fiscal-ve` |
| [`cedula-escolar-venezuela`](skills/cedula-escolar-venezuela/SKILL.md) | Fórmula oficial de 12 dígitos de la Cédula Escolar (MPPE/SAIME), reglas de exclusividad (Inicial a 6to Grado) y transición desde los 9 años. | Validar e implementar registros de identidad estudiantil en sistemas educativos venezolanos. | `npx skills add Dansware03/dansware-skills --skill cedula-escolar-venezuela` |

---

### 8. Diseño UI/UX, Sistemas de Diseño & Formularios (6)

| Skill | Qué hace | Para qué se usaría | Comando de instalación |
| :--- | :--- | :--- | :--- |
| [`anti-ai-slop-ui`](skills/anti-ai-slop-ui/SKILL.md) | Detecta y corrige patrones genéricos de interfaces generadas por IA en Compose, Web y documentos impresos (PDF, tickets, planillas). | Auditar y elevar la calidad visual de pantallas móviles, apps web y comprobantes. | `npx skills add Dansware03/dansware-skills --skill anti-ai-slop-ui` |
| [`diseno-ui-anti-ia`](skills/diseno-ui-anti-ia/SKILL.md) | Guía y auditoría de diseño UI/UX artesanal para aplicaciones web modernas con acabado editorial, intencional y humano. | Diseñar o refactorizar landing pages, paneles y componentes web evitando el aspecto "AI slop". | `npx skills add Dansware03/dansware-skills --skill diseno-ui-anti-ia` |
| [`design-system-patterns`](skills/design-system-patterns/SKILL.md) | Arquitectura de sistemas de diseño escalables mediante design tokens, theming consistente y librerías de componentes. | Estandarizar la identidad visual y reutilización de UI en productos multiplataforma. | `npx skills add Dansware03/dansware-skills --skill design-system-patterns` |
| [`field-preformatting`](skills/field-preformatting/SKILL.md) | Patrones universales de preformateo y normalización automática (capitalización de nombres, documentos, teléfonos, emails, limpieza de espacios). | Mejorar la captura de datos y normalizar entradas antes de validar o guardar en BD. | `npx skills add Dansware03/dansware-skills --skill field-preformatting` |
| [`field-validation-patterns`](skills/field-validation-patterns/SKILL.md) | Reglas universales de validación por tipo de campo (texto, numérico, fecha, email, teléfono, documento, URL, contraseña, selectores). | Construir o auditar formularios robustos en cualquier lenguaje o framework. | `npx skills add Dansware03/dansware-skills --skill field-validation-patterns` |
| [`field-security-hardening`](skills/field-security-hardening/SKILL.md) | Blindaje de formularios contra XSS, SQLi, ReDoS, inyección de cabeceras y desbordamientos, con encoding contextual y validación zero-trust. | Auditar y asegurar campos de entrada críticos en aplicaciones web, móviles o desktop. | `npx skills add Dansware03/dansware-skills --skill field-security-hardening` |

---

### 9. Arquitectura, GitFlow, CI/CD, Documentación & Agentes (9)

| Skill | Qué hace | Para qué se usaría | Comando de instalación |
| :--- | :--- | :--- | :--- |
| [`architecture-patterns`](skills/architecture-patterns/SKILL.md) | Domina Clean Architecture, Arquitectura Hexagonal y Domain-Driven Design (DDD) para sistemas backend mantenibles y testeables. | Estructurar servicios backend complejos con clara separación de dominio e infraestructura. | `npx skills add Dansware03/dansware-skills --skill architecture-patterns` |
| [`gitflow-github-mcp`](skills/gitflow-github-mcp/SKILL.md) | Flujo GitFlow estricto automatizado con GitHub MCP (issues, ramas `feature`/`bugfix`/`hotfix`/`release`, commits semánticos y PRs). | Gestionar el ciclo de vida completo de repositorios en GitHub directamente desde el agente. | `npx skills add Dansware03/dansware-skills --skill gitflow-github-mcp` |
| [`gitflow-sprint-workflow`](skills/gitflow-sprint-workflow/SKILL.md) | Guía normativa para ramas por sprint, commits atómicos por tarea e integración ordenada hacia `develop` y `main`. | Mantener disciplina de ramas y entregas limpias en equipos o proyectos por sprints. | `npx skills add Dansware03/dansware-skills --skill gitflow-sprint-workflow` |
| [`commit-work`](skills/commit-work/SKILL.md) | Crea commits limpios, atómicos y lógicamente acotados con mensajes claros que explican qué cambió y por qué. | Preparar historiales Git fáciles de revisar y seguros para desplegar. | `npx skills add Dansware03/dansware-skills --skill commit-work` |
| [`github-ci-cd-free`](skills/github-ci-cd-free/SKILL.md) | Gestiona `.github/dependabot.yml` y `.github/workflows/*.yml` optimizados para la capa gratuita de GitHub (2,000 min/mes) en repos multi-módulo. | Configurar CI/CD y Dependabot sin agotar minutos en repositorios privados. | `npx skills add Dansware03/dansware-skills --skill github-ci-cd-free` |
| [`documentacion-codigo`](skills/documentacion-codigo/SKILL.md) | Estándares TSDoc para TypeScript/React (funciones, Server Actions, componentes) y generación automática de docs con TypeDoc bajo YAGNI. | Documentar proyectos Next.js/TypeScript de forma consistente y navegable. | `npx skills add Dansware03/dansware-skills --skill documentacion-codigo` |
| [`docstrings-sphinx`](skills/docstrings-sphinx/SKILL.md) | Genera y audita docstrings en formato Sphinx (reST) compatibles con `autodoc`, `napoleon` y `sphinx-autodoc-typehints`. | Mantener documentación técnica automática y uniforme en proyectos Python. | `npx skills add Dansware03/dansware-skills --skill docstrings-sphinx` |
| [`extractor-de-contexto`](skills/extractor-de-contexto/SKILL.md) | Protocolo para que la IA recopile contexto, reglas de negocio y archivos antes de actuar cuando la solicitud es ambigua. | Evitar alucinaciones y suposiciones en tareas complejas de desarrollo o redacción. | `npx skills add Dansware03/dansware-skills --skill extractor-de-contexto` |
| [`crear-habilidades`](skills/crear-habilidades/SKILL.md) | Guía para crear nuevas skills en español siguiendo la especificación oficial de Agent Skills (`SKILL.md`, `scripts/`, `references/`, `assets/`). | Empaquetar nuevo conocimiento especializado del equipo en una skill reutilizable. | `npx skills add Dansware03/dansware-skills --skill crear-habilidades` |

---

### 10. Marketing, Copywriting & Analítica (4)

| Skill | Qué hace | Para qué se usaría | Comando de instalación |
| :--- | :--- | :--- | :--- |
| [`copywriting`](skills/copywriting/SKILL.md) | Redacta textos claros y persuasivos de marketing y conversión orientados a la acción. | Crear landing pages, secciones de producto, CTAs y mensajes comerciales efectivos. | `npx skills add Dansware03/dansware-skills --skill copywriting` |
| [`copy-editing`](skills/copy-editing/SKILL.md) | Mejora sistemáticamente textos comerciales existentes mediante pasadas de edición enfocadas sin perder el mensaje central. | Pulir claridad, tono y conversión de copy ya redactado. | `npx skills add Dansware03/dansware-skills --skill copy-editing` |
| [`marketing-ideas`](skills/marketing-ideas/SKILL.md) | Propone estrategias e ideas probadas de crecimiento SaaS adaptadas al producto, audiencia, etapa y recursos disponibles. | Planificar lanzamientos, adquisición de usuarios y experimentos de crecimiento. | `npx skills add Dansware03/dansware-skills --skill marketing-ideas` |
| [`analytics-tracking`](skills/analytics-tracking/SKILL.md) | Diseña la implementación de eventos y medición analítica orientada a decisiones de producto y marketing. | Instrumentar embudos, conversiones y métricas clave sin ruido en los datos. | `npx skills add Dansware03/dansware-skills --skill analytics-tracking` |

---

## Documentación adicional

- **[Guía de Packs de Skills (`docs/PACKS.md`)](docs/PACKS.md)**: Desglose detallado de cada pack, objetivo, stack cubierto, skills incluidas y escenarios de uso.
- **[Guía de Uso e Instalación (`docs/GUIA_USO.md`)](docs/GUIA_USO.md)**: Paso a paso para instalar, actualizar, usar en Google Antigravity (local vs. global) y entender la estructura interna de una skill.

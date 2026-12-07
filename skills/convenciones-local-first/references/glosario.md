# Glosario Técnico — Arquitectura Local-First

Definición de todos los términos técnicos y de dominio utilizados en el sistema.

---

## Infraestructura y sincronización

| Término               | Definición                                                                                                                                       |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| **BaaS**              | _Backend as a Service_. Plataforma como Supabase que provee base de datos, autenticación y APIs sin escribir servidor tradicional.               |
| **PowerSync**         | Motor de sincronización que mantiene un "espejo" de Supabase en el SQLite del dispositivo móvil, de forma bidireccional y nativa.                |
| **RLS**               | _Row Level Security_. Filtros de seguridad en PostgreSQL que limitan qué filas puede leer o escribir cada usuario según su rol en Supabase Auth. |
| **Local-First**       | Filosofía de diseño donde la app guarda primero en local (SQLite), permitiendo trabajo 100% offline. La nube se sincroniza cuando hay conexión.  |
| **Offline-First**     | Sinónimo de Local-First en este contexto.                                                                                                        |
| **Event-Driven Sync** | Patrón del escritorio: los triggers de SQLite capturan cambios y los encolan en `sync_queue`. Un QThread los procesa y envía a Supabase.         |
| **Last Write Wins**   | Estrategia de resolución de conflictos: el registro con el `updated_at` más reciente gana durante la sincronización.                             |

---

## Tipos de datos

| Término         | Definición                                                                                                            | Uso en el Sistema                                                       |
| --------------- | --------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| **UUID v4**     | Identificador alfanumérico de 36 caracteres generado matemáticamente. Garantiza unicidad global sin servidor central. | Clave primaria (`id`) de todas las tablas.                              |
| **Timestamptz** | Marca de tiempo con zona horaria (`TIMESTAMP WITH TIME ZONE`).                                                        | Campos `created_at` y `updated_at`. Permite comparar versiones en sync. |
| **JSONB**       | Formato binario de JSON en PostgreSQL. Permite estructuras flexibles.                                                 | Cola de eventos (`sync_queue.payload`) y datos de salud del estudiante. |

---

## Conceptos de programación

| Término        | Definición                                                                                    | Tecnología                                                 |
| -------------- | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| **Coroutines** | Técnica para ejecutar código asíncrono sin bloquear el hilo principal.                        | Kotlin (`viewModelScope.launch`, Flow)                     |
| **QThread**    | Clase de Qt para ejecutar código en un hilo secundario sin congelar la UI.                    | Python/PySide6 (`SyncWorker extends QThread`)              |
| **Trigger**    | Script automático en SQLite que se ejecuta al ocurrir un `INSERT`, `UPDATE` o `DELETE`.       | Captura cambios del usuario y los mete en `sync_queue`.    |
| **Singleton**  | Patrón de diseño que garantiza una única instancia de un objeto en toda la aplicación.        | `DatabaseManager` en Python, `PowerSyncManager` en Kotlin. |
| **Flow**       | Flujo de datos reactivo en Kotlin. Emite valores nuevos cuando la fuente cambia.              | `StudentDao.observeAll(): Flow<List<Student>>`             |
| **StateFlow**  | Variante de Flow que siempre tiene un valor actual. Ideal para estado de UI.                  | `_uiState: MutableStateFlow` en ViewModels.                |
| **MVVM**       | _Model-View-ViewModel_. Patrón arquitectónico que separa la lógica de negocio de la UI.       | Arquitectura estándar del módulo Android.                  |
| **Repository** | Capa que abstrae el origen de los datos. La UI no sabe si los datos vienen de Room, red, etc. | `StudentRepository`, `AcademicRecordRepository`.           |
| **DAO**        | _Data Access Object_. Interfaz con los métodos para leer/escribir en Room.                    | `StudentDao`, `AcademicRecordDao`.                         |

---

## Términos del dominio escolar

| Término                          | Definición en el sistema                                                                     |
| -------------------------------- | -------------------------------------------------------------------------------------------- |
| **Planilla**                     | Expediente digital del estudiante con datos socioeconómicos, antropométricos y de salud.     |
| **Literal**                      | Calificación en texto según escala venezolana: "Aprobado", "Reprobado", "Aplazado".          |
| **Constancia de Estudio**        | Documento PDF oficial que certifica que el estudiante está inscrito en la institución.       |
| **Constancia de Aprobación**     | Documento PDF oficial que certifica que el estudiante aprobó un año escolar.                 |
| **Constancia de Buena Conducta** | Documento PDF oficial que certifica el comportamiento del estudiante.                        |
| **Membrete**                     | Encabezado oficial de la institución (nombre, logo, datos) presente en todos los documentos. |
| **Año Escolar**                  | Período académico. Formato en el sistema: `"2024-2025"`.                                     |
| **Inscripción Distribuida**      | Proceso de registro de estudiantes que puede ocurrir desde múltiples aulas sin internet.     |

---

## Roles del sistema

| Rol         | Descripción            | Permisos                                                        |
| ----------- | ---------------------- | --------------------------------------------------------------- |
| `admin`     | Director o subdirector | CRUD completo en todas las tablas                               |
| `secretary` | Personal de secretaría | INSERT/UPDATE en estudiantes y constancias                      |
| `teacher`   | Docente                | SELECT en sus estudiantes, INSERT/UPDATE de notas de su sección |

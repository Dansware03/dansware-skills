---
name: convenciones-local-first
description: Convenciones de código, arquitectura Local-First y estilo de nomenclatura para proyectos multi-plataforma (Python/PySide6 escritorio, Kotlin/Android móvil y PostgreSQL/Supabase). Úsala al escribir código, diseñar tablas SQL o nombrar variables, clases, funciones, carpetas y archivos.
---

# Convenciones y Arquitectura Local-First

Estándar de nomenclatura, estilo de código y patrones arquitectónicos para sistemas con arquitectura **Local-First** en tres capas: base de datos (PostgreSQL/Supabase), escritorio (Python/PySide6) y móvil (Kotlin/Android).

Activar cuando se escriba código nuevo, se revise código existente, se agreguen tablas a la base de datos o haya dudas sobre cómo nombrar o estructurar elementos del sistema.

---

## Regla de Oro: Idioma en el Código

Las convenciones de idioma priorizan la consistencia por capa:

| Elemento | Idioma | Ejemplo |
|---|---|---|
| **Carpetas / directorios** | **Inglés** | `domain/`, `adapters/`, `infrastructure/` |
| **Archivos (Python)** | **Español** | `gestor_registros.py`, `formulario_entidad.py` |
| **Clases (Python)** | **Español** | `GestorRegistro`, `FormularioEntidad` |
| **Funciones y métodos (Python)** | **Español** | `obtener_registro()`, `guardar_evaluacion()` |
| **Variables (Python)** | **Español** | `lista_registros`, `año_actual`, `esta_activo` |
| **Constantes** | **Español (Py) / Inglés (Kt)** | `RUTA_BD`, `MAX_REINTENTOS`, `SUPABASE_URL` |
| **Docstrings / comentarios** | **Español** | `"""Calcula el resultado del registro."""` |
| **Tablas y columnas SQL** | **Español** (`snake_case`) | `inscripcion`, `estudiante`, `primer_nombre` |

> 🎯 **Nota SQL:** Si el dominio de negocio ya define tablas y columnas en español, mantén esa convención de forma uniforme en todo el esquema.

> ⚠️ **NUNCA mezclar idiomas en el mismo identificador.**
> `guardar_student()` está **mal**. `guardar_estudiante()` está **bien**.
> `StudentFormWidget` en Python está **mal** (en Kotlin sí se usa inglés — ver sección Móvil).

---

## Árbol de Decisión por Capa

**¿Estás escribiendo SQL o diseñando tablas en Supabase?**
→ Ver sección **Base de Datos** más abajo
→ Consultar [referencias/base-de-datos.md](references/base-de-datos.md)

**¿Estás escribiendo código Python para el escritorio (PySide6)?**
→ Ver sección **Desktop (Python)** más abajo
→ Consultar [referencias/desktop-python.md](references/desktop-python.md)

**¿Estás escribiendo código Kotlin para la app Android?**
→ Ver sección **Móvil (Kotlin)** más abajo
→ Consultar [referencias/movil-kotlin.md](references/movil-kotlin.md)

**¿Necesitas revisar configuración de PowerSync o entorno de desarrollo local?**
→ Consultar [referencias/powersync-local.md](references/powersync-local.md)

**¿Tienes dudas sobre un término técnico del sistema?**
→ Consultar [referencias/glosario.md](references/glosario.md)

---

## Base de Datos (PostgreSQL — Supabase)

Las tablas y columnas de ejemplo están en **español** siguiendo el dominio de negocio. Las convenciones de SQL siguen los estándares de PostgreSQL.

### Formato de Nombres SQL

| Elemento | Convención | Ejemplo |
|---|---|---|
| Tablas | `snake_case`, **singular**, **español** | `inscripcion`, `periodo_seccion`, `boletin_lapso` |
| Columnas | `snake_case`, **español del dominio** | `primer_nombre`, `fecha_nacimiento`, `esta_activo` |
| Clave primaria | Siempre `UUID` v4 | `id UUID PRIMARY KEY DEFAULT gen_random_uuid()` |
| Auditoría | Siempre `created_at`, `updated_at` | `created_at TIMESTAMPTZ DEFAULT NOW()` |
| Índices | `idx_tabla_columna` | `idx_inscripcion_estudiante` |
| Políticas RLS | `Accion_Descripcion_Tabla` | `"Lectura_Global_Institucion"` |
| Funciones | `snake_case`, español | `obtener_cargo_usuario()` |

### Campos de Auditoría Obligatorios en TODA Tabla

```sql
-- Toda tabla debe tener estos dos campos
created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
```

### Patrón de Tabla Completa

```sql
-- Tabla de ejemplo siguiendo las convenciones del sistema
CREATE TABLE "programa_alimentacion" (
  "id"              UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  "inscripcion_id"  uuid REFERENCES "inscripcion" ("id") ON DELETE CASCADE,
  "recibe_desayuno" boolean DEFAULT false,
  "recibe_almuerzo" boolean DEFAULT false,
  "observaciones"   text,
  "created_at"      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updated_at"      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Índice obligatorio para cada FK
CREATE INDEX idx_prog_alimentacion_inscripcion ON "programa_alimentacion"(inscripcion_id);

-- RLS habilitado siempre
ALTER TABLE "programa_alimentacion" ENABLE ROW LEVEL SECURITY;
```

### Seguridad: RLS por Roles

Los roles del sistema pueden agruparse por nivel de acceso (ej. `ADMINISTRADOR` vs `GENERAL` / operativo):

```sql
-- Política para administradores (Director, Secretario, Personal)
CREATE POLICY "Admin_Full_Access_programa_alimentacion"
ON public.programa_alimentacion FOR ALL
USING (public.get_user_rol() = 'ADMINISTRADOR');

-- Política para docentes (solo sus inscripciones)
CREATE POLICY "Docente_CRUD_ProgramaAlimentacion"
ON public.programa_alimentacion FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM "inscripcion" i
    JOIN "periodo_seccion" ps ON i.periodo_seccion_id = ps.id
    WHERE i.id = programa_alimentacion.inscripcion_id
    AND ps.docente_id = (SELECT id FROM "personal" WHERE auth_user_id = auth.uid())
  )
);
```

---

## Desktop — Python 3.11+ / PySide6

### ⚠️ Diferencia vs Estándar Python

En esta convención, los identificadores Python se escriben en **español** (a diferencia del estándar PEP 8 que asume inglés). El resto de las convenciones sigue PEP 8.

### Convenciones de Nomenclatura Python

| Elemento | Convención | Correcto ✅ | Incorrecto ❌ |
|---|---|---|---|
| **Carpetas** | `snake_case`, **inglés** | `domain/`, `adapters/`, `infrastructure/` | `dominio/`, `adaptadores/` |
| **Archivos** | `snake_case`, **español** | `gestor_inscripcion.py`, `formulario_boletin.py` | `enrollment_form.py`, `boletinForm.py` |
| **Clases** | `PascalCase`, **español** | `GestorInscripcion`, `FormularioEstudiante` | `EnrollmentManager`, `studentForm` |
| **Funciones/Métodos** | `snake_case`, **español** | `obtener_estudiante()`, `guardar_calificacion()` | `getStudent()`, `saveGrade()` |
| **Variables** | `snake_case`, **español** | `lista_estudiantes`, `año_actual`, `esta_activo` | `studentList`, `currentYear` |
| **Métodos privados** | `_snake_case`, **español** | `_configurar_ui()`, `_cargar_datos()` | `_setupUI()`, `_loadData()` |
| **Constantes** | `UPPER_SNAKE_CASE`, **español** | `RUTA_BD`, `MAX_REINTENTOS`, `INTERVALO_SYNC` | `DB_PATH`, `MAX_RETRY` |
| **Señales Qt** | `snake_case`, **español** | `estudiante_guardado = Signal(str)` | `studentSaved = Signal(str)` |

### Patrón de Clase Widget (PySide6)

```python
# adapters/ui/formulario_estudiante.py
"""Widget de formulario para registrar o editar el expediente de un estudiante."""

from __future__ import annotations
from uuid import UUID

from PySide6.QtWidgets import QWidget
from PySide6.QtCore import Signal

from application.use_cases.inscripcion.inscribir_estudiante import InscribirEstudianteUseCase


class FormularioEstudiante(QWidget):
    """
    Formulario de registro y edición del expediente del estudiante.
    Emite la señal estudiante_guardado cuando el guardado es exitoso.
    """

    # Señales Qt — documentar qué dato emiten
    estudiante_guardado = Signal(str)   # Emite el UUID del estudiante guardado
    formulario_cancelado = Signal()     # Emite cuando el usuario cancela

    def __init__(
        self,
        inscribir_uc: InscribirEstudianteUseCase,
        id_estudiante: UUID | None = None,
        parent: QWidget | None = None,
    ) -> None:
        """
        Args:
            inscribir_uc: Caso de uso para inscribir o actualizar al estudiante.
            id_estudiante: UUID del estudiante a editar. None para crear nuevo.
            parent: Widget padre de Qt.
        """
        super().__init__(parent)
        self._caso_uso = inscribir_uc
        self._id_estudiante = id_estudiante
        self._modo_edicion: bool = id_estudiante is not None
        self._configurar_ui()

        if self._modo_edicion:
            self._cargar_datos_estudiante()

    def _configurar_ui(self) -> None:
        """Construye y organiza los widgets visuales del formulario."""
        ...

    def _cargar_datos_estudiante(self) -> None:
        """Recupera los datos del estudiante desde SQLite local para edición."""
        ...

    def guardar_datos(self) -> bool:
        """
        Valida y guarda los datos del formulario mediante el caso de uso.

        Returns:
            True si se guardó correctamente, False si hay errores de validación.
        """
        ...

    def _validar_campos(self) -> list[str]:
        """
        Valida todos los campos requeridos del formulario.

        Returns:
            Lista de mensajes de error. Vacía si todo es válido.
        """
        ...
```

### Patrón de Hilo de Red (QThread) — Obligatorio

```python
# adapters/sync/trabajador_sync.py
"""Hilo de sincronización con Supabase — nunca bloquear el hilo principal de Qt."""

from __future__ import annotations
from PySide6.QtCore import QThread, Signal


class TrabajadorSync(QThread):
    """
    Hilo secundario que procesa la cola de sincronización y la envía a Supabase.
    NUNCA ejecutar operaciones de red desde el hilo principal de la UI de PySide6.
    """

    # Señales para comunicarse con el hilo principal de Qt
    sync_completado = Signal(int)   # Número de registros sincronizados
    sync_fallido    = Signal(str)   # Mensaje del error ocurrido
    sync_progreso   = Signal(int)   # Progreso de 0 a 100

    def __init__(self, ruta_bd: str, cliente_supabase: object) -> None:
        """
        Args:
            ruta_bd: Ruta al archivo SQLite local.
            cliente_supabase: Cliente supabase-py ya autenticado.
        """
        super().__init__()
        self._ruta_bd = ruta_bd
        self._supabase = cliente_supabase
        self._ejecutando: bool = True

    def run(self) -> None:
        """
        Bucle principal del hilo. Procesa la cola de sync cada 5 segundos.
        Se detiene cuando detener() es llamado desde el hilo principal.
        """
        while self._ejecutando:
            try:
                eventos_pendientes = self._obtener_eventos_pendientes()
                for evento in eventos_pendientes:
                    self._procesar_evento(evento)
                self.sync_completado.emit(len(eventos_pendientes))
                self.msleep(5_000)   # 5 segundos entre ciclos
            except Exception as error:
                self.sync_fallido.emit(str(error))

    def detener(self) -> None:
        """Detiene el hilo de sincronización de forma segura."""
        self._ejecutando = False

    def _obtener_eventos_pendientes(self) -> list[dict]:
        """Recupera los eventos pendientes de la tabla sync_queue local."""
        ...

    def _procesar_evento(self, evento: dict) -> bool:
        """
        Procesa un único evento de sincronización contra Supabase.

        Args:
            evento: Diccionario con los datos del evento de sync_queue.

        Returns:
            True si el evento fue procesado correctamente.
        """
        ...
```

### Estructura de Carpetas del Módulo Desktop

```
desktop/                              ← Nombre de carpeta en INGLÉS
├── domain/                           ← Inglés (capa de dominio)
│   ├── entities/
│   │   ├── estudiante.py             ← Archivo en ESPAÑOL
│   │   ├── inscripcion.py
│   │   └── boletin.py
│   └── ports/
│       ├── repositorio_estudiante.py
│       └── generador_documentos.py
├── application/                      ← Inglés (capa de aplicación)
│   └── use_cases/
│       ├── inscripcion/
│       │   ├── inscribir_estudiante.py
│       │   └── obtener_inscritos.py
│       ├── calificaciones/
│       │   └── guardar_calificacion.py
│       └── documentos/
│           └── generar_constancia.py
├── adapters/                         ← Inglés (capa de adaptadores)
│   ├── persistence/
│   │   ├── repo_sqlite_estudiante.py
│   │   └── repo_sqlite_inscripcion.py
│   ├── ui/
│   │   ├── ventana_principal.py
│   │   └── formulario_estudiante.py
│   ├── documents/
│   │   └── adaptador_plantilla_word.py
│   └── sync/
│       └── trabajador_sync.py
├── infrastructure/                   ← Inglés (punto de entrada e infra)
│   ├── main.py
│   ├── contenedor_app.py
│   ├── configuracion.py
│   └── schema.sql
└── tests/                            ← Inglés (pruebas)
    ├── domain/
    └── application/
        └── test_inscribir_estudiante.py
```

---

## Móvil — Kotlin / Android

### Convenciones Kotlin (Android Kotlin Style Guide — Estándar del Equipo)

En Kotlin/Android, los identificadores siguen las convenciones estándar de Google/JetBrains
**en inglés**, porque las herramientas del ecosistema Android (Hilt, Room, Compose) esperan
ese formato. **Los comentarios y KDoc van en español.**

| Elemento | Convención | Correcto ✅ | Incorrecto ❌ |
|---|---|---|---|
| **Carpetas/paquetes** | `lowercase`, **inglés** | `com.ejemplo.app.data`, `com.ejemplo.app.ui.enrollment` | `com.ejemplo.app.Datos` |
| **Archivos** | `PascalCase`, **inglés** | `StudentRepository.kt`, `EnrollmentScreen.kt` | `repositorio_estudiante.kt` |
| **Clases** | `PascalCase`, **inglés** | `StudentRepository`, `EnrollmentViewModel` | `RepositorioEstudiante` |
| **Interfaces** | `PascalCase`, **inglés** | `StudentDataSource` (sin prefijo `I`) | `IStudentRepo`, `EstudianteRepo` |
| **Funciones** | `camelCase`, **inglés** | `getStudentById()`, `syncWithCloud()` | `obtenerEstudiante()` |
| **Variables** | `camelCase`, **inglés** | `studentList`, `isSyncing`, `currentYear` | `lista_estudiantes` |
| **Constantes** | `UPPER_SNAKE_CASE`, **inglés** | `SUPABASE_URL`, `DB_FILENAME` | `URL_SUPABASE` |
| **Parámetros lambda** | `camelCase`, **inglés** | `onStudentSaved`, `onError` | `alGuardar` |
| **KDoc / comentarios** | Cualquier idioma | `/** Carga estudiantes desde Room. */` | — |

> 🎯 **Regla:** En Kotlin, los **identificadores van en inglés** y los **comentarios/KDoc
> van en español**. Esto es diferente a Python donde todo va en español.

### Patrón de Repository Kotlin

```kotlin
// data/repository/StudentRepositoryImpl.kt

/**
 * Implementación del repositorio de estudiantes.
 * Fuente única de verdad: lee de la BD local PowerSync, propaga cambios a Supabase.
 */
class StudentRepositoryImpl @Inject constructor(
    private val studentDao: StudentDao,
    private val powerSyncDb: PowerSyncDatabase,
) : StudentRepository {

    companion object {
        private const val TAG = "StudentRepository"   // Para Logcat
    }

    /**
     * Retorna un flujo reactivo con todos los estudiantes activos.
     * Se actualiza automáticamente cuando PowerSync sincroniza con Supabase.
     */
    override fun getAllStudents(): Flow<List<Student>> {
        return studentDao.observeAll()
    }

    /**
     * Guarda un nuevo estudiante usando la estrategia offline-first.
     * PowerSync propagará el cambio a Supabase cuando haya conexión.
     *
     * @param student Datos del estudiante a guardar.
     * @throws Exception Si falla la escritura local en Room.
     */
    override suspend fun saveStudent(student: Student) {
        try {
            // Escritura local inmediata — la sincronización es asincrónica
            studentDao.insert(student)
        } catch (e: Exception) {
            Log.e(TAG, "Error al guardar estudiante localmente: ${e.message}", e)
            throw e
        }
    }
}
```

### Patrón de ViewModel Kotlin

```kotlin
// ui/enrollment/EnrollmentViewModel.kt

/**
 * ViewModel para la pantalla de inscripción de estudiantes.
 * Gestiona el estado de la UI y coordina con el repositorio.
 */
@HiltViewModel
class EnrollmentViewModel @Inject constructor(
    private val studentRepository: StudentRepository,
    private val enrollmentRepository: EnrollmentRepository,
) : ViewModel() {

    private val _uiState = MutableStateFlow<EnrollmentUiState>(EnrollmentUiState.Loading)
    val uiState: StateFlow<EnrollmentUiState> = _uiState.asStateFlow()

    init {
        cargarEstudiantes()
    }

    /**
     * Carga la lista de estudiantes disponibles para inscribir.
     * Reacciona automáticamente a cambios propagados por PowerSync.
     */
    private fun cargarEstudiantes() {
        viewModelScope.launch {
            studentRepository.getAllStudents()
                .catch { error ->
                    _uiState.value = EnrollmentUiState.Error(
                        message = error.message ?: "Error al cargar estudiantes"
                    )
                }
                .collect { students ->
                    _uiState.value = if (students.isEmpty()) {
                        EnrollmentUiState.Empty
                    } else {
                        EnrollmentUiState.Success(students = students)
                    }
                }
        }
    }

    /**
     * Procesa la solicitud de inscripción de un estudiante en una sección.
     *
     * @param studentId UUID del estudiante a inscribir.
     * @param sectionId UUID de la sección destino.
     */
    fun enrollStudent(studentId: String, sectionId: String) {
        viewModelScope.launch {
            try {
                enrollmentRepository.enroll(studentId, sectionId)
            } catch (e: Exception) {
                _uiState.value = EnrollmentUiState.Error(e.message ?: "Error en la inscripción")
            }
        }
    }
}
```

### Estructura de Carpetas del Módulo Android

```
mobile/                               ← Nombre en INGLÉS
└── app/src/main/
    ├── AndroidManifest.xml
    └── java/com/ejemplo/app/
        ├── MainActivity.kt           ← Archivos en INGLÉS (Kotlin standard)
        ├── di/                       ← Módulos Hilt
        │   ├── DatabaseModule.kt
        │   └── RepositoryModule.kt
        ├── data/
        │   ├── local/                ← Room DAOs y Entities
        │   │   ├── StudentDao.kt
        │   │   └── StudentEntity.kt
        │   ├── repository/
        │   │   ├── StudentRepositoryImpl.kt
        │   │   └── EnrollmentRepositoryImpl.kt
        │   └── sync/
        │       ├── PowerSyncManager.kt
        │       ├── SupabaseManager.kt
        │       └── SupabaseConnector.kt
        ├── domain/
        │   ├── model/
        │   │   ├── Student.kt
        │   │   └── Enrollment.kt
        │   └── repository/           ← Interfaces
        │       ├── StudentRepository.kt
        │       └── EnrollmentRepository.kt
        └── ui/
            ├── enrollment/           ← Módulo de inscripción
            │   ├── EnrollmentScreen.kt
            │   ├── EnrollmentViewModel.kt
            │   └── StudentListScreen.kt
            ├── grades/               ← Módulo de calificaciones
            │   ├── GradesScreen.kt
            │   └── GradesViewModel.kt
            └── theme/
                ├── Theme.kt
                ├── Color.kt
                └── Typography.kt
```

---

## Resumen Rápido — Cheatsheet

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                   Arquitectura Local-First — Cheatsheet                     │
├──────────────┬────────────────┬─────────────────────────────────────────────┤
│ Capa         │ Elemento       │ Ejemplo                                     │
├──────────────┼────────────────┼─────────────────────────────────────────────┤
│ CARPETAS     │ Python         │ domain/ adapters/ infrastructure/ (INGLÉS)  │
│ CARPETAS     │ Android        │ data/ domain/ ui/ di/ (INGLÉS)              │
├──────────────┼────────────────┼─────────────────────────────────────────────┤
│ Python       │ Archivo        │ gestor_inscripcion.py (ESPAÑOL)             │
│ Python       │ Clase          │ GestorInscripcion (ESPAÑOL PascalCase)      │
│ Python       │ Función        │ obtener_estudiante() (ESPAÑOL snake_case)   │
│ Python       │ Variable       │ lista_inscritos (ESPAÑOL snake_case)        │
│ Python       │ Constante      │ RUTA_BD (ESPAÑOL UPPER_SNAKE_CASE)          │
│ Python       │ Señal Qt       │ estudiante_guardado = Signal(str)           │
│ Python       │ Hilo de red    │ TrabajadorSync(QThread) — obligatorio       │
├──────────────┼────────────────┼─────────────────────────────────────────────┤
│ Kotlin       │ Archivo        │ StudentRepository.kt (INGLÉS PascalCase)    │
│ Kotlin       │ Clase          │ EnrollmentViewModel (INGLÉS PascalCase)     │
│ Kotlin       │ Función        │ getStudentById() (INGLÉS camelCase)         │
│ Kotlin       │ Variable       │ studentList (INGLÉS camelCase)              │
│ Kotlin       │ Schema sync    │ Actualizar PowerSyncManager.kt              │
├──────────────┼────────────────┼─────────────────────────────────────────────┤
│ SQL          │ Tabla          │ inscripcion, periodo_seccion (ESPAÑOL)      │
│ SQL          │ Columna        │ primer_nombre, fecha_nacimiento (ESPAÑOL)   │
│ SQL          │ PK             │ id UUID (siempre)                           │
│ SQL          │ Auditoría      │ created_at, updated_at (obligatorio)        │
├──────────────┼────────────────┼─────────────────────────────────────────────┤
│ Comentarios  │ Python + SQL   │ Siempre en ESPAÑOL                          │
│ KDoc         │ Kotlin         │ Siempre en ESPAÑOL                          │
└──────────────┴────────────────┴─────────────────────────────────────────────┘
```

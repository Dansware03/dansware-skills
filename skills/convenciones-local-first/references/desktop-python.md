# Referencia: Desktop — Python 3.11 / PySide6

Guía completa de convenciones y patrones para el cliente de escritorio en Python / PySide6.

---

## Convenciones de nomenclatura PEP 8

| Elemento         | Convención              | Correcto ✅                            | Incorrecto ❌                           |
| ---------------- | ----------------------- | -------------------------------------- | --------------------------------------- |
| Clases           | `PascalCase`            | `MainWindow`, `StudentFormWidget`      | `main_window`, `studentForm`            |
| Funciones        | `snake_case`            | `get_student_data()`, `save_record()`  | `GetStudentData()`, `guardarRegistro()` |
| Variables        | `snake_case`            | `student_list`, `current_year`         | `studentList`, `añoActual`              |
| Constantes       | `UPPER_SNAKE_CASE`      | `MAX_RETRY`, `DB_PATH`                 | `maxRetry`, `dbpath`                    |
| Métodos privados | `_snake_case`           | `_setup_ui()`, `_load_data()`          | `__setupUi()`, `setupUI()`              |
| Archivos         | `snake_case`            | `sync_manager.py`, `student_widget.py` | `SyncManager.py`, `estudianteWidget.py` |
| Módulos/paquetes | `snake_case` minúsculas | `ui/`, `database/`, `sync/`            | `UI/`, `Database/`                      |

---

## Estructura de clases

### Ventana principal

```python
class MainWindow(QMainWindow):
    """
    Ventana principal de la aplicación de escritorio.
    Carga el módulo activo en el panel central según el rol del usuario.
    """

    def __init__(self, user_role: str):
        """
        Args:
            user_role: Rol del usuario autenticado ('admin', 'secretary', 'teacher').
        """
        super().__init__()
        self.user_role = user_role
        self._setup_ui()
        self._load_initial_module()

    # ── Métodos de configuración (privados) ──────────────────────

    def _setup_ui(self):
        """Inicializa los widgets, barra lateral y layout principal."""
        ...

    def _load_initial_module(self):
        """Carga el módulo por defecto según el rol del usuario."""
        ...

    # ── Métodos públicos (slots Qt) ───────────────────────────────

    def show_student_module(self):
        """Muestra el módulo de gestión de estudiantes en el panel central."""
        ...

    def show_reports_module(self):
        """Muestra el módulo de generación de reportes PDF."""
        ...
```

### Widget de formulario

```python
class StudentFormWidget(QWidget):
    """
    Formulario de registro y edición del expediente del estudiante.
    Emite la señal student_saved cuando el guardado es exitoso.
    """

    # Señales Qt (documentar qué dato emiten)
    student_saved = Signal(str)   # Emite el UUID del estudiante guardado
    form_cancelled = Signal()     # Emite cuando el usuario cancela

    def __init__(self, student_id: str | None = None, parent=None):
        """
        Args:
            student_id: UUID del estudiante a editar. None para crear nuevo.
            parent: Widget padre de Qt.
        """
        super().__init__(parent)
        self.student_id = student_id
        self._is_edit_mode = student_id is not None
        self._setup_ui()

        if self._is_edit_mode:
            self._load_student_data()

    def _setup_ui(self):
        """Construye la interfaz del formulario."""
        ...

    def _load_student_data(self):
        """Carga los datos del estudiante desde SQLite local para edición."""
        ...

    def save_student_data(self) -> bool:
        """
        Valida y guarda los datos del formulario en SQLite local.
        El trigger de SQLite encola automáticamente el evento de sincronización.

        Returns:
            True si se guardó correctamente, False si hay errores de validación.
        """
        ...

    def _validate_fields(self) -> list[str]:
        """
        Valida todos los campos requeridos del formulario.

        Returns:
            Lista de mensajes de error. Vacía si todo es válido.
        """
        ...
```

---

## Separación de hilos: Regla dura

> ❌ **NUNCA** llamar a `supabase-py` ni a ninguna operación de red desde el hilo principal de Qt.
> ✅ **SIEMPRE** usar `QThread` para cualquier operación que toque la red o tarde más de 100ms.

```python
class SyncWorker(QThread):
    """
    Hilo de sincronización que procesa la cola de eventos de SQLite y los envía a Supabase.
    Se ejecuta en segundo plano para no bloquear la UI principal.
    """

    # Señales para comunicarse con el hilo principal
    sync_completed  = Signal(int)   # Número de registros sincronizados
    sync_failed     = Signal(str)   # Mensaje del error ocurrido
    sync_progress   = Signal(int)   # Progreso de 0 a 100

    def __init__(self, db_path: str, supabase_client):
        """
        Args:
            db_path: Ruta al archivo SQLite local.
            supabase_client: Cliente de supabase-py ya autenticado.
        """
        super().__init__()
        self.db_path = db_path
        self.supabase = supabase_client
        self._is_running = True

    def run(self):
        """
        Bucle principal del hilo. Procesa eventos pendientes en sync_queue
        y los envía a Supabase. Se detiene cuando stop() es llamado.
        """
        while self._is_running:
            try:
                pending_events = self._get_pending_events()
                for event in pending_events:
                    self._process_event(event)
                self.msleep(5000)   # Esperar 5 segundos antes del siguiente ciclo
            except Exception as e:
                self.sync_failed.emit(str(e))

    def stop(self):
        """Detiene el hilo de sincronización de forma segura."""
        self._is_running = False

    def _get_pending_events(self) -> list[dict]:
        """Recupera los eventos pendientes de la tabla sync_queue."""
        ...

    def _process_event(self, event: dict) -> bool:
        """
        Procesa un único evento de sincronización contra Supabase.

        Args:
            event: Diccionario con los datos del evento de sync_queue.

        Returns:
            True si el evento fue procesado correctamente.
        """
        ...
```

---

## Patrón de acceso a SQLite (Database Manager)

```python
import sqlite3
from contextlib import contextmanager
from pathlib import Path


class DatabaseManager:
    """
    Gestor singleton de la conexión a la base de datos SQLite local.
    Garantiza que solo exista una instancia activa en todo el sistema.
    """

    _instance = None

    def __new__(cls, db_path: str):
        """Implementa el patrón Singleton para la conexión de base de datos."""
        if cls._instance is None:
            cls._instance = super().__new__(cls)
            cls._instance._initialize(db_path)
        return cls._instance

    def _initialize(self, db_path: str):
        """Configura la conexión y ejecuta las migraciones iniciales."""
        self.db_path = Path(db_path)
        self._run_migrations()

    @contextmanager
    def get_connection(self):
        """
        Context manager que provee una conexión segura a SQLite.
        Confirma automáticamente o hace rollback ante errores.

        Yields:
            sqlite3.Connection: Conexión activa a la base de datos.
        """
        conn = sqlite3.connect(self.db_path, detect_types=sqlite3.PARSE_DECLTYPES)
        conn.row_factory = sqlite3.Row   # Acceso a columnas por nombre
        try:
            yield conn
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    def _run_migrations(self):
        """Ejecuta los scripts SQL de creación del esquema local."""
        ...
```

---

## Módulo de Reportes PDF (ReportLab)

```python
class StudyCertificateReport:
    """
    Genera la constancia de estudio en PDF replicando el formato institucional.
    Usa posicionamiento absoluto en milímetros para calcar el diseño original.
    """

    # Medidas del documento (A4 en puntos)
    PAGE_WIDTH  = 595.27
    PAGE_HEIGHT = 841.89

    def __init__(self, student_id: str, output_path: str):
        """
        Args:
            student_id: UUID del estudiante para la constancia.
            output_path: Ruta donde se guardará el archivo PDF generado.
        """
        self.student_id = student_id
        self.output_path = output_path
        self._student_data = None
        self._school_config = None

    def generate(self) -> bool:
        """
        Genera el PDF de la constancia de estudio.

        Returns:
            True si el PDF se generó correctamente.
        """
        self._load_data()
        self._build_pdf()
        return True

    def _load_data(self):
        """Carga los datos del estudiante y configuración escolar desde SQLite local."""
        ...

    def _build_pdf(self):
        """Construye el PDF usando ReportLab Canvas con posicionamiento absoluto."""
        ...
```

---

## Estructura de directorios del proyecto Desktop

```
desktop/
├── main.py                    # Punto de entrada de la aplicación
├── config.py                  # Constantes globales (DB_PATH, etc.)
├── database/
│   ├── __init__.py
│   ├── database_manager.py    # Singleton de conexión SQLite
│   ├── migrations.py          # Scripts SQL de creación de tablas
│   └── triggers.py            # Triggers SQLite para sync_queue
├── sync/
│   ├── __init__.py
│   ├── sync_worker.py         # QThread de sincronización
│   └── event_processor.py    # Lógica de procesamiento de eventos
├── ui/
│   ├── __init__.py
│   ├── main_window.py         # Ventana principal
│   ├── widgets/
│   │   ├── student_form.py    # Formulario de estudiante
│   │   └── academic_record.py # Formulario de notas
│   └── dialogs/
│       └── sync_status.py     # Diálogo de estado de sync
└── reports/
    ├── __init__.py
    ├── study_certificate.py   # Constancia de estudio
    └── conduct_certificate.py # Constancia de buena conducta
```

---

## Checklist antes de hacer un commit (Desktop)

- [ ] Clases en `PascalCase`, funciones/variables en `snake_case`
- [ ] Docstrings en español en todas las clases y funciones públicas
- [ ] Todo código de red encapsulado en un `QThread`
- [ ] Señales Qt documentadas con el tipo de dato que emiten
- [ ] Métodos privados con prefijo `_`
- [ ] Constantes en `UPPER_SNAKE_CASE` y declaradas al inicio de la clase o módulo
- [ ] `DatabaseManager` accedido como singleton (no crear instancias múltiples)

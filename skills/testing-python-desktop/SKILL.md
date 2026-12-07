---
name: testing-python-desktop
description: Estrategia y patrones de testing para aplicaciones desktop en Python (PySide6 + Arquitectura Hexagonal). Cubre tests unitarios de dominio y casos de uso con repositorios en memoria (fakes), tests de integración con SQLite en memoria (:memory:), y tests de widgets PySide6 con pytest-qt. Úsala al crear tests unitarios, fakes, fixtures en conftest.py o pruebas de interfaz desktop.
license: MIT
metadata:
  version: "1.0.0"
  etiquetas:
    [
      testing,
      pytest,
      pytest-qt,
      pyside6,
      python,
      sqlite,
      fakes,
      tdd,
      desktop,
    ]
compatibility: Python 3.11+ · pytest 8.x · pytest-qt 4.x · PySide6
---

# Testing — Aplicaciones Desktop en Python (PySide6)

Esta skill define una estrategia de testing por capas para aplicaciones desktop en Python con arquitectura hexagonal.
Los tests garantizan que la lógica de negocio funcione de forma aislada, rápida y determinista sin depender de archivos de base de datos ni de la UI.

---

## Pirámide de Testing

```
         ╔════════════════════╗
         ║   Tests de UI      ║  ← Pocos (pytest-qt, solo widgets críticos)
         ╚════════════════════╝
        ╔══════════════════════════╗
        ║   Tests de Integración   ║  ← Moderados (SQLite :memory:)
        ╚══════════════════════════╝
       ╔════════════════════════════════╗
       ║   Tests Unitarios (Dominio)    ║  ← Muchos (sin BD, sin UI, rápidos)
       ╚════════════════════════════════╝
```

**Regla de la pirámide:**
- **Tests unitarios:** Cubren entidades, reglas de negocio y casos de uso. Sin SQLite, sin PySide6. Usan repositorios en memoria (fakes).
- **Tests de integración:** Prueban la capa de adaptadores (SQLite real en `:memory:`).
- **Tests de UI:** Solo para widgets críticos o flujos complejos con PySide6.

---

## Árbol de Decisión

**¿Estás testeando una regla de negocio o invariante de entidad?**
→ Test unitario de entidad en `tests/domain/`
→ Sin SQLite, sin PySide6

**¿Estás testeando un caso de uso?**
→ Test unitario de caso de uso en `tests/application/`
→ Usar `*Memoria` (fake) en lugar de repositorios reales

**¿Estás testeando un repositorio SQLite?**
→ Test de integración en `tests/adapters/`
→ Usar SQLite en `:memory:` — nunca el archivo de producción

**¿Estás testeando un widget de PySide6?**
→ Test de UI en `tests/ui/` con `pytest-qt`
→ Solo para flujos críticos

**¿Necesitas datos de prueba consistentes entre tests?**
→ Usar `fixtures` de pytest — ver [Sección: Fixtures](#fixtures)

---

## Configuración de pytest

### `pyproject.toml`

```toml
[tool.pytest.ini_options]
testpaths = ["tests"]
python_files = ["test_*.py"]
python_classes = ["Test*"]
python_functions = ["test_*"]
addopts = "-v --tb=short --no-header -q"

# Marcadores personalizados
markers = [
    "dominio: Tests de entidades y reglas de negocio del dominio",
    "aplicacion: Tests de casos de uso (lógica de aplicación)",
    "adaptadores: Tests de integración con SQLite",
    "ui: Tests de widgets PySide6 (requiere pytest-qt)",
    "lento: Tests que tardan más de 1 segundo",
]
```

### Estructura de Carpetas de Tests

```
tests/
├── conftest.py                     ← Fixtures compartidos
├── domain/                         ← Tests unitarios del dominio
│   ├── test_entidad_estudiante.py
│   ├── test_entidad_inscripcion.py
│   └── test_reglas_negocio.py
├── application/                    ← Tests unitarios de casos de uso
│   ├── test_inscribir_estudiante.py
│   ├── test_guardar_calificacion.py
│   └── test_generar_constancia.py
├── adapters/                       ← Tests de integración (SQLite :memory:)
│   ├── test_repo_sqlite_estudiante.py
│   └── test_repo_sqlite_inscripcion.py
├── ui/                             ← Tests de widgets PySide6
│   └── test_formulario_inscripcion.py
└── fakes/                          ← Repositorios en memoria reutilizables
    ├── __init__.py
    ├── repositorio_estudiante_memoria.py
    ├── repositorio_inscripcion_memoria.py
    └── repositorio_calificacion_memoria.py
```

---

## Repositorios en Memoria (Fakes) {#fakes}

Los fakes son implementaciones en memoria de los puertos del dominio.
Permiten testear la lógica sin base de datos.

```python
# tests/fakes/repositorio_estudiante_memoria.py
"""
Implementación en memoria del puerto RepositorioEstudiantePort.
Solo para tests — no usar en producción.
"""

from __future__ import annotations
from uuid import UUID

from domain.entities.estudiante import Estudiante


class RepositorioEstudianteMemoria:
    """
    Repositorio de estudiantes en memoria para tests unitarios.
    El estado se pierde al finalizar cada test — garantiza aislamiento.
    """

    def __init__(self) -> None:
        self._datos: dict[UUID, Estudiante] = {}

    def obtener_por_id(self, id_estudiante: UUID) -> Estudiante | None:
        """Busca un estudiante por su UUID."""
        return self._datos.get(id_estudiante)

    def obtener_todos_activos(self) -> list[Estudiante]:
        """Retorna todos los estudiantes activos."""
        return [e for e in self._datos.values() if e.esta_activo]

    def obtener_por_documento(self, numero_documento: str) -> Estudiante | None:
        """Busca un estudiante por su número de documento."""
        return next(
            (e for e in self._datos.values() if e.numero_documento == numero_documento),
            None
        )

    def guardar(self, estudiante: Estudiante) -> None:
        """Persiste un estudiante en memoria."""
        self._datos[estudiante.id] = estudiante

    def eliminar(self, id_estudiante: UUID) -> None:
        """Desactiva un estudiante (borrado lógico)."""
        if id_estudiante in self._datos:
            self._datos[id_estudiante].desactivar()

    # ── Helpers para setup de tests ───────────────────────────────────────

    def sembrar(self, *estudiantes: Estudiante) -> None:
        """
        Carga datos de prueba en el repositorio.
        Usar en los fixtures de pytest para preparar el estado inicial.
        """
        for estudiante in estudiantes:
            self._datos[estudiante.id] = estudiante

    @property
    def total(self) -> int:
        """Número total de estudiantes (activos e inactivos)."""
        return len(self._datos)
```

```python
# tests/fakes/repositorio_inscripcion_memoria.py
"""Fake del repositorio de inscripciones para tests."""

from __future__ import annotations
from uuid import UUID

from domain.entities.inscripcion import Inscripcion


class RepositorioInscripcionMemoria:
    """Repositorio de inscripciones en memoria para tests unitarios."""

    def __init__(self) -> None:
        self._datos: dict[UUID, Inscripcion] = {}

    def obtener_por_id(self, id_inscripcion: UUID) -> Inscripcion | None:
        return self._datos.get(id_inscripcion)

    def obtener_activa_por_estudiante(
        self, id_estudiante: UUID
    ) -> Inscripcion | None:
        """Retorna la inscripción activa del estudiante (estatus EN_CURSO)."""
        return next(
            (i for i in self._datos.values()
             if i.estudiante_id == id_estudiante and i.estatus == "EN_CURSO"),
            None
        )

    def obtener_por_seccion_y_año(
        self, id_seccion: UUID, id_año_escolar: UUID
    ) -> list[Inscripcion]:
        """Retorna todas las inscripciones de una sección en un año escolar."""
        return [
            i for i in self._datos.values()
            if i.periodo_seccion_id == id_seccion
        ]

    def guardar(self, inscripcion: Inscripcion) -> None:
        self._datos[inscripcion.id] = inscripcion

    def sembrar(self, *inscripciones: Inscripcion) -> None:
        """Carga datos iniciales de prueba."""
        for inscripcion in inscripciones:
            self._datos[inscripcion.id] = inscripcion

    @property
    def total(self) -> int:
        return len(self._datos)
```

---

## Tests de Dominio (Entidades y Reglas de Negocio) {#dominio}

```python
# tests/domain/test_reglas_negocio.py
"""
Tests de reglas de negocio de dominio (ejemplo con entidad de matrícula/inscripción).
Sin dependencias externas — pura lógica de dominio.
"""

from __future__ import annotations
from uuid import uuid4
import pytest

from domain.entities.inscripcion import Inscripcion, EstatusAcademico


class TestReglasInscripcion:
    """
    Verifica las transiciones de estado válidas de la entidad Inscripcion:
    PROMOVIDO → literal IN (A, B, C, D, APROBADO)
    NO_PROMOVIDO → literal = E
    EN_CURSO / RETIRADO → literal IS NULL
    """

    @pytest.mark.dominio
    def test_promovido_con_literal_a_es_valido(self) -> None:
        """Un registro PROMOVIDO con literal 'A' cumple las invariantes de dominio."""
        inscripcion = Inscripcion.crear_nueva(
            id_estudiante=uuid4(),
            id_periodo_seccion=uuid4(),
        )
        inscripcion.promover(literal="A")

        assert inscripcion.estatus == EstatusAcademico.PROMOVIDO
        assert inscripcion.literal_calificacion_final == "A"
        assert inscripcion.es_valida()

    @pytest.mark.dominio
    @pytest.mark.parametrize("literal", ["A", "B", "C", "D", "APROBADO"])
    def test_promovido_acepta_literales_validos(self, literal: str) -> None:
        """Todos los literales válidos de PROMOVIDO son aceptados."""
        inscripcion = Inscripcion.crear_nueva(uuid4(), uuid4())
        inscripcion.promover(literal=literal)

        assert inscripcion.es_valida() is True

    @pytest.mark.dominio
    def test_no_promovido_requiere_literal_e(self) -> None:
        """Un registro NO_PROMOVIDO debe tener literal 'E'."""
        inscripcion = Inscripcion.crear_nueva(uuid4(), uuid4())
        inscripcion.no_promover()

        assert inscripcion.estatus == EstatusAcademico.NO_PROMOVIDO
        assert inscripcion.literal_calificacion_final == "E"

    @pytest.mark.dominio
    def test_promovido_con_literal_e_es_invalido(self) -> None:
        """PROMOVIDO con literal 'E' viola las reglas de dominio."""
        inscripcion = Inscripcion.crear_nueva(uuid4(), uuid4())

        with pytest.raises(ValueError):
            inscripcion.promover(literal="E")   # No se puede promover con E

    @pytest.mark.dominio
    def test_en_curso_no_tiene_literal(self) -> None:
        """Un estudiante EN_CURSO no tiene literal de calificación."""
        inscripcion = Inscripcion.crear_nueva(uuid4(), uuid4())

        assert inscripcion.estatus == EstatusAcademico.EN_CURSO
        assert inscripcion.literal_calificacion_final is None
```

---

## Tests de Casos de Uso {#aplicacion}

```python
# tests/application/test_inscribir_estudiante.py
"""
Tests del caso de uso InscribirEstudianteUseCase.
Usa repositorios en memoria — sin SQLite, sin PySide6.
"""

from __future__ import annotations
from datetime import date
from uuid import uuid4
import pytest

from application.use_cases.inscripcion.inscribir_estudiante import (
    InscribirEstudianteUseCase,
    SolicitudInscripcion,
)
from domain.entities.estudiante import Estudiante
from tests.fakes.repositorio_estudiante_memoria import RepositorioEstudianteMemoria
from tests.fakes.repositorio_inscripcion_memoria import RepositorioInscripcionMemoria


# ── Fixtures ────────────────────────────────────────────────────────────────

@pytest.fixture
def estudiante_activo() -> Estudiante:
    """Crea un estudiante activo de prueba."""
    return Estudiante(
        primer_nombre="María",
        segundo_nombre="Elena",
        primer_apellido="González",
        segundo_apellido="Pérez",
        fecha_nacimiento=date(2012, 5, 20),
        sexo="F",
        tipo_documento="CEDULA",
        numero_documento="28456789",
        nacionalidad="V",
    )


@pytest.fixture
def repos_vacios() -> tuple[
    RepositorioEstudianteMemoria, RepositorioInscripcionMemoria
]:
    """Retorna repositorios en memoria vacíos."""
    return RepositorioEstudianteMemoria(), RepositorioInscripcionMemoria()


@pytest.fixture
def caso_uso_con_estudiante(
    estudiante_activo: Estudiante,
    repos_vacios: tuple,
) -> InscribirEstudianteUseCase:
    """Crea el caso de uso con un estudiante ya en el repositorio."""
    repo_est, repo_ins = repos_vacios
    repo_est.sembrar(estudiante_activo)
    return InscribirEstudianteUseCase(
        repositorio_estudiante=repo_est,
        repositorio_inscripcion=repo_ins,
    )


# ── Tests ────────────────────────────────────────────────────────────────────

class TestInscribirEstudiante:

    @pytest.mark.aplicacion
    def test_inscripcion_exitosa_retorna_id(
        self,
        caso_uso_con_estudiante: InscribirEstudianteUseCase,
        estudiante_activo: Estudiante,
    ) -> None:
        """Una inscripción válida retorna el ID de la inscripción creada."""
        solicitud = SolicitudInscripcion(
            id_estudiante=estudiante_activo.id,
            id_periodo_seccion=uuid4(),
        )

        respuesta = caso_uso_con_estudiante.ejecutar(solicitud)

        assert respuesta.exitoso is True
        assert respuesta.id_inscripcion is not None
        assert respuesta.mensaje_error is None

    @pytest.mark.aplicacion
    def test_estudiante_inexistente_retorna_error(
        self, repos_vacios: tuple
    ) -> None:
        """Intentar inscribir un ID que no existe retorna error descriptivo."""
        repo_est, repo_ins = repos_vacios
        caso_uso = InscribirEstudianteUseCase(repo_est, repo_ins)

        solicitud = SolicitudInscripcion(
            id_estudiante=uuid4(),   # ID que no existe
            id_periodo_seccion=uuid4(),
        )

        respuesta = caso_uso.ejecutar(solicitud)

        assert respuesta.exitoso is False
        assert respuesta.id_inscripcion is None
        assert "no encontrado" in (respuesta.mensaje_error or "").lower()

    @pytest.mark.aplicacion
    def test_estudiante_inactivo_no_puede_inscribirse(
        self, repos_vacios: tuple, estudiante_activo: Estudiante
    ) -> None:
        """Un estudiante inactivo no puede inscribirse."""
        repo_est, repo_ins = repos_vacios
        estudiante_activo.desactivar()
        repo_est.sembrar(estudiante_activo)

        caso_uso = InscribirEstudianteUseCase(repo_est, repo_ins)
        solicitud = SolicitudInscripcion(
            id_estudiante=estudiante_activo.id,
            id_periodo_seccion=uuid4(),
        )

        respuesta = caso_uso.ejecutar(solicitud)

        assert respuesta.exitoso is False
        assert "inactivo" in (respuesta.mensaje_error or "").lower()

    @pytest.mark.aplicacion
    def test_estudiante_ya_inscrito_no_duplica(
        self,
        caso_uso_con_estudiante: InscribirEstudianteUseCase,
        estudiante_activo: Estudiante,
    ) -> None:
        """No se puede inscribir dos veces al mismo estudiante en el mismo año."""
        id_seccion = uuid4()
        solicitud = SolicitudInscripcion(
            id_estudiante=estudiante_activo.id,
            id_periodo_seccion=id_seccion,
        )

        respuesta_1 = caso_uso_con_estudiante.ejecutar(solicitud)
        respuesta_2 = caso_uso_con_estudiante.ejecutar(solicitud)

        assert respuesta_1.exitoso is True
        assert respuesta_2.exitoso is False
        assert "ya inscrito" in (respuesta_2.mensaje_error or "").lower()
```

---

## Tests de Integración SQLite {#integracion}

```python
# tests/adapters/test_repo_sqlite_estudiante.py
"""
Tests de integración del repositorio SQLite de estudiantes.
Usa SQLite en memoria (:memory:) — nunca el archivo de producción.
"""

from __future__ import annotations
from datetime import date
from uuid import uuid4
import sqlite3
import pytest

from adapters.persistence.repo_sqlite_estudiante import RepoSQLiteEstudiante
from domain.entities.estudiante import Estudiante


@pytest.fixture
def conexion_memoria() -> sqlite3.Connection:
    """
    Crea una conexión SQLite en memoria con el schema del proyecto.
    Se destruye automáticamente al finalizar cada test.
    """
    conn = sqlite3.connect(":memory:")
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")

    # Crear las tablas necesarias para el test
    conn.executescript("""
        CREATE TABLE estudiante (
            id              TEXT PRIMARY KEY,
            tipo_documento  TEXT DEFAULT 'CEDULA',
            numero_documento TEXT UNIQUE,
            primer_nombre   TEXT NOT NULL,
            segundo_nombre  TEXT,
            primer_apellido TEXT NOT NULL,
            segundo_apellido TEXT,
            nacionalidad    TEXT DEFAULT 'V',
            fecha_nacimiento TEXT,
            sexo            TEXT,
            esta_activo     INTEGER DEFAULT 1,
            created_at      TEXT DEFAULT (datetime('now')),
            updated_at      TEXT DEFAULT (datetime('now'))
        );
    """)
    conn.commit()
    yield conn
    conn.close()


@pytest.fixture
def repositorio(conexion_memoria: sqlite3.Connection) -> RepoSQLiteEstudiante:
    """Instancia del repositorio conectado a la BD en memoria."""
    return RepoSQLiteEstudiante(conexion_memoria)


@pytest.fixture
def estudiante_ejemplo() -> Estudiante:
    """Estudiante de ejemplo para los tests."""
    return Estudiante(
        primer_nombre="Carlos",
        primer_apellido="Ramírez",
        fecha_nacimiento=date(2011, 8, 15),
        sexo="M",
        tipo_documento="CEDULA",
        numero_documento="V-30123456",
        nacionalidad="V",
    )


class TestRepoSQLiteEstudiante:

    @pytest.mark.adaptadores
    def test_guardar_y_obtener_por_id(
        self,
        repositorio: RepoSQLiteEstudiante,
        estudiante_ejemplo: Estudiante,
    ) -> None:
        """Un estudiante guardado puede recuperarse por su ID."""
        repositorio.guardar(estudiante_ejemplo)
        resultado = repositorio.obtener_por_id(estudiante_ejemplo.id)

        assert resultado is not None
        assert resultado.primer_nombre == estudiante_ejemplo.primer_nombre
        assert resultado.numero_documento == estudiante_ejemplo.numero_documento

    @pytest.mark.adaptadores
    def test_obtener_inexistente_retorna_none(
        self, repositorio: RepoSQLiteEstudiante
    ) -> None:
        """Buscar un ID inexistente retorna None sin lanzar excepción."""
        resultado = repositorio.obtener_por_id(uuid4())
        assert resultado is None

    @pytest.mark.adaptadores
    def test_guardar_duplicado_por_documento_falla(
        self,
        repositorio: RepoSQLiteEstudiante,
        estudiante_ejemplo: Estudiante,
    ) -> None:
        """Guardar dos estudiantes con el mismo número de documento lanza error."""
        repositorio.guardar(estudiante_ejemplo)

        duplicado = Estudiante(
            primer_nombre="Otro",
            primer_apellido="Nombre",
            fecha_nacimiento=date(2012, 1, 1),
            sexo="M",
            tipo_documento="CEDULA",
            numero_documento=estudiante_ejemplo.numero_documento,  # Mismo documento
            nacionalidad="V",
        )

        with pytest.raises(Exception):  # IntegrityError de SQLite
            repositorio.guardar(duplicado)
```

---

## Tests de UI con pytest-qt {#ui}

```python
# tests/ui/test_formulario_inscripcion.py
"""
Tests del FormularioInscripcion usando pytest-qt.
Solo para validar comportamiento de la UI — no la lógica de negocio.
"""

from __future__ import annotations
import pytest
from uuid import uuid4

from pytestqt.qtbot import QtBot

from adapters.ui.formulario_estudiante import FormularioEstudiante
from tests.fakes.repositorio_estudiante_memoria import RepositorioEstudianteMemoria
from tests.fakes.repositorio_inscripcion_memoria import RepositorioInscripcionMemoria
from application.use_cases.inscripcion.inscribir_estudiante import InscribirEstudianteUseCase


@pytest.fixture
def caso_uso_fake() -> InscribirEstudianteUseCase:
    """Caso de uso con repositorios en memoria — sin SQLite."""
    return InscribirEstudianteUseCase(
        repositorio_estudiante=RepositorioEstudianteMemoria(),
        repositorio_inscripcion=RepositorioInscripcionMemoria(),
    )


class TestFormularioEstudiante:

    @pytest.mark.ui
    def test_formulario_abre_sin_errores(
        self, qtbot: QtBot, caso_uso_fake: InscribirEstudianteUseCase
    ) -> None:
        """El formulario se instancia sin lanzar excepciones."""
        formulario = FormularioEstudiante(inscribir_uc=caso_uso_fake)
        qtbot.addWidget(formulario)
        formulario.show()

        assert formulario.isVisible()

    @pytest.mark.ui
    def test_guardar_con_campos_vacios_muestra_error(
        self, qtbot: QtBot, caso_uso_fake: InscribirEstudianteUseCase
    ) -> None:
        """Intentar guardar sin llenar los campos requeridos muestra mensaje de error."""
        formulario = FormularioEstudiante(inscribir_uc=caso_uso_fake)
        qtbot.addWidget(formulario)

        # No rellenar nada y presionar guardar
        resultado = formulario.guardar_datos()

        assert resultado is False

    @pytest.mark.ui
    def test_señal_cancelado_se_emite(
        self, qtbot: QtBot, caso_uso_fake: InscribirEstudianteUseCase
    ) -> None:
        """La señal formulario_cancelado se emite al hacer clic en Cancelar."""
        formulario = FormularioEstudiante(inscribir_uc=caso_uso_fake)
        qtbot.addWidget(formulario)

        # Verificar que la señal se emite
        with qtbot.waitSignal(formulario.formulario_cancelado, timeout=1000):
            formulario._btn_cancelar.click()
```

---

## Fixtures Globales en conftest.py {#fixtures}

```python
# tests/conftest.py
"""
Fixtures compartidos para todos los tests de la aplicación Desktop.
pytest carga este archivo automáticamente.
"""

from __future__ import annotations
import sqlite3
from datetime import date
from pathlib import Path
from uuid import uuid4
import pytest

from domain.entities.estudiante import Estudiante
from tests.fakes.repositorio_estudiante_memoria import RepositorioEstudianteMemoria
from tests.fakes.repositorio_inscripcion_memoria import RepositorioInscripcionMemoria


@pytest.fixture(scope="session")
def schema_sql() -> str:
    """Carga el schema SQL del proyecto para tests de integración."""
    ruta = Path(__file__).parent.parent / "infrastructure" / "schema.sql"
    return ruta.read_text(encoding="utf-8")


@pytest.fixture
def bd_memoria(schema_sql: str) -> sqlite3.Connection:
    """
    Conexión SQLite en memoria con el schema completo.
    Se destruye al finalizar cada test (scope=function por defecto).
    """
    conn = sqlite3.connect(":memory:")
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    conn.executescript(schema_sql)
    conn.commit()
    yield conn
    conn.close()


@pytest.fixture
def repo_estudiantes() -> RepositorioEstudianteMemoria:
    """Repositorio en memoria vacío para tests unitarios."""
    return RepositorioEstudianteMemoria()


@pytest.fixture
def repo_inscripciones() -> RepositorioInscripcionMemoria:
    """Repositorio en memoria vacío para tests unitarios."""
    return RepositorioInscripcionMemoria()


@pytest.fixture
def estudiante_maria() -> Estudiante:
    """Estudiante femenina de ejemplo para tests."""
    return Estudiante(
        primer_nombre="María",
        segundo_nombre="Elena",
        primer_apellido="González",
        segundo_apellido="Pérez",
        fecha_nacimiento=date(2012, 5, 20),
        sexo="F",
        tipo_documento="CEDULA",
        numero_documento="V-28456789",
        nacionalidad="V",
    )


@pytest.fixture
def estudiante_carlos() -> Estudiante:
    """Estudiante masculino de ejemplo para tests."""
    return Estudiante(
        primer_nombre="Carlos",
        primer_apellido="Ramírez",
        fecha_nacimiento=date(2011, 8, 15),
        sexo="M",
        tipo_documento="CEDULA",
        numero_documento="V-30123456",
        nacionalidad="V",
    )
```

---

## Comandos para Ejecutar Tests

```batch
:: Activar el entorno virtual primero
.venv\Scripts\activate.bat

:: Ejecutar todos los tests
pytest tests/ -v

:: Solo tests del dominio (más rápidos)
pytest tests/ -m dominio -v

:: Solo tests de integración
pytest tests/ -m adaptadores -v

:: Omitir tests de UI (si no hay pantalla disponible en CI)
pytest tests/ -m "not ui" -v

:: Con reporte de cobertura
pytest tests/ --cov=domain --cov=application --cov-report=term-missing

:: Detener al primer fallo
pytest tests/ -x

:: Modo watch (requiere pytest-watch)
ptw tests/ -- -m "not ui"
```

---

## Checklist de Tests antes de Hacer Commit

- [ ] ¿Todos los casos de uso tienen al menos un test?
- [ ] ¿Los tests de casos de uso usan repositorios en memoria (no SQLite)?
- [ ] ¿Los tests de dominio no importan `sqlite3` ni `PySide6`?
- [ ] ¿Los fixtures están en `conftest.py` si son reutilizados?
- [ ] ¿Los tests siguen la convención de nombres definida para el proyecto?
- [ ] ¿`pytest tests/` pasa sin errores antes del commit?
- [ ] ¿Las reglas críticas de negocio tienen tests parametrizados?

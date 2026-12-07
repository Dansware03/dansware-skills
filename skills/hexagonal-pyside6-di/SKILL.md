---
name: hexagonal-pyside6-di
description: Contenedor de inyección de dependencias (DI) manual para aplicaciones desktop en Python (3.12–3.14+) y PySide6 (Qt 6.8–6.12). Sin frameworks externos — usa constructor injection puro compatible con Nuitka. Cubre el patrón AppContainer, repositorios en memoria para tests unitarios, ciclo de vida de dependencias, cómo cablear casos de uso con adaptadores SQLite y workers en segundo plano, y cómo pasar los casos de uso a los widgets de PySide6 sin crear acoplamiento. Usar cuando se cree un nuevo caso de uso, repositorio o widget en Arquitectura Hexagonal.
license: MIT
metadata:
  autor: Dansware
  version: "1.1.0"
  etiquetas:
    [
      inyeccion-dependencias,
      hexagonal,
      pyside6,
      python,
      nuitka,
      app-container,
      testing,
      sqlite,
      windows,
    ]
compatibility: Python 3.12+ (3.13 / 3.14) · PySide6 (Qt 6.8–6.12) · SQLite · Windows 10/11 · Compatible con Nuitka (sin metaclases dinámicas)
---

# Inyección de Dependencias Manual — Desktop PySide6

Esta skill define el patrón de inyección de dependencias manual para aplicaciones desktop en Python y PySide6.

**Sin frameworks de DI externos.** No se utilizan contenedores con metaclases dinámicas ni registro por reflexión (problemáticos al compilar con Nuitka). Todo se cablea explícitamente por constructor.

> **Principio:** Cada clase recibe sus dependencias por el constructor (`__init__`).
> El `AppContainer` es el único lugar donde se instancian y conectan todos los objetos.
> Los widgets de PySide6 reciben **casos de uso**, no repositorios ni conexiones SQLite.

---

## Árbol de Decisión

**¿Estás creando un nuevo caso de uso?**
→ Crear en `application/use_cases/`
→ Registrarlo en `AppContainer` como atributo público
→ Inyectarlo al widget que lo necesite desde `MainWindow`

**¿Estás creando un nuevo repositorio SQLite?**
→ Crear en `adapters/persistence/`
→ Implementar el `Protocol` del puerto correspondiente (`domain/ports/`)
→ Agregar como dependencia privada en `AppContainer` y pasarlo al caso de uso

**¿Necesitas escribir tests para un caso de uso?**
→ Usar `InMemory*Repository` (ver [Repositorios en Memoria](#in-memory))
→ NO necesitas SQLite ni PySide6 para testear la lógica de negocio

**¿Hay duda sobre dónde instanciar un objeto?**
→ Solo en `AppContainer` — en ningún otro lugar
→ Los widgets NO hacen `SQLiteOrderRepository(conn)` — reciben el caso de uso ya construido

**¿El Widget necesita más de un caso de uso?**
→ Crear un `dataclass(frozen=True)` de dependencias o pasar cada caso de uso por separado
→ Ver [Dependencias de Widgets Complejos](#widget-complejo)

---

## El Patrón AppContainer

```
main.py
   │
   ├── AppContainer()           ← Único punto de instanciación
   │     ├── sqlite3.Connection ← Infraestructura
   │     ├── SQLiteCustomerRepo ← Adaptador (implementa CustomerRepository Protocol)
   │     ├── SQLiteOrderRepo
   │     ├── DocumentGenerator
   │     ├── SyncWorker
   │     │
   │     └── [Casos de uso públicos]
   │           ├── .create_order     ← CreateOrderUseCase
   │           ├── .list_orders      ← ListOrdersUseCase
   │           ├── .generate_report  ← GenerateReportUseCase
   │           └── .authenticate_user
   │
   └── MainWindow(container.create_order, container.list_orders, ...)
         │
         ├── OrdersWidget(create_order_use_case)
         └── ReportsWidget(generate_report_use_case)
```

---

## Implementación Completa del AppContainer {#app-container}

```python
# infrastructure/app_container.py
"""
Contenedor de inyección de dependencias para aplicación Desktop.
ÚNICO lugar donde se crean y conectan todos los objetos del sistema.

Compatible con Nuitka: sin metaclases, sin decoradores de DI, sin importaciones
dinámicas. Todo es código Python estático analizable por el compilador.
"""

from __future__ import annotations
import sqlite3

# ── Infraestructura ─────────────────────────────────────────────────────────
from infrastructure.database import create_connection, initialize_schema
from infrastructure.config import DB_PATH

# ── Adaptadores de persistencia (SQLite) ────────────────────────────────────
from adapters.persistence.sqlite_customer_repository import SQLiteCustomerRepository
from adapters.persistence.sqlite_order_repository import SQLiteOrderRepository
from adapters.persistence.sqlite_user_repository import SQLiteUserRepository

# ── Adaptadores de documentos / PDF ─────────────────────────────────────────
from adapters.pdf.document_generator import DocumentGenerator

# ── Adaptador de sincronización (QThread) ───────────────────────────────────
from adapters.sync.sync_worker import SyncWorker

# ── Casos de uso ────────────────────────────────────────────────────────────
from application.use_cases.orders.create_order import CreateOrderUseCase
from application.use_cases.orders.list_orders import ListOrdersUseCase
from application.use_cases.reports.generate_report import GenerateReportUseCase
from application.use_cases.users.authenticate_user import AuthenticateUserUseCase


class AppContainer:
    """
    Contenedor de inyección de dependencias de la aplicación.

    Responsabilidades:
    - Crear la conexión SQLite con los PRAGMAs de optimización
    - Instanciar todos los repositorios y servicios
    - Construir todos los casos de uso con sus dependencias correctas
    - Gestionar el ciclo de vida de los workers en segundo plano (start/stop)

    Uso en main.py:
        container = AppContainer()
        container.start()
        window = MainWindow(...)
        app.aboutToQuit.connect(container.stop)
    """

    def __init__(self) -> None:
        """
        Cablea todas las dependencias del sistema.
        El orden de instanciación importa: infraestructura → adaptadores → casos de uso.
        """
        # 1. Infraestructura: conexión SQLite (única en toda la app)
        self._db: sqlite3.Connection = create_connection(DB_PATH)
        initialize_schema(self._db)

        # 2. Repositorios (adaptadores de persistencia)
        self._customer_repo = SQLiteCustomerRepository(self._db)
        self._order_repo = SQLiteOrderRepository(self._db)
        self._user_repo = SQLiteUserRepository(self._db)

        # 3. Generador de documentos / PDF
        self._pdf_generator = DocumentGenerator()

        # 4. Worker de sincronización (QThread — se inicia en start())
        self._sync_worker = SyncWorker(self._db)

        # 5. Casos de uso (atributos PÚBLICOS — se inyectan en los widgets)
        self.create_order: CreateOrderUseCase = CreateOrderUseCase(
            customer_repo=self._customer_repo,
            order_repo=self._order_repo,
        )
        self.list_orders: ListOrdersUseCase = ListOrdersUseCase(
            order_repo=self._order_repo,
        )
        self.generate_report: GenerateReportUseCase = GenerateReportUseCase(
            order_repo=self._order_repo,
            customer_repo=self._customer_repo,
            pdf_generator=self._pdf_generator,
        )
        self.authenticate_user: AuthenticateUserUseCase = AuthenticateUserUseCase(
            user_repo=self._user_repo,
        )

    def start(self) -> None:
        """Inicia los servicios en segundo plano después de mostrar la ventana."""
        self._sync_worker.start()

    def stop(self) -> None:
        """Detiene los servicios y libera recursos en app.aboutToQuit."""
        self._sync_worker.stop()
        self._sync_worker.quit()
        self._sync_worker.wait(5000)
        self._db.close()

    @property
    def sync_worker(self) -> SyncWorker:
        """Expone el worker de sincronización para conectar sus señales desde MainWindow."""
        return self._sync_worker
```

---

## Uso en `main.py`

```python
# infrastructure/main.py
"""
Punto de entrada de la aplicación desktop.
Nuitka compila desde esta función.
"""

from __future__ import annotations
import sys

from PySide6.QtWidgets import QApplication

from infrastructure.app_container import AppContainer
from adapters.ui.main_window import MainWindow


def main() -> None:
    """
    Punto de entrada principal:
    1. Crea la aplicación Qt
    2. Crea el contenedor de DI (cablea todas las dependencias)
    3. Crea la ventana principal inyectando los casos de uso
    4. Conecta el cierre limpio
    5. Inicia el event loop
    """
    app = QApplication(sys.argv)
    app.setApplicationName("DesktopApp")
    app.setOrganizationName("MyOrganization")

    container = AppContainer()

    window = MainWindow(
        create_order=container.create_order,
        list_orders=container.list_orders,
        generate_report=container.generate_report,
        authenticate_user=container.authenticate_user,
        sync_worker=container.sync_worker,
    )

    app.aboutToQuit.connect(container.stop)
    container.start()

    window.show()
    sys.exit(app.exec())


if __name__ == "__main__":
    main()
```

---

## Repositorios en Memoria para Tests {#in-memory}

Los tests de casos de uso NO necesitan SQLite ni PySide6. Usar repositorios en memoria que cumplan el `Protocol`:

```python
# tests/fakes/in_memory_customer_repository.py
"""Fake de CustomerRepository para tests unitarios."""

from __future__ import annotations
from uuid import UUID
from domain.entities.customer import Customer


class InMemoryCustomerRepository:
    """Implementación en memoria del CustomerRepository Protocol."""

    def __init__(self) -> None:
        self._data: dict[UUID, Customer] = {}

    def get_by_id(self, customer_id: UUID) -> Customer | None:
        return self._data.get(customer_id)

    def get_all_active(self) -> list[Customer]:
        return [c for c in self._data.values() if c.is_active]

    def save(self, customer: Customer) -> None:
        self._data[customer.id] = customer

    def seed(self, *customers: Customer) -> None:
        """Carga datos de prueba en el repositorio."""
        for customer in customers:
            self._data[customer.id] = customer

    @property
    def count(self) -> int:
        return len(self._data)
```

### Tests Usando los Fakes

```python
# tests/application/test_create_order.py
from __future__ import annotations
from uuid import uuid4
import pytest

from application.use_cases.orders.create_order import (
    CreateOrderUseCase,
    CreateOrderRequest,
)
from domain.entities.customer import Customer
from tests.fakes.in_memory_customer_repository import InMemoryCustomerRepository
from tests.fakes.in_memory_order_repository import InMemoryOrderRepository


@pytest.fixture
def active_customer() -> Customer:
    return Customer(name="María González", email="maria@example.com", is_active=True)


@pytest.fixture
def use_case(active_customer: Customer) -> CreateOrderUseCase:
    customer_repo = InMemoryCustomerRepository()
    order_repo = InMemoryOrderRepository()
    customer_repo.seed(active_customer)
    return CreateOrderUseCase(customer_repo, order_repo)


class TestCreateOrder:
    def test_create_order_for_active_customer_succeeds(
        self, use_case: CreateOrderUseCase, active_customer: Customer
    ) -> None:
        request = CreateOrderRequest(customer_id=active_customer.id, amount=100.0)
        response = use_case.execute(request)

        assert response.success is True
        assert response.order_id is not None

    def test_create_order_for_missing_customer_fails(
        self, use_case: CreateOrderUseCase
    ) -> None:
        request = CreateOrderRequest(customer_id=uuid4(), amount=100.0)
        response = use_case.execute(request)

        assert response.success is False
        assert response.order_id is None
```

---

## Dependencias de Widgets Complejos {#widget-complejo}

Cuando un widget necesita **más de 3 casos de uso**, crear un `@dataclass(frozen=True)` de dependencias:

```python
# adapters/ui/orders_widget_deps.py
"""
DTO de dependencias para el widget de pedidos.
Evita constructores con demasiados parámetros posicionales.
Compatible con Nuitka: dataclass con tipos explícitos.
"""

from __future__ import annotations
from dataclasses import dataclass

from application.use_cases.orders.create_order import CreateOrderUseCase
from application.use_cases.orders.list_orders import ListOrdersUseCase
from application.use_cases.reports.generate_report import GenerateReportUseCase


@dataclass(frozen=True)
class OrdersWidgetDeps:
    """Dependencias necesarias para el widget de pedidos."""
    create_order: CreateOrderUseCase
    list_orders: ListOrdersUseCase
    generate_report: GenerateReportUseCase
```

---

## Antipatrones de DI a Evitar

| ❌ Antipatrón | ✅ Correcto |
|---|---|
| `SQLiteOrderRepository(sqlite3.connect(...))` dentro de un Widget | Recibir el caso de uso ya construido por constructor |
| `AppContainer()` instanciado en múltiples lugares | Un solo `AppContainer` en `main.py` |
| `from infrastructure.app_container import container` (singleton global) | Inyectar las dependencias por constructor |
| `importlib.import_module("adapters.persistence." + name)` | Imports estáticos siempre |
| Repositorio SQLite en `domain/` | Repositorios solo en `adapters/persistence/` |
| `QWidget` que accede a `sqlite3` directamente | `QWidget` recibe solo casos de uso |

---

## Checklist de DI al Crear una Funcionalidad

- [ ] ¿El puerto (`Protocol`) está en `domain/ports/`?
- [ ] ¿El repositorio SQLite implementa el `Protocol`?
- [ ] ¿El caso de uso recibe el repositorio por constructor?
- [ ] ¿El caso de uso está registrado en `AppContainer`?
- [ ] ¿El widget recibe el caso de uso (no el repositorio) por constructor?
- [ ] ¿Se creó un `InMemory*Repository` para los tests?
- [ ] ¿Los tests no importan `sqlite3` ni `PySide6`?
- [ ] ¿Todos los type hints son explícitos (para Nuitka)?

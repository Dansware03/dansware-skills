---
name: pyside6-hexagonal-desktop
description: Guía completa para implementar Arquitectura Hexagonal (Ports & Adapters) en aplicaciones desktop con Python (3.12–3.14+) y PySide6 (Qt 6.8–6.12) en Windows 10/11, compilable con Nuitka. Cubre estructura de directorios, definición de puertos con Protocol, implementación de adaptadores SQLite y workers en segundo plano, inyección de dependencias manual (AppContainer) y tipado estático compatible con Nuitka. Usar cuando se diseñe o extienda una app desktop en PySide6.
license: MIT
metadata:
  autor: Dansware
  version: "1.1.0"
  etiquetas:
    [
      hexagonal,
      ports-adapters,
      pyside6,
      python,
      windows,
      nuitka,
      sqlite,
      inyeccion-dependencias,
      domain-driven,
    ]
compatibility: Python 3.12+ (3.13 / 3.14) · PySide6 (Qt 6.8–6.12) · SQLite · Windows 10/11 · Nuitka (tipado estático requerido)
---

# Arquitectura Hexagonal — Desktop (Python 3.12+ / PySide6)

Esta skill define **cómo estructurar y construir** módulos en aplicaciones desktop con Python y PySide6 usando Arquitectura Hexagonal (Ports & Adapters).

> **Restricción Nuitka:** Todo el código Python debe usar type hints explícitos.
> Nuitka analiza tipos estáticamente. Usar `from __future__ import annotations`
> en todos los archivos para compatibilidad con forward references.

---

## Referencia Rápida

| Tarea | Archivo de Referencia |
|---|---|
| Puertos y Protocols en Python | [puertos.md](references/puertos.md) |
| Inyección de dependencias manual | [inyeccion-dependencias.md](references/inyeccion-dependencias.md) |
| Compatibilidad Nuitka | [nuitka-compat.md](references/nuitka-compat.md) |

---

## Árbol de Decisión

**¿Estás creando una entidad de negocio?**
→ Crear en `domain/entities/` como `@dataclass(slots=True)`
→ Sin imports de PySide6, SQLite ni clientes HTTP/externos
→ Ver [references/puertos.md](references/puertos.md)

**¿Estás definiendo "qué debe hacer" un repositorio o servicio externo?**
→ Crear puerto (`Protocol`) en `domain/ports/`
→ Sin implementación — solo firma de métodos

**¿Estás creando la pantalla o widget de PySide6?**
→ Crear en `adapters/ui/`
→ Recibe casos de uso por inyección (no accede a SQLite directamente)

**¿Estás implementando el acceso a SQLite?**
→ Crear en `adapters/persistence/`
→ Implementa el `Protocol` del puerto correspondiente

**¿Estás implementando sincronización o tareas largas en segundo plano?**
→ Crear en `adapters/sync/` como subclase de `QThread` o usando `QThreadPool` / `QRunnable`
→ Nunca bloquear el hilo principal de la UI

**¿Estás conectando todo para que funcione?**
→ `infrastructure/app_container.py`
→ Ver [references/inyeccion-dependencias.md](references/inyeccion-dependencias.md)

**¿Hay duda sobre en qué capa va algo?**
→ Aplicar la Regla de Dependencia: `adapters/` y `infrastructure/` dependen de `domain/` y `application/`. Nunca al revés.

---

## Regla de Dependencia (Visual)

```
┌─────────────────────────────────────────┐
│          infrastructure/                │  ← Configuración, arranque
│  ┌───────────────────────────────────┐  │
│  │           adapters/               │  │  ← PySide6, SQLite, HTTP, PDF
│  │  ┌─────────────────────────────┐  │  │
│  │  │       application/          │  │  │  ← Casos de uso
│  │  │  ┌───────────────────────┐  │  │  │
│  │  │  │       domain/         │  │  │  │  ← Entidades, puertos (núcleo)
│  │  │  └───────────────────────┘  │  │  │
│  │  └─────────────────────────────┘  │  │
│  └───────────────────────────────────┘  │
└─────────────────────────────────────────┘

Dirección de dependencia: SIEMPRE hacia adentro (→ domain/)
domain/ NO conoce nada de las capas externas.
```

---

## Estructura de Directorios Completa

```
src/app/
│
├── domain/                            # NÚCLEO — cero dependencias externas
│   ├── __init__.py
│   ├── entities/
│   │   ├── __init__.py
│   │   ├── customer.py                # Entidad Cliente
│   │   ├── order.py                   # Entidad Pedido
│   │   └── user.py                    # Entidad Usuario
│   └── ports/
│       ├── __init__.py
│       ├── customer_repository.py     # Protocol de repositorio clientes
│       ├── order_repository.py        # Protocol de repositorio pedidos
│       ├── user_repository.py         # Protocol de repositorio usuarios
│       ├── pdf_generator.py           # Protocol de generador PDF
│       └── sync_service.py            # Protocol del servicio de sincronización
│
├── application/                       # CASOS DE USO — solo depende de domain/
│   ├── __init__.py
│   └── use_cases/
│       ├── __init__.py
│       ├── orders/
│       │   ├── create_order.py
│       │   └── list_orders.py
│       ├── reports/
│       │   └── generate_report.py
│       └── users/
│           ├── create_user.py
│           └── authenticate_user.py
│
├── adapters/                          # IMPLEMENTACIONES — depende de domain/
│   ├── __init__.py
│   ├── ui/                            # Adaptador primario: PySide6
│   │   ├── __init__.py
│   │   ├── main_window.py
│   │   ├── widgets/
│   │   │   ├── orders_widget.py
│   │   │   └── report_preview_widget.py
│   │   └── dialogs/
│   │       └── user_dialog.py
│   ├── persistence/                   # Adaptador secundario: SQLite
│   │   ├── __init__.py
│   │   ├── sqlite_customer_repository.py
│   │   ├── sqlite_order_repository.py
│   │   └── sqlite_user_repository.py
│   ├── sync/                          # Adaptador secundario: Sync (QThread)
│   │   ├── __init__.py
│   │   └── sync_worker.py
│   └── pdf/                           # Adaptador secundario: PDF
│       ├── __init__.py
│       └── document_generator.py
│
└── infrastructure/                    # BOOTSTRAP Y CONFIG
    ├── __init__.py
    ├── main.py                        # Punto de entrada (Nuitka entry point)
    ├── app_container.py               # Contenedor de inyección de dependencias
    ├── database.py                    # Conexión SQLite + PRAGMAs + esquema
    └── config.py                      # Constantes UPPER_SNAKE_CASE
```

---

## Plantilla: Puerto (`Protocol`) {#puerto}

```python
# domain/ports/order_repository.py
"""
Puerto: contrato que todo repositorio de pedidos debe implementar.
Usar Protocol para tipado estructural (compatible con Nuitka).
"""

from __future__ import annotations
from typing import Protocol, runtime_checkable
from uuid import UUID

from domain.entities.order import Order


@runtime_checkable
class OrderRepository(Protocol):
    """Define el contrato de acceso a datos para pedidos."""

    def get_by_id(self, order_id: UUID) -> Order | None:
        """Retorna un pedido por su identificador."""
        ...

    def get_by_customer(self, customer_id: UUID) -> list[Order]:
        """Retorna todos los pedidos de un cliente."""
        ...

    def save(self, order: Order) -> None:
        """Persiste un pedido nuevo o actualiza uno existente."""
        ...

    def save_batch(self, orders: list[Order]) -> None:
        """Persiste múltiples pedidos en una sola transacción."""
        ...
```

---

## Plantilla: Entidad del Dominio {#entidad}

```python
# domain/entities/order.py
"""Entidad Order: sin dependencias externas."""

from __future__ import annotations
from dataclasses import dataclass, field
from uuid import UUID, uuid4


MIN_AMOUNT: float = 0.01


@dataclass(slots=True)
class Order:
    """
    Entidad de pedido del dominio.
    Usar slots=True para optimizar memoria con grandes volúmenes de instancias.
    """

    customer_id: UUID
    total_amount: float
    status: str = "PENDING"
    id: UUID = field(default_factory=uuid4)

    def __post_init__(self) -> None:
        """Validación en construcción — independiente de frameworks."""
        if self.total_amount < MIN_AMOUNT:
            raise ValueError(f"El monto {self.total_amount} debe ser >= {MIN_AMOUNT}.")
        if self.status not in ("PENDING", "PAID", "CANCELED"):
            raise ValueError(f"Estado inválido: {self.status}.")

    @property
    def is_paid(self) -> bool:
        return self.status == "PAID"
```

---

## Plantilla: Caso de Uso {#caso-de-uso}

```python
# application/use_cases/orders/create_order.py
"""Caso de uso: crear y persistir un pedido."""

from __future__ import annotations
from dataclasses import dataclass
from uuid import UUID

from domain.entities.order import Order
from domain.ports.order_repository import OrderRepository


@dataclass(frozen=True)
class CreateOrderRequest:
    """DTO de entrada inmutable."""
    customer_id: UUID
    total_amount: float


@dataclass(frozen=True)
class CreateOrderResponse:
    """DTO de salida."""
    success: bool
    order_id: UUID | None = None
    error_message: str | None = None


class CreateOrderUseCase:
    """Orquesta la creación de un pedido aplicando reglas de negocio."""

    def __init__(self, order_repo: OrderRepository) -> None:
        self._orders = order_repo

    def execute(self, request: CreateOrderRequest) -> CreateOrderResponse:
        try:
            order = Order(
                customer_id=request.customer_id,
                total_amount=request.total_amount,
            )
        except ValueError as exc:
            return CreateOrderResponse(success=False, error_message=str(exc))

        self._orders.save(order)
        return CreateOrderResponse(success=True, order_id=order.id)
```

---

## Plantilla: Contenedor de Dependencias {#di}

```python
# infrastructure/app_container.py
"""
Contenedor de inyección de dependencias manual.
Sin frameworks externos — compatible con Nuitka.
Este es el ÚNICO lugar donde las capas se conectan.
"""

from __future__ import annotations
import sqlite3

from adapters.persistence.sqlite_order_repository import SQLiteOrderRepository
from adapters.persistence.sqlite_user_repository import SQLiteUserRepository
from adapters.sync.sync_worker import SyncWorker
from adapters.pdf.document_generator import DocumentGenerator
from application.use_cases.orders.create_order import CreateOrderUseCase
from application.use_cases.orders.list_orders import ListOrdersUseCase
from infrastructure.database import get_connection


class AppContainer:
    """Instancia y cablea todos los objetos del sistema."""

    def __init__(self) -> None:
        self._db: sqlite3.Connection = get_connection()

        self._order_repo = SQLiteOrderRepository(self._db)
        self._user_repo = SQLiteUserRepository(self._db)
        self._pdf_generator = DocumentGenerator()

        self.create_order = CreateOrderUseCase(order_repo=self._order_repo)
        self.list_orders = ListOrdersUseCase(order_repo=self._order_repo)

        self._sync_worker = SyncWorker(self._db)

    def start_sync(self) -> None:
        self._sync_worker.start()

    def stop_sync(self) -> None:
        self._sync_worker.stop()
        self._sync_worker.quit()
        self._sync_worker.wait(5000)

    def close(self) -> None:
        self.stop_sync()
        self._db.close()
```

---

## Antipatrones — Lo Que NO Hacer

| ❌ Antipatrón | ✅ Solución correcta |
|---|---|
| Importar `PySide6` en `domain/` | La UI es un adaptador — va en `adapters/ui/` |
| Importar `sqlite3` en un Widget | SQLite va en `adapters/persistence/` |
| Lógica de negocio en el Widget | Crear caso de uso en `application/` |
| `sqlite3.connect()` en múltiples archivos | Una sola conexión desde `infrastructure/database.py` |
| Llamar APIs de red en el hilo principal | Siempre en `QThread` o `QThreadPool` |
| Usar `Any` en type hints del dominio | Usar tipos concretos o `Protocol` para Nuitka |
| `from adapters import *` en `domain/` | `domain/` nunca importa de `adapters/` |

---

## Checklist al Crear un Nuevo Módulo

- [ ] ¿La entidad está en `domain/entities/` sin imports externos?
- [ ] ¿El puerto está en `domain/ports/` como `Protocol`?
- [ ] ¿El caso de uso recibe los puertos por constructor (`__init__`)?
- [ ] ¿El adaptador SQLite implementa el `Protocol` del puerto?
- [ ] ¿El widget de PySide6 recibe el caso de uso inyectado — no crea la conexión SQLite?
- [ ] ¿El nuevo caso de uso está registrado en `AppContainer`?
- [ ] ¿Todos los métodos tienen type hints explícitos?
- [ ] ¿Las entidades usan `@dataclass(slots=True)`?

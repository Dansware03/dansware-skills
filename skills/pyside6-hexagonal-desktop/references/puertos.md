# Puertos y Protocols — Arquitectura Hexagonal

Los **puertos** son las interfaces del dominio. Definen *qué* se necesita sin decir *cómo* se implementa.
En Python 3.12+, usamos `typing.Protocol` para tipado estructural compatible con Nuitka.

---

## Por qué `Protocol` en vez de `ABC`

| Característica | `Protocol` | `ABC` |
|---|---|---|
| Tipado estructural (duck typing seguro) | ✅ Sí | ❌ No |
| Requiere heredar explícitamente | ❌ No | ✅ Sí |
| Compatible con Nuitka | ✅ Sí | ✅ Sí |
| Permite `@runtime_checkable` | ✅ Sí | N/A |
| Recomendado | ✅ **Usar Protocol** | Solo si se necesita herencia compartida |

---

## Reglas para Definir Puertos

1. **Siempre en `domain/ports/`** — nunca en `adapters/` ni `application/`
2. **Solo firmas de métodos** — sin implementación (cuerpo `...`)
3. **Usar `@runtime_checkable`** — permite `isinstance()` para validación en tests
4. **Type hints completos** — todos los parámetros y retornos tipados
5. **Nombres en PascalCase** — `CustomerRepository`, `PDFGenerator`
6. **Un archivo por puerto** — `customer_repository.py`, `pdf_generator.py`

---

## Ejemplos de Puertos

### `CustomerRepository`

```python
# domain/ports/customer_repository.py
from __future__ import annotations
from typing import Protocol, runtime_checkable
from uuid import UUID
from domain.entities.customer import Customer


@runtime_checkable
class CustomerRepository(Protocol):
    def get_by_id(self, customer_id: UUID) -> Customer | None: ...
    def get_all_active(self) -> list[Customer]: ...
    def save(self, customer: Customer) -> None: ...
    def delete(self, customer_id: UUID) -> None: ...
```

### `OrderRepository`

```python
# domain/ports/order_repository.py
from __future__ import annotations
from typing import Protocol, runtime_checkable
from uuid import UUID
from domain.entities.order import Order


@runtime_checkable
class OrderRepository(Protocol):
    def get_by_id(self, order_id: UUID) -> Order | None: ...
    def get_by_customer(self, customer_id: UUID) -> list[Order]: ...
    def save(self, order: Order) -> None: ...
    def save_batch(self, orders: list[Order]) -> None: ...
```

### `PDFGenerator`

```python
# domain/ports/pdf_generator.py
from __future__ import annotations
from pathlib import Path
from typing import Protocol, runtime_checkable
from uuid import UUID


@runtime_checkable
class PDFGenerator(Protocol):
    def generate_document(
        self, template_name: str, context: dict[str, object], output_path: Path
    ) -> bool: ...
    def generate_order_invoice(self, order_id: UUID, output_path: Path) -> bool: ...
```

---

## Verificación de Conformidad con `Protocol`

```python
# tests/domain/test_ports_conformity.py
"""
Verifica que los adaptadores implementen correctamente los puertos.
Compatible con pytest — no requiere PySide6.
"""

from __future__ import annotations
import sqlite3

from domain.ports.order_repository import OrderRepository
from adapters.persistence.sqlite_order_repository import SQLiteOrderRepository


def test_sqlite_order_repo_conforms_to_port() -> None:
    """Verifica que SQLiteOrderRepository implementa el Protocol OrderRepository."""
    conn = sqlite3.connect(":memory:")
    repo = SQLiteOrderRepository(conn)
    assert isinstance(repo, OrderRepository), (
        "SQLiteOrderRepository no implementa todas las firmas de OrderRepository"
    )
```

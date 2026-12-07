# Inyección de Dependencias Manual — Desktop PySide6

Sin frameworks de DI externos. En aplicaciones desktop con Python y Nuitka, la inyección de dependencias se hace **manualmente** mediante constructor injection.

---

## El Patrón: Constructor Injection

Cada clase recibe sus dependencias por su `__init__`. Sin `ServiceLocator` global.

```
AppContainer            ← único lugar de "cableado"
    ↓ instancia
SQLiteOrderRepo    →  implementa →  OrderRepository (Port)
    ↓ inyecta en
CreateOrderUseCase      ← solo conoce el Port, no la implementación
    ↓ inyecta en
OrderFormWidget         ← solo conoce el UseCase
```

---

## Reglas del AppContainer

1. **Un solo AppContainer** por proceso — creado en `main.py`
2. **Nunca instanciar repositorios ni casos de uso fuera del Container**
3. **Los Widgets reciben los UseCases, no el Container completo**
4. **El Container gestiona el ciclo de vida** (arranque y cierre)

---

## Inyección en Widgets PySide6

```python
# infrastructure/main.py
from __future__ import annotations
import sys
from PySide6.QtWidgets import QApplication
from infrastructure.app_container import AppContainer
from adapters.ui.main_window import MainWindow


def main() -> None:
    """Punto de entrada. Nuitka compila desde aquí."""
    app = QApplication(sys.argv)

    container = AppContainer()

    window = MainWindow(
        create_order=container.create_order,
        list_orders=container.list_orders,
    )

    container.start_sync()
    app.aboutToQuit.connect(container.close)

    window.show()
    sys.exit(app.exec())


if __name__ == "__main__":
    main()
```

---

## Repositorio en Memoria para Tests

```python
# tests/fakes/in_memory_order_repository.py
"""
Implementación fake de OrderRepository para tests unitarios.
No requiere SQLite ni archivos — todo en memoria.
"""

from __future__ import annotations
from uuid import UUID
from domain.entities.order import Order


class InMemoryOrderRepository:
    """Implementa OrderRepository sin base de datos — para tests."""

    def __init__(self) -> None:
        self._store: dict[UUID, Order] = {}

    def get_by_id(self, order_id: UUID) -> Order | None:
        return self._store.get(order_id)

    def get_by_customer(self, customer_id: UUID) -> list[Order]:
        return [o for o in self._store.values() if o.customer_id == customer_id]

    def save(self, order: Order) -> None:
        self._store[order.id] = order

    def save_batch(self, orders: list[Order]) -> None:
        for order in orders:
            self._store[order.id] = order
```

---

## Cuándo Usar Repositorio en Memoria vs SQLite

| Situación | Repositorio a Usar |
|---|---|
| Tests unitarios de casos de uso | `InMemory*Repository` |
| Tests de integración con BD | SQLite en `:memory:` |
| Tests de UI (widgets) | Mock o `InMemory*Repository` |
| Producción | `SQLite*Repository` con archivo real |
| Modo demo/presentación | `InMemory*Repository` precargado |

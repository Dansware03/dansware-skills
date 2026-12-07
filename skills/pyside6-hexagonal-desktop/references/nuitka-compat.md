# Compatibilidad Nuitka — Python 3.12–3.14+ Desktop PySide6

Nuitka compila Python a C y luego a un ejecutable nativo para Windows 10/11 (así como Linux y macOS).
Esta guía documenta las restricciones y los patrones que garantizan una compilación exitosa.

> **Nota crítica de compilador en Windows (Python 3.13+):** Para Python 3.13, 3.14 y 3.15 en Windows, **MinGW64 no está soportado** por cambios internos en CPython. Usa **MSVC (Visual Studio 2022+)** o **Zig (`--zig`)** como compilador C.

---

## Comando de Compilación

```batch
:: compile_app.bat
:: Ejecutar desde la raíz del proyecto

python -m nuitka ^
    --standalone ^
    --windows-console-mode=disable ^
    --enable-plugin=pyside6 ^
    --include-data-dir=assets=assets ^
    --include-data-files=infrastructure/schema.sql=infrastructure/schema.sql ^
    --windows-icon-from-ico=assets/icon.ico ^
    --company-name="MyOrganization" ^
    --product-name="DesktopApp" ^
    --file-version=1.0.0.0 ^
    --output-dir=dist ^
    --output-filename=DesktopApp ^
    --assume-yes-for-downloads ^
    infrastructure/main.py
```

---

## ✅ Patrones Seguros para Nuitka

### 1. Type Hints y `from __future__ import annotations`

```python
from __future__ import annotations
from uuid import UUID

def get_by_id(self, order_id: UUID) -> Order | None: ...
```

### 2. Importaciones Estáticas

```python
from adapters.persistence.sqlite_order_repository import SQLiteOrderRepository
from PySide6.QtWidgets import QWidget
```

### 3. `@dataclass(slots=True)` para Entidades

```python
from dataclasses import dataclass

@dataclass(slots=True)
class Order:
    customer_id: str
    total: float
```

### 4. Constantes de Módulo Tipadas

```python
DB_PATH: str = "app_local.db"
MAX_RETRY_COUNT: int = 3
POLL_INTERVAL_MS: int = 5000
```

### 5. `Protocol` con `runtime_checkable`

```python
from typing import Protocol, runtime_checkable

@runtime_checkable
class OrderRepository(Protocol):
    def save(self, order: Order) -> None: ...
```

---

## ❌ Patrones Problemáticos para Nuitka

### 1. Importaciones Dinámicas con Strings

```python
# ❌ INCORRECTO — Nuitka no puede rastrear esto en tiempo de compilación
import importlib
mod = importlib.import_module("sqlite3")

# ✅ CORRECTO
import sqlite3
```

### 2. `exec()` con Código Python

```python
# ❌ INCORRECTO
exec("class DynamicModel: pass")

# ✅ CORRECTO — definir la clase estáticamente
class OrderModel:
    pass
```

### 3. `__qualname__` en Decoradores de Registro Dinámico

Evitar frameworks de DI basados en decoradores que inspeccionan `__qualname__` o metaclases en runtime; usar registro manual en `AppContainer`.

### 4. Archivos de Datos Embebidos

```python
# ❌ INCORRECTO — path relativo no funciona en el ejecutable compilado
schema_path = Path("schema.sql")

# ✅ CORRECTO — resolver relativo a __file__
from pathlib import Path

def get_resource_path(relative_path: str) -> Path:
    """Retorna la ruta correcta tanto en desarrollo como compilado con Nuitka."""
    base = Path(__file__).resolve().parent.parent
    return base / relative_path
```

### 5. `typing.get_type_hints()` en Runtime

```python
# ❌ PROBLEMÁTICO — evitar en código de producción compilado
# ✅ CORRECTO — usar isinstance() con @runtime_checkable Protocol
assert isinstance(repo, OrderRepository)
```

---

## Dependencias de Python a Incluir Explícitamente

```batch
:: Si usa reportlab
--include-module=reportlab.pdfgen ^
--include-module=reportlab.platypus ^
--include-module=reportlab.lib ^

:: Si usa docxtpl / docx2pdf en Windows
--include-module=docxtpl ^
--include-module=docx2pdf ^
--include-package=docx ^
--include-module=win32com.client ^

:: Si usa qasync (opcional)
--include-module=qasync ^
```

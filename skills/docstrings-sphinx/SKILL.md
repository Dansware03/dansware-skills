---
name: docstrings-sphinx
description: Genera, actualiza y audita docstrings en formato Sphinx (reST) para funciones, métodos, clases y módulos de Python. Asegura el cumplimiento de los estándares de Sphinx (autodoc, napoleon, sphinx-autodoc-typehints) para la correcta autogeneración de documentación técnica. Usar al documentar código Python o auditar docstrings existentes.
---

# Documentación de Código con Sphinx en Python

Esta habilidad proporciona directrices y estándares para documentar código Python en formato Sphinx (reStructuredText / reST). Debe usarse al crear, actualizar o auditar funciones, métodos, clases y módulos para asegurar que la documentación pueda generarse automáticamente sin errores con Sphinx 8/9+.

---

## Estructura Estándar de Docstrings para Sphinx

### 1. Módulos (`__init__.py` o archivos `.py`)
Deben incluir un docstring al inicio del archivo que resuma su propósito y los componentes principales.

```python
"""
Módulo de gestión de pedidos.

Este módulo contiene el servicio principal que conecta la capa de entrada
con los casos de uso y repositorios correspondientes.
"""
```

### 2. Clases
Deben describir su propósito general, atributos (`:ivar:`) y ejemplos de uso si aplica.

```python
class OrderService:
    """
    Servicio para la gestión del ciclo de vida de pedidos.

    Orquesta la validación de inventario, el cálculo de totales y la
    persistencia mediante los puertos del dominio.

    :ivar repo: Repositorio de persistencia de pedidos.
    :type repo: OrderRepository
    :ivar notifier: Servicio de notificaciones al cliente.
    :type notifier: NotificationPort
    """
```

### 3. Funciones y Métodos
Deben documentar parámetros (`:param`), valores retornados (`:return`) y excepciones (`:raises`). Con Sphinx moderno (`autodoc_typehints = 'description'` o `sphinx-autodoc-typehints`), los `:type` y `:rtype` pueden inferirse directamente de los type hints de Python 3.12+, o incluirse explícitamente cuando el proyecto requiera reST clásico completo.

```python
def process_order(self, order_id: str, priority: int, notify: bool = True) -> bool:
    """
    Procesa y confirma un pedido pendiente.

    Valida la disponibilidad de los artículos y actualiza el estado del pedido
    en el repositorio.

    :param order_id: Identificador único del pedido.
    :type order_id: str
    :param priority: Nivel de prioridad del envío (1 a 5).
    :type priority: int
    :param notify: Indica si se debe notificar al cliente al finalizar.
    :type notify: bool
    :return: ``True`` si la operación fue exitosa, ``False`` en caso contrario.
    :rtype: bool
    :raises ValueError: Si ``priority`` está fuera del rango permitido.
    """
```

---

## Configuración Recomendada en Sphinx (`conf.py`)

Para integrar type hints modernos (`X | None`, `list[str]`, `from __future__ import annotations`) sin duplicar tipos manualmente:

```python
extensions = [
    "sphinx.ext.autodoc",
    "sphinx.ext.napoleon",
    "sphinx_autodoc_typehints",  # Opcional: mejora genéricos, TYPE_CHECKING y cross-links
]

autodoc_typehints = "description"
autodoc_typehints_format = "short"
```

---

## Instrucciones Paso a Paso para Auditar y Modificar

### Paso 1: Identificar archivos sin documentar
Auditar los archivos del proyecto (`src/` o paquetes principales) para identificar clases, métodos y funciones públicas que carezcan de docstring o tengan un formato inconsistente.

### Paso 2: Aplicar el formato Sphinx reST
Escribir el docstring utilizando la sintaxis de campos Sphinx:
- Usar triple comilla doble `"""`.
- Escribir una primera línea breve en modo imperativo o descriptivo, seguida de una línea en blanco antes de la descripción detallada.
- Listar los parámetros usando `:param nombre: descripción` (y `:type nombre: tipo` si el proyecto no usa `autodoc_typehints = "description"`).
- Listar el retorno con `:return: descripción` (y `:rtype: tipo` si aplica).
- Listar excepciones con `:raises Excepcion: condición`.

### Paso 3: Validar coherencia de tipos y nombres
Asegurar que los parámetros y tipos documentados coincidan exactamente con la firma y los type hints modernos de Python (`list[str]`, `int | None`, `dict[str, Any]`).

---

## Casos Extremos y Reglas Especiales

- **Métodos simples o propiedades triviales**: Si el método es trivial (ej. `return self._id`), un docstring de una sola línea es suficiente: `"""Devuelve el identificador único del objeto."""`.
- **Callbacks / Slots de eventos (UI o async)**: Documentar qué señal o evento los dispara y qué parámetros reciben.
- **Tipado moderno (Python 3.10–3.15)**: Preferir sintaxis nativa (`list[str]`, `int | None`, `dict[str, Any]`) en lugar de `typing.List`, `typing.Optional` o `typing.Dict`, manteniendo coherencia entre firma y docstring.

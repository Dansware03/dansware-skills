---
name: pdf-generation-python
description: Motor de plantillas dinámicas para generación de documentos PDF en Python (3.12–3.14+). Usa docxtpl (Jinja2 + Word .docx) para inyectar datos en plantillas editables por el usuario, y docx2pdf (Windows/macOS con Word) o LibreOffice headless (multiplataforma) para convertir a PDF. Usar cuando se necesite generar constancias, facturas, certificados, reportes o contratos en PDF sin codificar el diseño en Python.
license: MIT
metadata:
  autor: Dansware
  version: "1.1.0"
  etiquetas:
    [
      pdf,
      docxtpl,
      docx2pdf,
      jinja2,
      plantillas,
      word,
      documentos,
      python,
      windows,
      nuitka,
    ]
compatibility: Python 3.12+ (3.13 / 3.14) · docxtpl 1.x · docx2pdf 0.1.x · python-pptx 1.x · Compatible con Nuitka
---

# Motor de Plantillas Dinámicas — Generación de PDF en Python

## El Problema de Diseño que Resuelve Esta Skill

Cuando una organización maneja documentos institucionales o comerciales en Word/PowerPoint cuyo diseño cambia con frecuencia:

- ❌ **Enfoque rígido:** Codificar las coordenadas y estilos de cada documento en Python (ReportLab). Cada cambio visual requiere modificar código y redistribuir la app.
- ✅ **Enfoque basado en plantillas:** El archivo `.docx` es la vista. El usuario final mantiene las plantillas con etiquetas Jinja2 en Word, y el código Python solo inyecta los datos y exporta a PDF.

---

## Stack de Librerías

```toml
# pyproject.toml
dependencies = [
    "docxtpl>=1.0.0",       # Motor de plantillas Jinja2 sobre archivos .docx
    "docx2pdf>=0.1.8",      # Conversión .docx -> .pdf usando Word (Windows/macOS)
    "python-pptx>=1.0.2",   # Opcional: para plantillas .pptx existentes
]
```

```bash
uv add docxtpl docx2pdf python-pptx
```

| Librería | Propósito | Ventaja |
|---|---|---|
| `docxtpl` | Inyecta datos en `.docx` con sintaxis Jinja2 | El usuario edita la plantilla directamente en Word |
| `docx2pdf` | Convierte `.docx` a `.pdf` vía Word COM / AppleScript | Preserva el diseño exacto, fuentes, tablas e imágenes |
| `python-pptx` | Manipula archivos `.pptx` | Para certificados heredados que no se migren a `.docx` |

> **Nota multiplataforma:** `docx2pdf` requiere Microsoft Word instalado en Windows o macOS. En servidores Linux o equipos sin Office, reemplaza `convert()` por `soffice --headless --convert-to pdf <archivo.docx> --outdir <dir>` (LibreOffice).

---

## Arquitectura Hexagonal para Generación de Documentos

```
domain/ports/document_generator.py      ← Puerto (Protocol)
    ↑ implementa
adapters/documents/word_adapter.py      ← Adaptador (docxtpl + docx2pdf)
    ↑ inyectado en
application/use_cases/documents/        ← Casos de uso
    ├── generate_certificate.py
    └── generate_invoice.py
```

### Puerto (Domain Port)

```python
# domain/ports/document_generator.py
"""Puerto del generador de documentos — independiente de la implementación."""

from __future__ import annotations
from pathlib import Path
from typing import Protocol, runtime_checkable
from uuid import UUID


@runtime_checkable
class DocumentGeneratorPort(Protocol):
    """Contrato para la generación de documentos PDF desde plantillas."""

    def generate_document(
        self, template_name: str, context: dict[str, object], output_path: Path
    ) -> bool:
        """Renderiza una plantilla con el contexto dado y la exporta a PDF."""
        ...

    def generate_order_invoice(self, order_id: UUID, output_path: Path) -> bool:
        """Genera la factura o comprobante en PDF para un pedido."""
        ...
```

---

## Sintaxis de Plantillas Word (Jinja2)

El usuario crea el documento en Word normalmente y coloca etiquetas Jinja2 en los lugares dinámicos:

### Variables y condicionales

```jinja2
{{ customer_name }}
{{ document_number }}
{{ issue_date }}

{% if status == 'APPROVED' %}Aprobado{% else %}Pendiente{% endif %}
```

### Bucles para tablas

```jinja2
{% for item in items %}
{{ item.name }}    {{ item.quantity }}    {{ item.total }}
{% endfor %}
```

---

## Flujo Completo: `docxtpl` + `docx2pdf`

```python
# adapters/documents/word_adapter.py
"""
Adaptador de generación de documentos usando plantillas Word.
Implementa DocumentGeneratorPort usando docxtpl y docx2pdf.
Compatible con Nuitka: imports estáticos, sin lógica de importación dinámica.
"""

from __future__ import annotations
import tempfile
from pathlib import Path
from uuid import UUID

from docxtpl import DocxTemplate
from docx2pdf import convert


class WordTemplateAdapter:
    """Genera documentos PDF a partir de plantillas .docx con Jinja2."""

    def __init__(self, templates_dir: Path) -> None:
        self._templates_dir = templates_dir

    def generate_document(
        self, template_name: str, context: dict[str, object], output_path: Path
    ) -> bool:
        template_path = self._templates_dir / template_name
        if not template_path.exists():
            raise FileNotFoundError(
                f"Plantilla no encontrada: {template_path}. "
                "Verifique el directorio de plantillas."
            )

        output_path.parent.mkdir(parents=True, exist_ok=True)

        with tempfile.TemporaryDirectory() as tmp_dir:
            tmp_docx = Path(tmp_dir) / "rendered.docx"

            doc = DocxTemplate(str(template_path))
            doc.render(context)
            doc.save(str(tmp_docx))

            # En Windows/macOS usa Word COM; en Linux usar LibreOffice headless
            convert(str(tmp_docx), str(output_path))

        return output_path.exists()

    def generate_order_invoice(self, order_id: UUID, output_path: Path) -> bool:
        context: dict[str, object] = {
            "order_id": str(order_id),
            # Obtener datos reales desde repositorio o consulta SQLite
        }
        return self.generate_document("invoice_template.docx", context, output_path)
```

---

## Gestión de Plantillas en UI (PySide6)

Almacena las plantillas editables en el directorio de datos del usuario (por ejemplo `%APPDATA%\<AppName>\templates\` en Windows) para que puedan actualizarse sin permisos de administrador ni recompilar el binario:

```python
# adapters/ui/template_manager_dialog.py
from __future__ import annotations
from pathlib import Path
import shutil

from PySide6.QtWidgets import (
    QDialog, QVBoxLayout, QHBoxLayout, QLabel, QPushButton,
    QListWidget, QFileDialog, QMessageBox,
)


class TemplateManagerDialog(QDialog):
    """Permite al usuario cargar o reemplazar plantillas .docx."""

    TEMPLATE_TYPES: list[str] = [
        "invoice_template.docx",
        "certificate_template.docx",
        "summary_report.docx",
    ]

    def __init__(self, templates_dir: Path, parent=None) -> None:
        super().__init__(parent)
        self._templates_dir = templates_dir
        self._templates_dir.mkdir(parents=True, exist_ok=True)
        self.setWindowTitle("Gestión de Plantillas")
        self.setMinimumSize(560, 380)
        self._setup_ui()

    def _setup_ui(self) -> None:
        layout = QVBoxLayout(self)
        layout.addWidget(QLabel("Seleccione una plantilla para cargarla o reemplazarla:"))

        self._list = QListWidget()
        self._refresh_list()
        layout.addWidget(self._list)

        buttons = QHBoxLayout()
        btn_load = QPushButton("Cargar Plantilla...")
        btn_load.clicked.connect(self._load_template)
        buttons.addWidget(btn_load)
        layout.addLayout(buttons)

    def _refresh_list(self) -> None:
        self._list.clear()
        for name in self.TEMPLATE_TYPES:
            exists = (self._templates_dir / name).exists()
            status = "✅" if exists else "❌ No cargada"
            self._list.addItem(f"{status}  {name}")

    def _load_template(self) -> None:
        current = self._list.currentItem()
        if not current:
            QMessageBox.warning(self, "Selección requerida", "Seleccione un tipo de plantilla.")
            return

        file_path, _ = QFileDialog.getOpenFileName(
            self, "Seleccionar Plantilla Word", str(Path.home()), "Documentos Word (*.docx)"
        )
        if not file_path:
            return

        target_name = current.text().split("  ")[-1]
        shutil.copy2(file_path, self._templates_dir / target_name)
        self._refresh_list()
        QMessageBox.information(self, "Listo", f"Plantilla '{target_name}' actualizada.")
```

---

## Compatibilidad con Nuitka

Para que `docxtpl` y `docx2pdf` funcionen en un ejecutable compilado con Nuitka en Windows:

```batch
--include-module=docxtpl ^
--include-module=docx2pdf ^
--include-module=docx ^
--include-module=jinja2 ^
--include-module=lxml ^
--include-module=lxml.etree ^
--include-package=docx ^
--include-module=win32com.client ^
--include-module=pywintypes ^
--include-data-dir=assets\templates=templates
```

> **`docx2pdf` en Nuitka:** Depende de automatización COM (`win32com`) y Microsoft Word instalado en el equipo destino. Si no hay Office, usa LibreOffice headless o generación directa con `weasyprint` / `reportlab`.

---

## Checklist antes de Generar un Documento

- [ ] ¿La plantilla `.docx` existe en el directorio configurado?
- [ ] ¿Las etiquetas `{{ }}` en Word coinciden con las claves del diccionario de contexto?
- [ ] ¿El directorio padre de `output_path` existe o se crea con `mkdir(parents=True, exist_ok=True)`?
- [ ] ¿Microsoft Word (o LibreOffice) está disponible en el entorno destino?
- [ ] ¿Se captura `FileNotFoundError` para mostrar un mensaje claro al usuario?

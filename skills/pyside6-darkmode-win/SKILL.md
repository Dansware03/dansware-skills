---
name: pyside6-darkmode-win
description: Guía experta para implementar Modo Oscuro y Claro en PySide6 (Qt 6.5–6.12) con soporte nativo para Windows 10 y Windows 11, detección de colorScheme(), estilo windows11 y efecto Mica.
---

# Desarrollo de UI con PySide6 y Soporte de Tema Oscuro en Windows

Esta habilidad te proporciona las reglas y conocimientos necesarios para construir interfaces gráficas (UI) en PySide6 que se integren correctamente con el tema del sistema operativo, respetando las marcadas diferencias arquitectónicas entre Windows 10 y Windows 11.

## Detección del Tema del Sistema (Qt 6.5+)

A partir de Qt 6.5, la forma oficial y multiplataforma de detectar si el usuario tiene configurado el modo oscuro es:

```python
from PySide6.QtGui import QGuiApplication
from PySide6.QtCore import Qt

def is_dark_mode() -> bool:
    scheme = QGuiApplication.styleHints().colorScheme()
    return scheme == Qt.ColorScheme.Dark
```

> **Qt 6.8+:** También puedes forzar el esquema de color manualmente sin reiniciar la app usando `QGuiApplication.styleHints().setColorScheme(Qt.ColorScheme.Dark)` (o `Light` / `Unknown` para seguir al sistema).

### Fallback para Versiones Antiguas (Windows)
Si necesitas dar soporte a versiones anteriores a Qt 6.5 en Windows, debes leer el registro:
`HKCU\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize\AppsUseLightTheme` (0 = Oscuro, 1 = Claro).

## Diferencias Críticas: Windows 10 vs Windows 11

Windows 11 introduce nuevos paradigmas de diseño (como el material Mica y esquinas redondeadas nativas) que Windows 10 no posee. En PySide6, debes manejar esto explícitamente para lograr resultados profesionales.

### 1. Implementación en Windows 10

Windows 10 no soporta materiales avanzados como Mica. Para asegurar que tu UI en PySide6 luzca bien en modo oscuro en Win10, debes forzar el estilo "Fusion", ya que el estilo nativo de Windows (windowsvista) puede presentar inconsistencias de color severas en modo oscuro.

**Reglas para Windows 10:**
- Configura la aplicación para usar el estilo Fusion: `app.setStyle("Fusion")`.
- De ser necesario, genera una `QPalette` manualmente con tonos oscuros (fondo `#121212`, texto `#FFFFFF`, etc.) y aplícala a la aplicación globalmente con `app.setPalette()`.
- Puedes confiar plenamente en QSS (Qt Style Sheets) para definir estilos absolutos sin temor a romper el renderizado del sistema.

### 2. Implementación en Windows 11

Windows 11 ofrece mejor soporte nativo. A partir de Qt 6.6, PySide6 soporta el estilo `windows11`, el cual hereda automáticamente el modo oscuro y esquinas redondeadas.

**Reglas para Windows 11:**
- NO fuerces el estilo Fusion a menos que sea estrictamente necesario. Permite que el estilo nativo (`windows11`) se encargue de los controles.
- **Efecto Mica (Backdrop):** Para lograr una interfaz moderna y traslúcida (Mica), debes usar `ctypes` para invocar la API de Windows `DwmSetWindowAttribute`.

#### Código de Ejemplo para Activar Mica en Windows 11:
```python
import ctypes
from PySide6.QtWidgets import QMainWindow
from PySide6.QtCore import Qt

class MainWindow(QMainWindow):
    def __init__(self) -> None:
        super().__init__()
        # ... configuración ...
        self.setAttribute(Qt.WidgetAttribute.WA_TranslucentBackground)
        self.apply_mica_effect()

    def apply_mica_effect(self) -> None:
        # Constantes de DWM
        DWMWA_SYSTEMBACKDROP_TYPE = 38
        DWMSBT_MAINWINDOW = 2 # Efecto Mica
        
        hwnd = int(self.winId())
        backdrop_type = ctypes.c_int(DWMSBT_MAINWINDOW)
        
        try:
            # Invocar dwmapi.dll para inyectar Mica
            ctypes.windll.dwmapi.DwmSetWindowAttribute(
                hwnd, 
                DWMWA_SYSTEMBACKDROP_TYPE, 
                ctypes.byref(backdrop_type), 
                ctypes.sizeof(backdrop_type)
            )
            
            # Forzar barra de título oscura si estamos en modo oscuro
            if is_dark_mode():
                DWMWA_USE_IMMERSIVE_DARK_MODE = 20
                dark_mode = ctypes.c_int(1)
                ctypes.windll.dwmapi.DwmSetWindowAttribute(
                    hwnd, 
                    DWMWA_USE_IMMERSIVE_DARK_MODE, 
                    ctypes.byref(dark_mode), 
                    ctypes.sizeof(dark_mode)
                )
        except Exception as e:
            print(f"Mica no soportado o error de API: {e}")
```

## Buenas Prácticas Generales para la UI

1. **Uso de Design Tokens:** Nunca "hardcodees" colores (`#FFFFFF` o `black`) en tu QSS o código. Centraliza los colores en un `ThemeManager` que responda a `is_dark_mode()` devolviendo la paleta correspondiente.
2. **Reinicio de Estilos Dinámicos:** Cuando `QGuiApplication.styleHints().colorSchemeChanged` emita una señal, vuelve a calcular la paleta de colores y reaplica el `setStyleSheet()` de la aplicación global para un cambio en tiempo real.
3. **Imágenes Vectoriales (SVG):** Siempre utiliza archivos SVG en lugar de PNG para íconos. Inyecta el color dinámicamente en el atributo `fill` del SVG usando el `ThemeManager` antes de renderizarlo con `QSvgRenderer`.

---
**Nota al Agente:** Al desarrollar en proyectos PySide6 en entorno Windows, SIEMPRE pregunta o infiere la versión de Qt que se está utilizando, ya que las capacidades de `styleHints()` y estilos nativos `windows11` dependen estrictamente de estar en la rama Qt 6.5 o superior.

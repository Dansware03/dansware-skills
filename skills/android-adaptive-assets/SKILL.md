---
name: android-adaptive-assets
description: >
  Guía completa y especificación oficial de assets gráficos, drawables, mipmaps y
  recursos visuales para aplicaciones Android multi-cliente y multi-dispositivo
  (Android Mobile, Android TV, Wear OS, Android Auto y Google Play Store). Incluye
  dimensiones exactas en px/dp, zonas seguras, estructura de carpetas por flavor y
  scripts de auditoría en Python.
---

# Skill: android-adaptive-assets

Esta skill documenta las especificaciones exactas de Google Android para todos los recursos visuales, drawables, mipmaps y gráficos de tienda, estructurados por módulos (`app`, `app-tv`, `app-wear`, `app-auto`) y variantes de cliente/flavor (`productFlavors`).

---

## 1. Especificaciones Oficiales de Google Android (Mobile & Tablet)

### 1.1 Íconos Adaptativos (Adaptive Icons - Android 8.0+ / API 26+)
Los íconos adaptativos constan de dos capas separadas: **Foreground (Primer plano)** y **Background (Fondo)**, más una capa opcional **Monochrome (Monocromática)** para Android 13+.

* **Dimensiones base de capa:** 108 dp × 108 dp.
* **Zona Segura (Safe Zone / Viewport visible):** Círculo central de **66 dp** de diámetro (ningún elemento crítico fuera de los 66 dp centrales para evitar recortes en círculos, squircle o cuadrados redondeados).
* **Definición XML:** `res/mipmap-anydpi-v26/ic_launcher.xml` e `ic_launcher_round.xml`.

| Densidad | Factor | Tamaño de Capa (px) | Diámetro Zona Segura (px) | Carpeta de Destino |
|---|---|---|---|---|
| **mdpi** | 1.0x | 108 × 108 px | 66 px | `res/mipmap-mdpi/` |
| **hdpi** | 1.5x | 162 × 162 px | 99 px | `res/mipmap-hdpi/` |
| **xhdpi** | 2.0x | 216 × 216 px | 132 px | `res/mipmap-xhdpi/` |
| **xxhdpi** | 3.0x | 324 × 324 px | 198 px | `res/mipmap-xxhdpi/` |
| **xxxhdpi**| 4.0x | 432 × 432 px | 264 px | `res/mipmap-xxxhdpi/` |

---

### 1.2 Íconos Heredados (Legacy Icons - Pre-Oreo / Android 7.1 e inferiores)
Se usan como fallback para launchers que no soportan Adaptive Icons (`ic_launcher.png` e `ic_launcher_round.png`). Base: 48 dp × 48 dp.

| Densidad | Factor | Tamaño Icono Cuadrado / Redondo (px) | Carpeta de Destino |
|---|---|---|---|
| **mdpi** | 1.0x | 48 × 48 px | `res/mipmap-mdpi/` |
| **hdpi** | 1.5x | 72 × 72 px | `res/mipmap-hdpi/` |
| **xhdpi** | 2.0x | 96 × 96 px | `res/mipmap-xhdpi/` |
| **xxhdpi** | 3.0x | 144 × 144 px | `res/mipmap-xxhdpi/` |
| **xxxhdpi**| 4.0x | 192 × 192 px | `res/mipmap-xxxhdpi/` |

---

### 1.3 Íconos Temáticos / Monocromáticos (Material You - Android 13+ / API 33+)
Permite que el launcher aplique el color dinámico del sistema al ícono.
* **Archivo:** `ic_launcher_monochrome.xml` (VectorDrawable) o bitmap monocromático.
* **Requisito de diseño:** Gráfico plano en blanco puro (`#FFFFFF`) sobre fondo 100% transparente con silueta limpia, contenido dentro de la zona segura de 66 dp.

---

### 1.4 Ícono de Notificación en Barra de Estado (`ic_notification`)
* **Requisito obligatorio de Android 5.0+ (API 21+):** Monocromático blanco sobre fondo transparente con canal alfa (sin degradados ni colores).
* **Dimensiones base:** 24 dp × 24 dp (área de contenido recomendada 22 dp).

| Densidad | Tamaño (px) | Carpeta de Destino |
|---|---|---|
| **Vector** | 24 × 24 dp | `res/drawable/ic_notification.xml` (Recomendado) |
| **mdpi** | 24 × 24 px | `res/drawable-mdpi/ic_notification.png` |
| **hdpi** | 36 × 36 px | `res/drawable-hdpi/ic_notification.png` |
| **xhdpi** | 48 × 48 px | `res/drawable-xhdpi/ic_notification.png` |
| **xxhdpi** | 72 × 72 px | `res/drawable-xxhdpi/ic_notification.png` |
| **xxxhdpi**| 96 × 96 px | `res/drawable-xxxhdpi/ic_notification.png` |

---

### 1.5 Android 12+ SplashScreen API (`windowSplashScreenAnimatedIcon`)
* **Sin fondo de ícono (Icon only):** 288 dp × 288 dp (zona segura circular de 192 dp).
* **Con fondo de ícono:** 240 dp × 240 dp (zona segura circular de 160 dp).
* **Imagen de marca inferior (Branding image opcional):** 200 dp × 80 dp.

---

## 2. Especificaciones de Módulos Satélite

### 2.1 Android TV & Google TV (`app-tv`)

Android TV y Google TV exigen simultáneamente un **Banner Panorámico (16:9)** para el launcher clásico / Leanback y un **Ícono Cuadrado (1:1)** para la fila "Tus Apps" de Google TV, más íconos de canales de recomendación (`TvContractCompat` / Preview Channels).

#### A. Leanback App Banner (`android:banner`) — Proporción 16:9
* **Propósito:** Representación visual de la app en la fila principal del launcher de Android TV.
* **Requisitos obligatorios de Google Play TV:**
  1. **Texto identificativo:** Debe contener obligatoriamente el nombre de la emisora/app legible integrado en la imagen.
  2. **Fondo opaco:** El banner **no debe ser transparente** (debe tener un color de fondo sólido o textura).
  3. **Sin esquinas redondeadas manuales:** El sistema operativo aplica automáticamente el radio de esquina.
* **Ubicación recomendada:** `app-tv/src/<flavor>/res/mipmap-xhdpi/ic_banner.png` y `drawable-xhdpi/ic_banner.png`.

| Densidad | Factor | Tamaño Banner (px) | Carpeta de Destino |
|---|---|---|---|
| **mdpi** | 1.0x | 160 × 90 px | `res/mipmap-mdpi/ic_banner.png` |
| **hdpi** | 1.5x | 240 × 135 px | `res/mipmap-hdpi/ic_banner.png` |
| **xhdpi** (Estándar Base) | 2.0x | **320 × 180 px** | `res/mipmap-xhdpi/ic_banner.png` |
| **xxhdpi** | 3.0x | 480 × 270 px | `res/mipmap-xxhdpi/ic_banner.png` |
| **xxxhdpi** | 4.0x | 640 × 360 px | `res/mipmap-xxxhdpi/ic_banner.png` |

#### B. Ícono Cuadrado de App (Google TV — 1:1) — `android:icon`
* Google TV muestra los íconos de aplicaciones en formato circular/adaptativo dentro de la fila *"Tus Aplicaciones"*.
* **Requisito:** Implementar Adaptive Icons completos en `mipmap-anydpi-v26/` con capas de 108 dp (zona segura de 66 dp) idéntico a mobile para garantizar que Google TV no recorte el logo ni rechace la app en Play Store.

#### C. Ícono de Canales y Programas en Home (`ic_channel` — 80 dp)
* Se utiliza para los canales de vista previa / transmisión en vivo fijados en la pantalla de inicio de Android TV.
* **Tamaño base (80 dp):**
  * `xhdpi` (2.0x): **160 × 160 px** (ícono aplanado) y **480 × 480 px** (capa foreground ampliada).
  * `mdpi`: 80 × 80 px | `hdpi`: 120 × 120 px | `xxhdpi`: 240 × 240 px | `xxxhdpi`: 320 × 320 px.

#### D. Ficha de Google Play Store TV
* **Banner de Store TV:** **1280 × 720 px** (PNG/JPEG 24-bit sin canal alfa, máx. 1024 KB). Obligatorio para aprobar la revisión de Android TV en Google Play Console.
* **Capturas de pantalla TV (Screenshots):** Mínimo 1 captura en **1920 × 1080 px** (16:9 Full HD) que muestre la interfaz de TV con navegación D-Pad.

### 2.2 Wear OS (`app-wear`)
* **Ícono de App en reloj circular:** 48 dp × 48 dp.
* **Resoluciones:** `hdpi` (72px), `xhdpi` (96px), o vector adaptive icon en `res/mipmap-*/ic_launcher.png`.

### 2.3 Android Auto (`app-auto`)
* **Ícono de App / Media Source:** 48 dp × 48 dp (generalmente 96 × 96 px en `xhdpi` o adaptive icon).
* **Carátulas de Medios / Estación:** Relación 1:1 (cuadrada), mínimo 300 × 300 px hasta 1000 × 1000 px.

---

## 3. Especificaciones de Google Play Store (Ficha de Publicación)

| Asset Gráfico | Dimensiones Exactas | Formato | Requisitos Técnicos |
|---|---|---|---|
| **Ícono de alta resolución** | **512 × 512 px** | PNG 32-bit (con alfa) | Máx. 1024 KB. Sin sombras añadidas manualmente (Google Play aplica sombra y máscara de 20% radio). |
| **Gráfico de funciones (Feature Graphic)** | **1024 × 500 px** | JPEG o PNG 24-bit (sin alfa) | Máx. 1024 KB. Elementos visuales principales y logo centrados para evitar recortes en bordes. |
| **Banner de TV (Google Play Store TV)** | **1280 × 720 px** | JPEG o PNG 24-bit (sin alfa) | Máx. 1024 KB. Proporción 16:9 panorámica. |
| **Capturas de pantalla (Screenshots)** | Entre 320 px y 3840 px | JPEG o PNG 24-bit | Mínimo 2 capturas. Relación 16:9 o 9:16. Máx. 8 MB por imagen. |

---

## 4. Estructura de Carpetas Multi-Flavor en el Proyecto

El proyecto soporta sabores multi-cliente (`flavor_a` y `flavor_b`):

```
app/
├── src/
│   ├── main/res/               # Recursos comunes (vectores base, cadenas compartidas)
│   ├── flavor_a/res/           # Drawables/Mipmaps exclusivos del Cliente A
│   │   ├── drawable/           # ic_notification.xml, splash_video.mp4, etc.
│   │   ├── mipmap-mdpi/        # 48x48 legacy, 108x108 adaptive foreground
│   │   ├── mipmap-hdpi/        # 72x72 legacy, 162x162 adaptive foreground
│   │   ├── mipmap-xhdpi/       # 96x96 legacy, 216x216 adaptive foreground
│   │   ├── mipmap-xxhdpi/      # 144x144 legacy, 324x324 adaptive foreground
│   │   ├── mipmap-xxxhdpi/     # 192x192 legacy, 432x432 adaptive foreground
│   │   └── mipmap-anydpi-v26/  # ic_launcher.xml, ic_launcher_round.xml
│   └── flavor_b/res/           # Drawables/Mipmaps exclusivos del Cliente B
│       ├── drawable/
│       ├── mipmap-mdpi/
│       ├── mipmap-hdpi/
│       ├── mipmap-xhdpi/
│       ├── mipmap-xxhdpi/
│       ├── mipmap-xxxhdpi/
│       └── mipmap-anydpi-v26/

app-tv/src/{flavor_a,flavor_b}/res/
└── drawable-xhdpi/tv_banner.png (320x180 px)

app-wear/src/{flavor_a,flavor_b}/res/
└── mipmap-*/ (48x48 dp)

docs/clients/
├── flavor_a/assets/ (512x512 icon, 1024x500 feature graphic, 1280x720 tv banner)
└── flavor_b/assets/ (512x512 icon, 1024x500 feature graphic, 1280x720 tv banner)
```

---

## 5. Auditoría Automatizada con Python (Stdlib `struct`)

Script rápido sin dependencias para auditar dimensiones de imágenes (PNG, JPEG, WebP) en cualquier módulo:

```python
import os
import struct
from pathlib import Path

def obtener_dimensiones_imagen(ruta_archivo):
    """Extrae ancho y alto de archivos PNG, WebP o JPEG usando struct estándar."""
    with open(ruta_archivo, 'rb') as f:
        datos = f.read(32)
        if len(datos) < 24:
            return None
        # PNG
        if datos.startswith(b'\x89PNG\r\n\x1a\n') and datos[12:16] == b'IHDR':
            ancho, alto = struct.unpack('>LL', datos[16:24])
            return ('PNG', ancho, alto)
        # WebP (RIFF....WEBP)
        if datos.startswith(b'RIFF') and datos[8:12] == b'WEBP':
            f.seek(12)
            chunk_header = f.read(8)
            if chunk_header.startswith(b'VP8X'):
                f.seek(24)
                d = f.read(6)
                ancho = struct.unpack('<I', d[0:3] + b'\x00')[0] + 1
                alto = struct.unpack('<I', d[3:6] + b'\x00')[0] + 1
                return ('WEBP (VP8X)', ancho, alto)
            elif chunk_header.startswith(b'VP8L'):
                b = f.read(5)
                # VP8L signature 0x2f
                if b[0] == 0x2f:
                    val = struct.unpack('<I', b[1:5])[0]
                    ancho = (val & 0x3FFF) + 1
                    alto = ((val >> 14) & 0x3FFF) + 1
                    return ('WEBP (VP8L)', ancho, alto)
        # JPEG (requiere escaneo de SOF0/SOF2)
        if datos.startswith(b'\xff\xd8'):
            f.seek(2)
            while True:
                marcador = f.read(2)
                if not marcador or len(marcador) < 2:
                    break
                if marcador[0] != 0xFF:
                    break
                tipo = marcador[1]
                if tipo in (0xC0, 0xC1, 0xC2, 0xC3):
                    f.read(3) # longitud y precision
                    alto, ancho = struct.unpack('>HH', f.read(4))
                    return ('JPEG', ancho, alto)
                else:
                    longitud = struct.unpack('>H', f.read(2))[0]
                    f.seek(longitud - 2, os.SEEK_CUR)
    return None
```

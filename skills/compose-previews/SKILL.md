---
name: compose-previews
description: Aplica el patrón Stateful/Stateless, diseño responsivo (adaptativo con WindowSizeClass o BoxWithConstraints) y cuádruples @Previews (teléfono y tablet, claro y oscuro) en pantallas de Jetpack Compose. Usar al crear, diseñar, modificar o estructurar cualquier pantalla (Screen/View) en Android con Compose.
---

# Previews y Diseño Adaptativo (Jetpack Compose)

Esta habilidad asegura que todas las interfaces visuales (UI) en Jetpack Compose sean previsibles en Android Studio y respondan de forma fluida a distintos tamaños de pantalla (teléfonos compactos hasta tablets y foldables expandidos), siguiendo los estándares modernos de arquitectura Android de Google.

Cuándo activarla: Al recibir instrucciones para crear o actualizar un archivo de UI terminado en `Screen.kt`.

---

## Árbol de Decisión

**¿El usuario solicita crear una nueva pantalla `Screen`?**
→ Sigue estrictamente el "Patrón Stateful/Stateless" para crear la estructura base.
→ Usa `BoxWithConstraints` o `WindowSizeClass` (`currentWindowAdaptiveInfo().windowSizeClass`) para adaptar dinámicamente el layout (Diseño Responsivo).
→ Implementa el tema Material 3 de tu aplicación (`AppTheme`) dentro de los `@Preview`.

---

## Instrucciones Paso a Paso

### 1. Patrón Stateful y Stateless

Cada pantalla debe dividirse en dos funciones Composable:

1. **La Función Stateful (NombreScreen):** Consume el `ViewModel` inyectado (usualmente mediante Hilt), colecta los `StateFlow` y llama a la función Stateless. **No debe tener @Preview.**
2. **La Función Stateless (NombreContent):** Su nombre termina en `Content` en lugar de `Screen`. No conoce los ViewModels. Recibe únicamente los datos primitivos (Strings, Booleans, Listas) y Lambdas (eventos como `onClick`, `onNavigate`).

### 2. Diseño Responsivo (Adaptive Layout)

La función Stateless debe envolver su estructura principal en un `BoxWithConstraints` o en un `WindowSizeClass` que le permita tomar decisiones visuales basadas en el espacio disponible.

```kotlin
BoxWithConstraints {
    val screenWidth = maxWidth
    val isTablet = screenWidth >= 600.dp
    // Cambiar GridCells, paddings o disposición de Column/Row dependiendo de `isTablet`.
}
```

### 3. @Previews Obligatorios

Al final del archivo, debes incluir **siempre cuatro (4)** previsualizaciones anotando la función Stateless, para que Android Studio genere los renders:

```kotlin
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.tooling.preview.Devices
import android.content.res.Configuration

@Preview(name = "Phone Light", showBackground = true, showSystemUi = true, device = Devices.PHONE)
@Preview(name = "Phone Dark", showBackground = true, showSystemUi = true, uiMode = Configuration.UI_MODE_NIGHT_YES, device = Devices.PHONE)
@Preview(name = "Tablet Light", showBackground = true, showSystemUi = true, device = Devices.TABLET)
@Preview(name = "Tablet Dark", showBackground = true, showSystemUi = true, uiMode = Configuration.UI_MODE_NIGHT_YES, device = Devices.TABLET)
@Composable
fun MiPantallaPreview() {
    AppTheme {
        MiPantallaContent(
            // Proveer datos estáticos de ejemplo ("Mock Data")
        )
    }
}
```

---

## Casos Extremos

- **Pantallas basadas al 100% en Listas o Grillas:** Ajusta las columnas del Grid dinámicamente dependiento del ancho (`val columns = if (isTablet) 3 else 2`).
- **Estados de Carga y Errores:** Incluir la validación de un estado vacío/de error para renderizarlo previsiblemente.

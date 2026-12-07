---
name: android-radio-compose-ui
description: "Patrones y reglas para construir pantallas Jetpack Compose en una aplicación Android de radio o streaming de audio (:app-mobile, :app-tv, :app-wear). Cubre gestión de estado con StateFlow + collectAsStateWithLifecycle, tematización Material Design 3, diseños adaptativos con WindowSizeClass, carga de imágenes con Coil 3, navegación tipada, UI de temporizador de apagado (sleep timer) y accesibilidad. Usar antes de construir cualquier pantalla Compose o grafo de navegación para una app de streaming/media."
---

# Skill: android-radio-compose-ui

## Context

All UI is built with Jetpack Compose in `:app-mobile` (phones/tablets),
`:app-tv` (Android TV), and `:app-wear` (Wear OS). No XML layouts exist.
State always flows down from `@HiltViewModel`. UI emits events up.

---

## 1. Material Design 3 Theme

Create once in `:app-mobile/ui/theme/`:

```kotlin
// TemaApp.kt
@Composable
fun TemaApp(
    esModoOscuro: Boolean = isSystemInDarkTheme(),
    contenido: @Composable () -> Unit
) {
    val colores = if (esModoOscuro) esquemaColoresOscuro else esquemaColoresClaro
    MaterialTheme(
        colorScheme = colores,
        typography = tipografiaApp,
        content = contenido
    )
}
```

```kotlin
// Colores.kt
private val colorPrimario = Color(0xFFBA0013)   // Color primario de marca
private val colorSecundario = Color(0xFF1A1A1A) // Oscuro
private val colorCTA = Color(0xFFE31E24)         // Rojo CTA / EN VIVO

val esquemaColoresOscuro = darkColorScheme(
    primary = colorPrimario,
    onPrimary = Color.White,
    secondary = colorSecundario,
    surface = Color(0xFF121212),
    background = Color(0xFF0A0A0A),
    error = colorCTA
)
```

---

## 2. ViewModel Pattern

```kotlin
// PrincipalModeloVista.kt
@HiltViewModel
class PrincipalModeloVista @Inject constructor(
    private val obtenerCancionActual: ObtenerCancionActualCasoDeUso,
    private val cambiarReproduccion: CambiarEstadoReproduccionCasoDeUso
) : ViewModel() {

    /**
     * Estado de la UI como flujo inmutable expuesto a la pantalla.
     */
    val estadoUi: StateFlow<EstadoPantallaPrincipal> = obtenerCancionActual()
        .map { cancion -> EstadoPantallaPrincipal(cancionActual = cancion) }
        .stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(5_000),
            initialValue = EstadoPantallaPrincipal()
        )

    fun cambiarEstadoReproduccion() {
        viewModelScope.launch { cambiarReproduccion() }
    }
}

data class EstadoPantallaPrincipal(
    val cancionActual: Cancion = Cancion.vacia(),
    val estaReproduciendo: Boolean = false,
    val estaCargando: Boolean = true
)
```

---

## 3. Screen Pattern — PantallaPrincipal

```kotlin
// PantallaPrincipal.kt
@Composable
fun PantallaPrincipal(
    modeloVista: PrincipalModeloVista = hiltViewModel(),
    modificador: Modifier = Modifier
) {
    // Recolectar el estado respetando el ciclo de vida de la Activity
    val estado by modeloVista.estadoUi.collectAsStateWithLifecycle()

    PantallaPrincipalContenido(
        estado = estado,
        alCambiarReproduccion = modeloVista::cambiarEstadoReproduccion,
        modificador = modificador
    )
}

/**
 * Composable sin estado (stateless) para facilitar los previews y las pruebas.
 */
@Composable
internal fun PantallaPrincipalContenido(
    estado: EstadoPantallaPrincipal,
    alCambiarReproduccion: () -> Unit,
    modificador: Modifier = Modifier
) {
    Box(modifier = modificador.fillMaxSize()) {
        // Fondo dinámico con blur de la carátula
        FondoDinamico(urlImagen = estado.cancionActual.urlPortada)

        Column(
            modifier = Modifier.align(Alignment.Center),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            PortadaAlbum(
                urlImagen = estado.cancionActual.urlPortada,
                modificador = Modifier.size(240.dp)
            )
            Spacer(Modifier.height(16.dp))
            Text(
                text = estado.cancionActual.titulo,
                style = MaterialTheme.typography.headlineSmall,
                color = MaterialTheme.colorScheme.onSurface
            )
            Text(
                text = estado.cancionActual.artista,
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            Spacer(Modifier.height(24.dp))
            BotonReproduccion(
                estaReproduciendo = estado.estaReproduciendo,
                alPresionar = alCambiarReproduccion
            )
        }
    }
}
```

---

## 4. Image Loading with Coil 3

```kotlin
// PortadaAlbum.kt
@Composable
fun PortadaAlbum(
    urlImagen: String?,
    modificador: Modifier = Modifier
) {
    AsyncImage(
        model = ImageRequest.Builder(LocalContext.current)
            .data(urlImagen)
            .crossfade(true)
            .build(),
        contentDescription = "Portada del álbum",  // Accesibilidad
        contentScale = ContentScale.Crop,
        placeholder = painterResource(R.drawable.ic_portada_placeholder),
        error = painterResource(R.drawable.ic_portada_placeholder),
        modifier = modificador
            .clip(RoundedCornerShape(16.dp))
    )
}
```

---

## 5. Dynamic Blur Background

```kotlin
// FondoDinamico.kt
@Composable
fun FondoDinamico(
    urlImagen: String?,
    modificador: Modifier = Modifier
) {
    Box(modifier = modificador.fillMaxSize()) {
        AsyncImage(
            model = ImageRequest.Builder(LocalContext.current)
                .data(urlImagen)
                .crossfade(true)
                .build(),
            contentDescription = null,  // Decorativa, sin descripción
            contentScale = ContentScale.Crop,
            alpha = 0.6f,
            modifier = Modifier
                .fillMaxSize()
                .blur(radius = 25.dp, edgeTreatment = BlurredEdgeTreatment.Rectangle)
        )
        // Overlay semitransparente para mejorar legibilidad del texto
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(Color.Black.copy(alpha = 0.5f))
        )
    }
}
```

> `Modifier.blur()` usa `RenderEffect` acelerado por hardware en Android 12+ (API 31+). En Coil 3, si necesitas transformar el bitmap antes de cachearlo, implementa una `Transformation` personalizada en `ImageRequest.Builder.transformations(...)`.

---

## 6. Adaptive Layouts (Phone vs Tablet)

```kotlin
// AdaptadorDiseño.kt
@Composable
fun PantallaPrincipalAdaptativa(modeloVista: PrincipalModeloVista = hiltViewModel()) {
    val estado by modeloVista.estadoUi.collectAsStateWithLifecycle()
    val claseTamañoVentana = currentWindowAdaptiveInfo().windowSizeClass

    when (claseTamañoVentana.windowWidthSizeClass) {
        WindowWidthSizeClass.COMPACT -> {
            // Teléfonos verticales: layout en columna
            PantallaPrincipalContenido(estado, modeloVista::cambiarEstadoReproduccion)
        }
        else -> {
            // Tablets / foldables expandidos: layout en dos columnas
            Row(modifier = Modifier.fillMaxSize()) {
                PantallaPrincipalContenido(
                    estado, modeloVista::cambiarEstadoReproduccion,
                    modificador = Modifier.weight(1f)
                )
                PantallaRedesSociales(modificador = Modifier.weight(1f))
            }
        }
    }
}
```

---

## 7. Typed Navigation

```kotlin
// Rutas.kt — Define all routes as serializable objects
@Serializable object RutaPrincipal
@Serializable object RutaRedesSociales
@Serializable object RutaPoliticaPrivacidad

// NavegacionPrincipal.kt
@Composable
fun NavegacionPrincipal() {
    val controladorNav = rememberNavController()
    NavHost(navController = controladorNav, startDestination = RutaPrincipal) {
        composable<RutaPrincipal> { PantallaPrincipal() }
        composable<RutaRedesSociales> { PantallaRedesSociales() }
        composable<RutaPoliticaPrivacidad> { PantallaPoliticaPrivacidad() }
    }
}
```

---

## 8. Sleep Timer UI

```kotlin
// DialogoTemporizador.kt
@Composable
fun DialogoTemporizador(
    tiempoRestante: Duration?,
    alEstablecerTiempo: (Int) -> Unit,
    alCancelar: () -> Unit,
    alDismiss: () -> Unit
) {
    val opciones = listOf(15, 30, 45, 60, 90) // minutos
    AlertDialog(
        onDismissRequest = alDismiss,
        title = { Text("Temporizador de apagado") },
        text = {
            Column {
                if (tiempoRestante != null) {
                    Text("Tiempo restante: ${tiempoRestante.inWholeMinutes} min")
                    Spacer(Modifier.height(8.dp))
                    TextButton(onClick = alCancelar) { Text("Cancelar temporizador") }
                } else {
                    opciones.forEach { minutos ->
                        TextButton(onClick = { alEstablecerTiempo(minutos) }) {
                            Text("$minutos minutos")
                        }
                    }
                }
            }
        },
        confirmButton = { TextButton(onClick = alDismiss) { Text("Cerrar") } }
    )
}
```

---

## 9. Compose for TV — D-Pad Navigation Rules

In `:app-tv`, every interactive element must be:
1. Wrapped in `androidx.tv.material3` components (not standard Material3)
2. Explicitly `focusable()` via `Modifier.focusable()`
3. Tested with D-Pad keys (DPAD_UP, DPAD_DOWN, DPAD_CENTER)

```kotlin
// Manifest additions for :app-tv
// <uses-feature android:name="android.hardware.touchscreen" android:required="false" />
// <uses-feature android:name="android.software.leanback" android:required="false" />
```

---

## 10. Accessibility Checklist

- [ ] All `AsyncImage` calls have a non-null `contentDescription` in Spanish
- [ ] Decorative images use `contentDescription = null`
- [ ] Play/Pause button has `semantics { contentDescription = "..." }`
- [ ] Live indicator has `semantics { liveRegion = LiveRegionMode.Polite }`
- [ ] Focus is always visible — `MaterialTheme` handles this automatically
- [ ] Color contrast ≥ 4.5:1 for text on backgrounds
- [ ] No layout relies on color alone to convey information

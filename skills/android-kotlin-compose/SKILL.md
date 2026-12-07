---
name: android-kotlin-compose
description: Crea aplicaciones Android de calidad de producción con Kotlin, Jetpack Compose, arquitectura MVVM, inyección de dependencias Hilt, Room 3, DataStore, Paging 3 y proyectos multi-módulo. Usar cuando se creen proyectos Android, módulos, pantallas, ViewModels, repositorios, o cuando se consulte sobre patrones de arquitectura Android y mejores prácticas.
license: Apache-2.0
metadata:
  autor: DrJacky
  version: "1.0.0"
  fuente: https://github.com/Drjacky/claude-android-ninja
  etiquetas: [android, kotlin, compose, mvvm, hilt, room, jetpack, mobile]
compatibility: Android Studio Meerkat (2025.1) o superior · Kotlin 2.x (2.5.0) · AGP 9.x · minSdk 26 (Android 8.0) · targetSdk 36 (Android 16) · compileSdk 36
---

# Desarrollo Android con Kotlin y Jetpack Compose

Crea aplicaciones Android de calidad de producción siguiendo la guía oficial de arquitectura de Google y las mejores prácticas.

Usar cuando se construyan apps Android con Kotlin, Jetpack Compose, arquitectura MVVM, inyección de dependencias Hilt, Room 3, DataStore, Paging 3 o proyectos Android multi-módulo.
Se activa en solicitudes de crear proyectos Android, pantallas, ViewModels, repositorios, módulos de características, o cuando se consulte sobre patrones de arquitectura Android.

> **Archivos de referencia detallados** se encuentran en el directorio `references/` relativo a esta skill.
> Los archivos de assets (plantillas Gradle, Detekt, ProGuard) están en `assets/`.

---

## Referencia Rápida

| Tarea | Archivo de Referencia |
|---|---|
| Estructura del proyecto y módulos | [modularization.md](references/modularization.md) |
| Capas de arquitectura (Domain, Data, UI, Common) | [architecture.md](references/architecture.md) |
| Patrones Compose, animación Material, modificadores, estabilidad | [compose-patterns.md](references/compose-patterns.md) |
| Accesibilidad, TalkBack, regiones live, checks a11y | [android-accessibility.md](references/android-accessibility.md) |
| Notificaciones, servicios foreground, audio, PiP | [android-notifications.md](references/android-notifications.md) |
| Sincronización de datos y patrones offline-first | [android-data-sync.md](references/android-data-sync.md) |
| Temas Material 3, tokens de espaciado, colores dinámicos | [android-theming.md](references/android-theming.md) |
| Navigation3, navegación adaptativa, large-screen | [android-navigation.md](references/android-navigation.md) |
| Mejores prácticas Kotlin, interop ciclo de vida View | [kotlin-patterns.md](references/kotlin-patterns.md) |
| Mejores prácticas Coroutines | [coroutines-patterns.md](references/coroutines-patterns.md) |
| Gradle, product flavors, BuildConfig, rendimiento de build | [gradle-setup.md](references/gradle-setup.md) |
| Estrategia de pruebas | [testing.md](references/testing.md) |
| Internacionalización y localización | [android-i18n.md](references/android-i18n.md) |
| Iconos, especificaciones de launcher adaptativo, dibujo personalizado | [android-graphics.md](references/android-graphics.md) |
| Permisos en tiempo de ejecución | [android-permissions.md](references/android-permissions.md) |
| Patrones de delegación Kotlin | [kotlin-delegation.md](references/kotlin-delegation.md) |
| Reporte de crashes | [crashlytics.md](references/crashlytics.md) |
| Guardianes StrictMode | [android-strictmode.md](references/android-strictmode.md) |
| Dependencias multi-módulo | [dependencies.md](references/dependencies.md) |
| Calidad de código (Detekt) | [code-quality.md](references/code-quality.md) |
| Cobertura de código (JaCoCo) | [android-code-coverage.md](references/android-code-coverage.md) |
| Seguridad, Play Integrity, Credential Manager | [android-security.md](references/android-security.md) |
| Patrones de diseño | [design-patterns.md](references/design-patterns.md) |
| Rendimiento, Play Vitals, startup, recomposición, jank | [android-performance.md](references/android-performance.md) |
| Depuración, Logcat, ANR, R8, memory leaks | [android-debugging.md](references/android-debugging.md) |
| Guías de migración (XML, RxJava, Navigation, Room 2→3) | [migration.md](references/migration.md) |

---

## Configuración de API — Android 8 a 16 (API 26–36)

Cubre desde Android 8.0 (API 26) hasta Android 16 (API 36, requerido por Google Play desde agosto de 2026).

### Configuración obligatoria en `app/build.gradle.kts`

```kotlin
android {
    compileSdk = 36          // Android 16 — compilación

    defaultConfig {
        minSdk = 26          // Android 8.0 — dispositivo mínimo soportado
        targetSdk = 36       // Android 16 — comportamiento objetivo

        // Vector drawables para Android 8 (API < 21 no aplica, pero declarar por claridad)
        vectorDrawables.useSupportLibrary = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
        // Habilitar desugaring para APIs modernas en Android 8
        isCoreLibraryDesugaringEnabled = true
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    // Desugaring: permite usar java.time.* en Android 8 (API 26)
    coreLibraryDesugaring("com.android.tools:desugar_jdk_libs:2.1.5")
}
```

### Tabla de Compatibilidad de APIs por Versión Android

| API / Feature | Android 8 (26) | Android 9 (28) | Android 10 (29) | Android 12 (31) | Android 13 (33) | Android 14 (34) | Android 16 (36) |
|---|---|---|---|---|---|---|---|
| WorkManager (sync background) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Room 3 (persistencia local) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Notificaciones POST_NOTIFICATIONS | ✅ auto | ✅ auto | ✅ auto | ✅ auto | ⚠️ pedir permiso | ⚠️ pedir permiso | ⚠️ pedir permiso |
| Predictive Back Gesture | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |
| Material You (Dynamic Color) | ❌ | ❌ | ❌ | ✅ | ✅ | ✅ | ✅ |
| Photo Picker | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ | ✅ |
| Exact Alarms (SCHEDULE_EXACT_ALARM) | ✅ auto | ✅ auto | ✅ auto | ⚠️ pedir permiso | ⚠️ pedir permiso | ⚠️ pedir permiso | ⚠️ pedir permiso |

### Guards de API en Código

```kotlin
import android.os.Build

/**
 * Activa colores dinámicos (Material You) solo en Android 12+.
 * En versiones anteriores usar el esquema de colores fijo de la app.
 */
fun applyDynamicColorIfSupported(context: Context): ColorScheme {
    return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {  // API 31
        dynamicLightColorScheme(context)
    } else {
        appLightColorScheme()   // colores corporativos fijos
    }
}

/**
 * Solicita POST_NOTIFICATIONS solo en Android 13+ (API 33).
 * En versiones anteriores el permiso es otorgado automáticamente.
 */
fun requestNotificationPermissionIfNeeded(launcher: ActivityResultLauncher<String>) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {  // API 33
        launcher.launch(Manifest.permission.POST_NOTIFICATIONS)
    }
    // En API < 33: no se necesita pedir el permiso
}
```

### Dependencias Recomendadas (2026)

```toml
# libs.versions.toml
[versions]
kotlin                  = "2.5.0"
agp                     = "9.5.0"
compose-bom             = "2026.11.01"
hilt                    = "2.60.1"
room3                   = "3.0.3"
navigation3             = "1.4.0-beta01"
lifecycle               = "2.10.0"
coroutines              = "1.10.2"
desugar-jdk             = "2.1.5"
ksp                     = "2.5.0-2.0.5"

[libraries]
compose-bom             = { group = "androidx.compose", name = "compose-bom", version.ref = "compose-bom" }
hilt-android            = { group = "com.google.dagger", name = "hilt-android", version.ref = "hilt" }
hilt-compiler           = { group = "com.google.dagger", name = "hilt-android-compiler", version.ref = "hilt" }
room3-runtime           = { group = "androidx.room3", name = "room3-runtime", version.ref = "room3" }
room3-ktx               = { group = "androidx.room3", name = "room3-ktx", version.ref = "room3" }
room3-compiler          = { group = "androidx.room3", name = "room3-compiler", version.ref = "room3" }
desugar-jdk-libs        = { group = "com.android.tools", name = "desugar_jdk_libs", version.ref = "desugar-jdk" }
```

---

## Árbol de Decisión del Flujo de Trabajo

**¿Creando un nuevo proyecto?**
→ Comenzar con `assets/settings.gradle.kts.template` para settings e includes de módulos
→ Usar `assets/libs.versions.toml.template` para el catálogo de versiones
→ Copiar todos los archivos de `assets/convention/` a `build-logic/convention/src/main/kotlin/`
→ Leer [modularization.md](references/modularization.md) para estructura y tipos de módulos
→ Usar [gradle-setup.md](references/gradle-setup.md) para archivos de build y build logic

**¿Configurando archivos Gradle/build?**
→ Usar [gradle-setup.md](references/gradle-setup.md) para patrones de `build.gradle.kts`
→ Copiar plugins de convención de `assets/convention/`
→ Copiar `assets/proguard-rules.pro.template` a `app/proguard-rules.pro`

**¿Configurando calidad de código / Detekt?**
→ Usar [code-quality.md](references/code-quality.md) para plugin de convención Detekt
→ Iniciar desde `assets/detekt.yml.template`

**¿Agregando o actualizando dependencias?**
→ Seguir [dependencies.md](references/dependencies.md)
→ Actualizar `assets/libs.versions.toml.template` si la dependencia no está

**¿Agregando un nuevo feature/módulo?**
→ Seguir nomenclatura en [modularization.md](references/modularization.md)
→ Implementar Presentación en el módulo de feature
→ Flujo de dependencias: Feature → Core/Domain → Core/Data

**¿Construyendo pantallas/componentes UI?**
→ Leer [compose-patterns.md](references/compose-patterns.md)
→ Usar [android-theming.md](references/android-theming.md) para Material 3
→ **Siempre** alinear código Kotlin con [kotlin-patterns.md](references/kotlin-patterns.md)
→ Crear Screen + ViewModel + UiState en el módulo de feature

**¿Manejando Estado y Eventos?**
→ Usar `StateFlow` para estado, `SharedFlow` para eventos (ver [coroutines-patterns.md](references/coroutines-patterns.md))
→ Sobrevivir muerte de proceso con `SavedStateHandle`

**¿Configurando tema (colores, tipografía, formas)?**
→ Seguir [android-theming.md](references/android-theming.md) para Material 3 y colores dinámicos
→ Usar roles de color semánticos de `MaterialTheme.colorScheme` (nunca colores hardcodeados)

**¿Escribiendo código Kotlin?**
→ **Siempre** seguir [kotlin-patterns.md](references/kotlin-patterns.md)
→ Alinear con [architecture.md](references/architecture.md) y [compose-patterns.md](references/compose-patterns.md)

**¿Configurando capas de datos/dominio?**
→ Leer [architecture.md](references/architecture.md)
→ Crear interfaces Repository en `core/domain`
→ Crear implementaciones en `core/data` usando Room 3/Retrofit/DataStore

**¿Implementando Listas y Scroll?**
→ Usar `LazyColumn`/`LazyRow` con keys estables y `contentType`
→ Para datasets grandes, usar Paging 3 (ver [compose-patterns.md](references/compose-patterns.md))

**¿Manejando Navegación?**
→ Usar Navigation3 para navegación adaptativa (ver [android-navigation.md](references/android-navigation.md))
→ Evitar anti-patrones de navegación

**¿Optimizando Rendimiento?**
→ Seguir el Checklist de Rendimiento en [android-performance.md](references/android-performance.md)
→ Usar `BasicTextField2` para entrada de texto de alta frecuencia

**¿Pruebas?**
→ Leer [testing.md](references/testing.md) para filosofía y patrones
→ Usar Turbine para probar emisiones Flow

**¿Implementando offline-first o sincronización?**
→ Seguir [android-data-sync.md](references/android-data-sync.md)
→ Usar Room 3 como fuente de verdad con metadatos de sync
→ Programar sync en background con WorkManager

**¿Manejando permisos en tiempo de ejecución?**
→ Seguir [android-permissions.md](references/android-permissions.md)
→ Solicitar permisos contextualmente y manejar flujos "No volver a preguntar"

**¿Mostrando notificaciones o servicios foreground?**
→ Usar [android-notifications.md](references/android-notifications.md)
→ Verificar permiso POST_NOTIFICATIONS en API 33+

**¿Reportando crashes o monitoreo?**
→ Seguir [crashlytics.md](references/crashlytics.md) para interfaces agnósticas de proveedor
→ Usar bindings DI para intercambiar Firebase Crashlytics o Sentry

**¿Trabajando con bases de datos (Room 3)?**
→ Definir DAOs y entidades en `core/database`; usar `androidx.room3`, KSP, y `setDriver(BundledSQLiteDriver())`
→ Usar [testing.md](references/testing.md) para pruebas de base de datos en memoria

**¿Necesitas internacionalización/localización?**
→ Usar [android-i18n.md](references/android-i18n.md) para recursos de string, plurales y soporte RTL

**¿Implementando llamadas de red (Retrofit)?**
→ Usar [architecture.md](references/architecture.md) → "Configuración de Capa de Red"
→ Definir interfaces API en `core/network`

**¿Depurando crashes, ANRs o stack traces ofuscados?**
→ Seguir [android-debugging.md](references/android-debugging.md)
→ Usar [android-debugging.md](references/android-debugging.md) para archivos de mapeo R8

**¿Depurando problemas de rendimiento o memory leaks?**
→ Habilitar [android-strictmode.md](references/android-strictmode.md) para builds de desarrollo
→ Usar [android-performance.md](references/android-performance.md) para profiling y benchmarking

**¿Configurando CI/CD o revisiones de calidad?**
→ Usar [code-quality.md](references/code-quality.md) para baseline Detekt y CI
→ Usar [gradle-setup.md](references/gradle-setup.md) para caché de build y plugins de convención

**¿Migrando código legado (LiveData, Fragments, RxJava, Room 2.x)?**
→ Usar [migration.md](references/migration.md) para todos los caminos de migración

**¿Implementando características de seguridad (cifrado, biometría, pinning)?**
→ Usar [android-security.md](references/android-security.md) para guía completa de seguridad
→ Seguir [android-permissions.md](references/android-permissions.md) para permisos en runtime

**¿Flujos resistentes a fraude o de alto valor (pagos, integridad Play)?**
→ Leer [android-security.md](references/android-security.md): Play Integrity API (Standard vs Classic), Root y Emulator Detection
→ Pedir el número de proyecto de Google Cloud antes de conectar el código cliente

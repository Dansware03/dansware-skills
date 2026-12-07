---
name: android-radio-architecture
description: "Guía para estructurar el scaffold Gradle multi-módulo, cableado de Hilt, Version Catalogs y reglas de capas de Clean Architecture para una aplicación Android de radio/streaming de audio (Mobile, Android TV, Wear OS, Android Auto). Usar antes de crear cualquier módulo Gradle, modificar settings.gradle.kts o conectar Hilt entre límites de módulos."
---

# Skill: android-radio-architecture

## Context

This project is a **multi-module Android app** written in Kotlin 2.0+ using
Gradle Kotlin DSL. Every dependency version lives in `gradle/libs.versions.toml`.
Never add a version number directly inside a `build.gradle.kts` file.

---

## Module Map

```
root/
├── gradle/
│   └── libs.versions.toml          ← single source of truth for all versions
├── settings.gradle.kts             ← declares all modules with includeProject()
├── build.gradle.kts                ← root: only plugins block, no dependencies
│
├── core/
│   ├── domain/                     ← Pure Kotlin. No android.* imports. Ever.
│   ├── data/                       ← Room + Retrofit + DataStore + Repositories
│   └── media/                      ← Media3 MediaSessionService + ICY parser
│
├── app-mobile/                     ← Compose UI for phones & tablets
├── app-tv/                         ← Compose for TV + D-Pad navigation
├── app-wear/                       ← Compose for Wear OS + Tiles
└── app-auto/                       ← Android Auto via MediaLibraryService
```

**Dependency direction (one-way, no exceptions):**
```
app-* → core:media → core:domain
              ↑
          core:data → core:domain
```

`:core:domain` is imported by both `:core:data` AND `:core:media`.
Neither of those imports the other.

---

## Gradle Version Catalog (`libs.versions.toml`)

Always keep this file as the canonical reference. Example structure:

```toml
[versions]
agp = "9.5.0"
kotlin = "2.5.0"
ksp = "2.5.0-2.0.5"
compose-bom = "2026.11.01"
activityCompose = "1.13.0"
coreKtx = "1.19.0"
lifecycleRuntimeKtx = "2.11.0"
hilt = "2.60.1"
hiltAndroidx = "1.4.0"
media3 = "1.11.1"
room = "2.8.5"
datastore = "1.2.1"
retrofit = "3.0.0"
okhttp = "5.4.0"
kotlinx-serialization = "1.11.0"
coroutines = "1.11.0"
coil = "3.5.0"
firebase-bom = "34.16.0"
onesignal = "5.9.7"
navigationCompose = "2.9.8"
detekt = "1.23.8"
ktlintPlugin = "14.2.0"
mockk = "1.14.11"
turbine = "1.2.1"

[libraries]
# Kotlin
kotlinx-coroutines-core = { group = "org.jetbrains.kotlinx", name = "kotlinx-coroutines-core", version.ref = "coroutines" }
kotlinx-coroutines-android = { group = "org.jetbrains.kotlinx", name = "kotlinx-coroutines-android", version.ref = "coroutines" }
kotlinx-serialization-json = { group = "org.jetbrains.kotlinx", name = "kotlinx-serialization-json", version.ref = "kotlinx-serialization" }

# Compose BOM (use this to avoid version conflicts)
compose-bom = { group = "androidx.compose", name = "compose-bom", version.ref = "compose-bom" }
compose-ui = { group = "androidx.compose.ui", name = "ui" }
compose-material3 = { group = "androidx.compose.material3", name = "material3" }
compose-ui-tooling-preview = { group = "androidx.compose.ui", name = "ui-tooling-preview" }
compose-lifecycle-runtime = { group = "androidx.lifecycle", name = "lifecycle-runtime-compose" }
compose-navigation = { group = "androidx.navigation", name = "navigation-compose" }
compose-hilt-navigation = { group = "androidx.hilt", name = "hilt-navigation-compose" }

# Media3
media3-exoplayer = { group = "androidx.media3", name = "media3-exoplayer", version.ref = "media3" }
media3-exoplayer-hls = { group = "androidx.media3", name = "media3-exoplayer-hls", version.ref = "media3" }
media3-session = { group = "androidx.media3", name = "media3-session", version.ref = "media3" }
media3-ui = { group = "androidx.media3", name = "media3-ui", version.ref = "media3" }

# Hilt
hilt-android = { group = "com.google.dagger", name = "hilt-android", version.ref = "hilt" }
hilt-compiler = { group = "com.google.dagger", name = "hilt-android-compiler", version.ref = "hilt" }

# Room
room-runtime = { group = "androidx.room", name = "room-runtime", version.ref = "room" }
room-ktx = { group = "androidx.room", name = "room-ktx", version.ref = "room" }
room-compiler = { group = "androidx.room", name = "room-compiler", version.ref = "room" }

# DataStore
datastore-preferences = { group = "androidx.datastore", name = "datastore-preferences", version.ref = "datastore" }

# Network
retrofit = { group = "com.squareup.retrofit2", name = "retrofit", version.ref = "retrofit" }
retrofit-kotlinx-serialization = { group = "com.squareup.retrofit2", name = "converter-kotlinx-serialization", version.ref = "retrofit" }
okhttp = { group = "com.squareup.okhttp3", name = "okhttp", version.ref = "okhttp" }
okhttp-logging = { group = "com.squareup.okhttp3", name = "logging-interceptor", version.ref = "okhttp" }

# Images
coil-compose = { group = "io.coil-kt.coil3", name = "coil-compose", version.ref = "coil" }
coil-network-okhttp = { group = "io.coil-kt.coil3", name = "coil-network-okhttp", version.ref = "coil" }

# Firebase
firebase-bom = { group = "com.google.firebase", name = "firebase-bom", version.ref = "firebase-bom" }
firebase-analytics = { group = "com.google.firebase", name = "firebase-analytics" }

# OneSignal
onesignal = { group = "com.onesignal", name = "OneSignal", version.ref = "onesignal" }

# Compose for TV
tv-material = { group = "androidx.tv", name = "tv-material", version = "1.0.0" }

# Compose for Wear OS
wear-compose-material = { group = "androidx.wear.compose", name = "compose-material", version = "1.3.1" }
wear-compose-foundation = { group = "androidx.wear.compose", name = "compose-foundation", version = "1.3.1" }

[plugins]
android-application = { id = "com.android.application", version.ref = "agp" }
android-library = { id = "com.android.library", version.ref = "agp" }
kotlin-android = { id = "org.jetbrains.kotlin.android", version.ref = "kotlin" }
kotlin-jvm = { id = "org.jetbrains.kotlin.jvm", version.ref = "kotlin" }
kotlin-serialization = { id = "org.jetbrains.kotlin.plugin.serialization", version.ref = "kotlin" }
hilt = { id = "com.google.dagger.hilt.android", version.ref = "hilt" }
ksp = { id = "com.google.devtools.ksp", version.ref = "ksp" }
compose-compiler = { id = "org.jetbrains.kotlin.plugin.compose", version.ref = "kotlin" }
google-services = { id = "com.google.gms.google-services", version = "4.4.2" }
```

---

## `:core:domain` — build.gradle.kts pattern

```kotlin
plugins {
    alias(libs.plugins.kotlin.jvm)   // ← NOT android-library. Pure Kotlin.
}

dependencies {
    implementation(libs.kotlinx.coroutines.core)
}
```

> ⚠️ If you ever see `android.*` in an import inside `:core:domain`, it's a bug. Fix it.

---

## `:core:data` — build.gradle.kts pattern

```kotlin
plugins {
    alias(libs.plugins.android.library)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.serialization)
    alias(libs.plugins.hilt)
    alias(libs.plugins.ksp)
}

android {
    namespace = "com.example.radio.core.data"
    compileSdk = 36
    defaultConfig { minSdk = 26 }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

dependencies {
    implementation(project(":core:domain"))
    implementation(libs.hilt.android)
    ksp(libs.hilt.compiler)
    implementation(libs.room.runtime)
    implementation(libs.room.ktx)
    ksp(libs.room.compiler)
    implementation(libs.datastore.preferences)
    implementation(libs.retrofit)
    implementation(libs.retrofit.kotlinx.serialization)
    implementation(libs.okhttp)
    implementation(libs.okhttp.logging)
    implementation(libs.kotlinx.serialization.json)
}
```

---

## `:core:media` — build.gradle.kts pattern

```kotlin
plugins {
    alias(libs.plugins.android.library)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.hilt)
    alias(libs.plugins.ksp)
}

android {
    namespace = "com.example.radio.core.media"
    compileSdk = 36
    defaultConfig { minSdk = 26 }
}

dependencies {
    implementation(project(":core:domain"))
    implementation(libs.hilt.android)
    ksp(libs.hilt.compiler)
    implementation(libs.media3.exoplayer)
    implementation(libs.media3.exoplayer.hls)
    implementation(libs.media3.session)
}
```

---

## Hilt Application Setup (in `:app-mobile`)

```kotlin
// AplicacionPrincipal.kt
@HiltAndroidApp
class AplicacionPrincipal : Application()
```

Declare in `AndroidManifest.xml`:
```xml
<application android:name=".AplicacionPrincipal" ...>
```

All ViewModels use `@HiltViewModel`. All Activities/Fragments use `@AndroidEntryPoint`.

---

## Checklist before creating a new module

- [ ] Added to `settings.gradle.kts` with `include(":module:name")`
- [ ] `build.gradle.kts` uses only `libs.*` aliases — no raw version strings
- [ ] Namespace follows `com.example.radio.<module>`
- [ ] No circular dependency added (run `./gradlew :module:dependencies` to verify)
- [ ] `:core:domain` has no Android imports after the change

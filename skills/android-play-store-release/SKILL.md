---
name: android-play-store-release
description: "Checklist completo y guía de implementación para publicar una aplicación Android/media en Google Play Store. Cubre configuración de firma, compilación AAB, cumplimiento de targetSdk 36, declaración de permisos, requisitos de servicios en primer plano, In-App Update, In-App Review, política de privacidad, pasos de subida en Play Console y requisitos adicionales para TV/Wear OS. Usar antes de cualquier compilación de lanzamiento o envío a Play Console."
---

# Skill: android-play-store-release

## Context

Every release goes to Google Play as an `.aab` (Android App Bundle), not an
`.apk`. The signing key is managed via Gradle `signingConfigs` reading from
environment variables or a local `keystore.properties` file (never commit
the keystore or passwords to Git).

---

## 1. Build Types & Signing (`app-mobile/build.gradle.kts`)

```kotlin
android {
    namespace = "com.example.radio"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.example.radio"
        minSdk = 26
        targetSdk = 36
        versionCode = 1          // Increment on every Play Store upload
        versionName = "1.0.0"
        multiDexEnabled = true   // Required with Hilt + many dependencies
    }

    // Leer keystore desde archivo local (no incluir en Git)
    val keystoreProps = java.util.Properties().also { props ->
        val archivo = rootProject.file("keystore.properties")
        if (archivo.exists()) props.load(archivo.inputStream())
    }

    signingConfigs {
        create("release") {
            storeFile = keystoreProps["storeFile"]?.let { file(it) }
            storePassword = keystoreProps["storePassword"] as? String
            keyAlias = keystoreProps["keyAlias"] as? String
            keyPassword = keystoreProps["keyPassword"] as? String
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            signingConfig = signingConfigs.getByName("release")
        }
        debug {
            applicationIdSuffix = ".debug"
            versionNameSuffix = "-debug"
        }
    }

    bundle {
        storeArchive { enable = false }   // No store archive for radio apps
    }
}
```

---

## 2. keystore.properties (local, never in Git)

```properties
# keystore.properties — add to .gitignore
storeFile=/absolute/path/to/release-key.jks
storePassword=YOUR_STORE_PASSWORD
keyAlias=my-app-key
keyPassword=YOUR_KEY_PASSWORD
```

Add to `.gitignore`:
```
keystore.properties
*.jks
*.keystore
```

---

## 3. AndroidManifest.xml — Full Compliance Checklist

```xml
<!-- Permisos requeridos -->
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
<uses-permission android:name="android.permission.ACCESS_WIFI_STATE" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK" />
<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
<uses-permission android:name="android.permission.WAKE_LOCK" />

<!-- Eliminar AD_ID si Firebase lo agrega transitivamente -->
<uses-permission android:name="com.google.android.gms.permission.AD_ID"
    tools:node="remove" />

<application
    android:name=".AplicacionPrincipal"
    android:allowBackup="true"
    android:hardwareAccelerated="true"
    android:icon="@mipmap/ic_launcher"
    android:roundIcon="@mipmap/ic_launcher_round"
    android:label="@string/app_name"
    android:networkSecurityConfig="@xml/network_security_config"
    android:supportsRtl="true"
    android:theme="@style/Theme.AppTheme"
    android:usesCleartextTraffic="false">

    <!-- Declarar exported en TODAS las actividades y servicios -->
    <activity
        android:name=".ui.MainActivity"
        android:exported="true"
        android:launchMode="singleTop"
        android:screenOrientation="portrait"
        android:configChanges="orientation|keyboardHidden|screenSize">
        <intent-filter>
            <action android:name="android.intent.action.MAIN" />
            <category android:name="android.intent.category.LAUNCHER" />
        </intent-filter>
    </activity>

    <service
        android:name="com.example.radio.core.media.ServicioReproductor"
        android:exported="true"
        android:foregroundServiceType="mediaPlayback">
        <intent-filter>
            <action android:name="androidx.media3.session.MediaSessionService" />
        </intent-filter>
    </service>

</application>
```

---

## 4. Network Security Config (`res/xml/network_security_config.xml`)

```xml
<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
    <!-- Sin tráfico HTTP en texto claro en producción -->
    <base-config cleartextTrafficPermitted="false" />
</network-security-config>
```

---

## 5. Runtime Permission — POST_NOTIFICATIONS

Request on first launch in `MainActivity` (Android 13+ / API 33+):

```kotlin
/**
 * Solicita el permiso de notificaciones en dispositivos con Android 13 o superior.
 * Debe llamarse después de que el usuario vea la pantalla principal.
 */
private val lanzadorPermiso = registerForActivityResult(
    ActivityResultContracts.RequestPermission()
) { concedido ->
    // Nota: no forzar si el usuario rechaza; la reproducción funciona sin notificaciones
    if (!concedido) {
        Log.d("Permisos", "Permiso POST_NOTIFICATIONS no concedido por el usuario")
    }
}

private fun solicitarPermisoNotificaciones() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
        ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
            != PackageManager.PERMISSION_GRANTED
    ) {
        lanzadorPermiso.launch(Manifest.permission.POST_NOTIFICATIONS)
    }
}
```

---

## 6. In-App Update (Flexible)

```kotlin
// GestorActualizaciones.kt
class GestorActualizaciones @Inject constructor(
    @ApplicationContext private val contexto: Context
) {
    private val administrador = AppUpdateManagerFactory.create(contexto)

    /**
     * Verifica si hay una actualización disponible en Play Store e inicia
     * el flujo FLEXIBLE si la hay.
     */
    fun verificarActualizacion(actividad: Activity) {
        administrador.appUpdateInfo.addOnSuccessListener { info ->
            if (info.updateAvailability() == UpdateAvailability.UPDATE_AVAILABLE
                && info.isUpdateTypeAllowed(AppUpdateType.FLEXIBLE)
            ) {
                administrador.startUpdateFlowForResult(
                    info,
                    actividad,
                    AppUpdateOptions.newBuilder(AppUpdateType.FLEXIBLE).build(),
                    /* requestCode= */ 100
                )
            }
        }
    }
}
```

Add dependency in `libs.versions.toml`:
```toml
play-update = { group = "com.google.android.play", name = "app-update-ktx", version = "2.1.0" }
```

---

## 7. In-App Review

```kotlin
// GestorResenas.kt
class GestorResenas @Inject constructor(
    @ApplicationContext private val contexto: Context,
    private val preferencias: DataStore<Preferences>
) {
    companion object {
        private val CLAVE_CANTIDAD_INICIOS = intPreferencesKey("cantidad_inicios")
        private const val INICIOS_PARA_PEDIR_RESENA = 5
    }

    /**
     * Incrementa el contador de inicios y solicita una reseña después de
     * [INICIOS_PARA_PEDIR_RESENA] usos. Google Play controla si el diálogo
     * se muestra realmente (cuota interna de Google).
     */
    suspend fun intentarPedirResena(actividad: Activity) {
        val inicios = preferencias.data.map { it[CLAVE_CANTIDAD_INICIOS] ?: 0 }.first()
        preferencias.edit { it[CLAVE_CANTIDAD_INICIOS] = inicios + 1 }

        if (inicios >= INICIOS_PARA_PEDIR_RESENA) {
            val administrador = ReviewManagerFactory.create(contexto)
            administrador.requestReviewFlow().addOnCompleteListener { tarea ->
                if (tarea.isSuccessful) {
                    administrador.launchReviewFlow(actividad, tarea.result)
                }
            }
        }
    }
}
```

---

## 8. ProGuard Rules (`proguard-rules.pro`)

```proguard
# Mantener modelos de datos para Room y Retrofit
-keep class com.example.radio.core.domain.model.** { *; }
-keep class com.example.radio.core.data.local.entities.** { *; }

# Mantener clases de Retrofit y OkHttp
-dontwarn retrofit2.**
-keep class retrofit2.** { *; }
-keepattributes Signature, Exceptions

# Mantener OneSignal
-keep class com.onesignal.** { *; }

# Mantener Media3 / ExoPlayer
-keep class androidx.media3.** { *; }

# Mantener kotlinx.serialization
-keepattributes *Annotation*, InnerClasses
-dontnote kotlinx.serialization.AnnotationsKt
-keep,includedescriptorclasses class com.example.radio.**$$serializer { *; }
```

---

## 9. Play Console — Release Steps

### For `:app-mobile` (Phones & Tablets)
1. Build: `./gradlew :app-mobile:bundleRelease`
2. Output: `app-mobile/build/outputs/bundle/release/app-mobile-release.aab`
3. Upload to **Internal Testing** track first.
4. Verify on physical device before promoting to Production.

### For `:app-tv` (Android TV)
1. Add TV banner (1280×720 px, no transparency) to `res/drawable/`
2. Declare in manifest: `<uses-feature android:name="android.software.leanback" android:required="false" />`
3. Upload as a separate APK or AAB variant in Play Console under "TV" device category.

### For `:app-wear` (Wear OS)
1. Wear apps are published as embedded APKs inside the phone APK/AAB.
2. Declare in `AndroidManifest.xml` of the phone app:
   ```xml
   <meta-data
       android:name="com.google.android.wearable.beta.app"
       android:resource="@xml/wearable_app_desc" />
   ```

---

## 10. Release Checklist

- [ ] `versionCode` incremented (must be higher than previous Play Store upload)
- [ ] `versionName` updated (e.g., `3.0.0`)
- [ ] `targetSdk = 36` confirmed (mandatory for Google Play since Aug 2026)
- [ ] All `android:exported` attributes declared on components
- [ ] `POST_NOTIFICATIONS` requested at runtime with explanation
- [ ] `usesCleartextTraffic="false"` in Application element
- [ ] `network_security_config.xml` rejects HTTP
- [ ] `AD_ID` permission removed
- [ ] `minifyEnabled = true` + `shrinkResources = true` in release build type
- [ ] ProGuard rules tested (no `ClassNotFoundException` at runtime)
- [ ] In-App Update implemented and tested
- [ ] In-App Review implemented (not intrusive — only after N launches)
- [ ] Privacy Policy URL accessible from app's menu
- [ ] AAB signed with release keystore (not debug)
- [ ] Tested on physical device with the release AAB (use `bundletool`)
- [ ] No crash in Logcat for first 5 minutes of use
- [ ] Play Console content rating questionnaire filled

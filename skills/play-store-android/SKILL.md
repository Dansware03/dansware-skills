---
name: play-store-android
description: Directrices, políticas obligatorias y especificaciones de publicación en Google Play Store para aplicaciones Android. Cubre minimización de permisos de red, cifrado de claves, reducción de tamaño AAB, firmas seguras y cumplimiento de API target moderna.
license: MIT
metadata:
  version: "1.0.0"
  etiquetas: [playstore, android, aab, seguridad, privacidad, permisos]
compatibility: Android 9 al 16 (API 28-36) · Target SDK 36 · Google Play Console
---

# Guía de Publicación y Políticas de Google Play Store

Esta skill documenta de forma obligatoria las políticas de privacidad, manejo de permisos sensibles, cifrado de datos, y empaquetamiento que cualquier aplicación Android debe respetar para garantizar la aprobación en la consola de Google Play.

---

## 1. Gestión de Permisos en el Manifiesto

Para cumplir con la política de **Minimización de Permisos** de Google, solo se deben declarar en `AndroidManifest.xml` los permisos estrictamente necesarios:

```xml
<!-- Permiso básico para conectividad de red / APIs -->
<uses-permission android:name="android.permission.INTERNET" />

<!-- Requerido para verificar el estado de la conexión antes de realizar peticiones -->
<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
```

> [!IMPORTANT]
> Queda prohibido declarar permisos sensibles como `ACCESS_FINE_LOCATION`, `READ_CONTACTS`, `CAMERA` o `WRITE_EXTERNAL_STORAGE` a menos que la aplicación implemente una función esencial que lo justifique técnicamente ante el equipo de revisión de Google Play.

---

## 2. Almacenamiento Cifrado y Seguridad (OWASP Android)

Google Play audita automáticamente que la aplicación no exponga claves API, tokens o contraseñas en almacenamiento de texto plano (`SharedPreferences` ordinarias sin cifrar).

### Reglas obligatorias de implementación:
1. **Tokens JWT y Credenciales Sensibles:** `EncryptedSharedPreferences` (`androidx.security:security-crypto`) está oficialmente **deprecado** por Google. El estándar actual combina **Jetpack Proto DataStore** con **Google Tink (`StreamingAead`)** respaldado por **Android Keystore** para cifrado asíncrono a nivel de flujo/archivo sin bloqueos en el hilo principal.
2. **Llave Maestra en Android KeyStore:** La clave maestra de cifrado debe ser generada y almacenada en el hardware seguro del dispositivo (`android-keystore://...` vía `AndroidKeysetManager`).
3. **Inyección de Dependencias:** Proveer la instancia de `DataStore` cifrada mediante un módulo de DI (e.g. Hilt) para asegurar un único punto de acceso seguro. Si migras desde `EncryptedSharedPreferences`, lee el archivo legado una sola vez y migra los datos a DataStore + Tink.

---

## 3. Preparación del Paquete de Producción (AAB)

Google Play Store exige la publicación en formato **Android App Bundle (AAB)** en lugar de APKs tradicionales.

### Beneficios y requerimientos:
- **Reducción dinámica del tamaño:** Google genera APKs optimizados según la densidad de pantalla y arquitectura ABI del dispositivo (`arm64-v8a`, `armeabi-v7a`, `x86_64`).
- **Firma de la App por Google Play:** Habilitar Play App Signing en la consola Google Play.
- **Configuración de firma local (Keystore):** Crear un archivo `keystore.properties` (excluido en `.gitignore`) para almacenar de forma segura las credenciales de la clave `.jks` de release.

```properties
# keystore.properties (Guardar localmente, NUNCA incluir en control de versiones)
keyAlias=tu-app-key
keyPassword=tu_password_seguro
storeFile=../firmas/release-key.jks
storePassword=tu_password_seguro
```

---

## 4. Política de Privacidad Obligatoria

Toda aplicación que declare el permiso `INTERNET` requiere una URL pública de Política de Privacidad tanto dentro de la app (menú/ajustes) como en la ficha de Play Console.

### Declaraciones obligatorias que debe contener:
- **Identificación:** Nombre del desarrollador o entidad responsable.
- **Datos recolectados:** Aclarar explícitamente qué datos de usuario, credenciales o telemetría se recopilan y con qué fin.
- **Terceros y No venta de datos:** Declarar si los datos se comparten o venden a terceros.
- **Seguridad de transmisión:** Indicar el uso de cifrado HTTPS/TLS en tránsito y cifrado local en reposo.

---

## 5. Configuración Gradle para Play Store (Target API 36)

Desde agosto de 2026, Google Play exige que todas las apps nuevas y actualizaciones apunten a **Android 16 (API 36)** o superior.

```kotlin
// app/build.gradle.kts
android {
    compileSdk = 36

    defaultConfig {
        applicationId = "com.example.myapp"
        minSdk = 28  // Android 9.0 (Pie) — o 26 (Android 8.0) según soporte requerido
        targetSdk = 36
        versionCode = 1
        versionName = "1.0"
    }
}
```

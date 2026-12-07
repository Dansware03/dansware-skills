---
name: android-media3-streaming
description: "Guía paso a paso para implementar un motor de streaming de radio/audio en vivo en :core:media usando AndroidX Media3 (MediaSessionService + ExoPlayer). Cubre streaming HLS/Shoutcast, análisis de metadatos ICY, gestión de AudioFocus, declaración de servicio en primer plano y conexión de MediaController con Compose UI. Usar antes de modificar ServicioReproductor.kt o cualquier código relacionado con audio/media."
---

# Skill: android-media3-streaming

## Context

The audio engine lives entirely in `:core:media`. UI modules never touch
`ExoPlayer` directly — they interact exclusively through `MediaController`.
The service is a `MediaSessionService`, which gives us the system media
notification, lock-screen controls, and Bluetooth/headset integration for free.

---

## 1. AndroidManifest.xml (in `:app-mobile`)

```xml
<uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK" />
<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />

<service
    android:name="com.example.radio.core.media.ServicioReproductor"
    android:exported="true"
    android:foregroundServiceType="mediaPlayback">
    <intent-filter>
        <action android:name="androidx.media3.session.MediaSessionService" />
    </intent-filter>
</service>
```

> `android:exported="true"` is required for `MediaSessionService` so the system
> and other apps (Android Auto, Wear OS) can bind to it.

---

## 2. ServicioReproductor.kt — Minimal skeleton

```kotlin
package com.example.radio.core.media

import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.session.MediaSession
import androidx.media3.session.MediaSessionService
import dagger.hilt.android.AndroidEntryPoint
import javax.inject.Inject

/**
 * Servicio en primer plano que gestiona la reproducción de audio con Media3.
 * Expone una [MediaSession] para que los módulos UI se conecten vía [MediaController].
 */
@AndroidEntryPoint
class ServicioReproductor : MediaSessionService() {

    @Inject lateinit var reproductor: ExoPlayer

    private var sesionMedia: MediaSession? = null

    override fun onCreate() {
        super.onCreate()
        sesionMedia = MediaSession.Builder(this, reproductor).build()
    }

    override fun onGetSession(controllerInfo: MediaSession.ControllerInfo): MediaSession? =
        sesionMedia

    override fun onDestroy() {
        sesionMedia?.run {
            reproductor.release()
            release()
            sesionMedia = null
        }
        super.onDestroy()
    }
}
```

---

## 3. Hilt Module — Providing ExoPlayer

```kotlin
package com.example.radio.core.media.di

import android.content.Context
import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.exoplayer.ExoPlayer
import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.android.qualifiers.ApplicationContext
import dagger.hilt.components.SingletonComponent
import javax.inject.Singleton

/**
 * Módulo Hilt que provee el reproductor ExoPlayer como singleton de la aplicación.
 */
@Module
@InstallIn(SingletonComponent::class)
object ModuloMedia {

    @Provides
    @Singleton
    fun proveerReproductor(@ApplicationContext contexto: Context): ExoPlayer {
        // Atributos de audio para streams de música/radio
        val atributosAudio = AudioAttributes.Builder()
            .setUsage(C.USAGE_MEDIA)
            .setContentType(C.AUDIO_CONTENT_TYPE_MUSIC)
            .build()

        return ExoPlayer.Builder(contexto)
            .setAudioAttributes(atributosAudio, /* handleAudioFocus= */ true)
            .setHandleAudioBecomingNoisy(true)  // Pausa al desconectar auriculares
            .build()
    }
}
```

---

## 4. ICY Metadata Parsing

ICY (Shoutcast) metadata arrives embedded in the HTTP stream. Media3's
`ExoPlayer` does not extract it natively — we must use a custom
`ResolvingDataSource` or listen to `MediaMetadata` updates.

### Approach A: Listen via Player.Listener (simplest — use this first)

```kotlin
/**
 * Escucha los cambios de [MediaMetadata] emitidos por ExoPlayer.
 * Funciona para streams que inyectan los metadatos en el header ICY-MetaData.
 */
private val escuchaMetadatos = object : Player.Listener {
    override fun onMediaMetadataChanged(metadatos: MediaMetadata) {
        val titulo = metadatos.title?.toString() ?: return
        // Emitir título al Flow del repositorio de metadatos
        _flujoTituloCancion.tryEmit(titulo)
    }
}
```

Register in `onCreate`: `reproductor.addListener(escuchaMetadatos)`
Remove in `onDestroy`: `reproductor.removeListener(escuchaMetadatos)`

### Approach B: Custom IcyDataSource (for streams that need raw ICY headers)

Use a `DefaultDataSource.Factory` wrapped in a custom `DataSource.Factory`
that intercepts the `icy-name` and `icy-description` HTTP response headers.

```kotlin
/**
 * Fábrica de fuente de datos que intercepta las cabeceras ICY del servidor de radio.
 * Nota: solo extrae el header, no procesa inline metadata por ahora.
 */
class FabricaFuenteDatosIcy(
    private val contexto: Context
) : DataSource.Factory {
    override fun createDataSource(): DataSource {
        val fuente = DefaultHttpDataSource.Factory()
            .setRequestProperty("Icy-MetaData", "1")  // Solicitar metadatos ICY
            .createDataSource()
        return fuente
    }
}
```

---

## 5. Starting / Controlling Playback from UI

UI modules **never** import Media3 or ExoPlayer directly. They use
`MediaController`:

```kotlin
/**
 * Conecta el [MediaController] al servicio de reproducción.
 * Se llama desde el ViewModel del módulo app-mobile.
 */
fun conectarControlador(contexto: Context, cicloVida: LifecycleOwner) {
    val token = SessionToken(contexto, ComponentName(contexto, ServicioReproductor::class.java))
    val futuroControlador = MediaController.Builder(contexto, token).buildAsync()

    futuroControlador.addListener(
        {
            _controlador = futuroControlador.get()
        },
        MoreExecutors.directExecutor()
    )
}

fun cambiarEstadoReproduccion() {
    val ctrl = _controlador ?: return
    if (ctrl.isPlaying) ctrl.pause() else ctrl.play()
}
```

---

## 6. Loading the Radio Stream URL

```kotlin
/**
 * Carga la URL del stream en el reproductor y comienza la reproducción automáticamente.
 * @param urlStream URL HTTPS del stream HLS o HTTP de la emisora.
 */
fun cargarStream(urlStream: String) {
    val elementoMedia = MediaItem.fromUri(urlStream)
    reproductor.setMediaItem(elementoMedia)
    reproductor.prepare()
    reproductor.playWhenReady = true
}
```

URL configured in remote JSON (e.g., `https://stream.example.com/live.aac`) with local fallback in `assets/config.json`.

---

## 7. AudioFocus — What Media3 Handles Automatically

When you set `handleAudioFocus = true` in the `ExoPlayer.Builder` (see §3):
- ✅ Pauses on incoming phone call
- ✅ Pauses when another app requests audio focus
- ✅ Resumes after transient focus loss (call ends)
- ✅ Lowers volume (duck) for navigation instructions

You do **not** need to implement `AudioManager.OnAudioFocusChangeListener` manually.

---

## 8. Network Reconnection

Configure `DefaultLoadControl` to retry on network drops:

```kotlin
val controlCarga = DefaultLoadControl.Builder()
    .setBufferDurationsMs(
        /* minBufferMs= */ 15_000,
        /* maxBufferMs= */ 50_000,
        /* bufferForPlaybackMs= */ 2_500,
        /* bufferForPlaybackAfterRebufferMs= */ 5_000
    )
    .build()

ExoPlayer.Builder(contexto)
    .setLoadControl(controlCarga)
    // ...
    .build()
```

ExoPlayer retries automatically on `PlaybackException.ERROR_CODE_IO_*` errors.
For custom retry logic add a `Player.Listener.onPlayerError()` handler.

---

## 9. Checklist before committing media code

- [ ] `ServicioReproductor` declared in manifest with `foregroundServiceType="mediaPlayback"`
- [ ] `android:exported="true"` on the service
- [ ] `ExoPlayer` provided as `@Singleton` via Hilt — no manual instantiation in UI
- [ ] UI only uses `MediaController`, never imports `ExoPlayer`
- [ ] `handleAudioFocus = true` in ExoPlayer builder
- [ ] `setHandleAudioBecomingNoisy(true)` in ExoPlayer builder
- [ ] Stream URL loaded from remote JSON, with local `config.json` as fallback
- [ ] ICY listener removed in `onDestroy` to prevent leaks

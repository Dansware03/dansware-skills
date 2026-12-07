---
name: mikrotik-ros-api
description: Cliente Kotlin/Ktor para la REST API de RouterOS v7. Cubre autenticación HTTP Basic, configuración del HttpClient con OkHttp engine, manejo de certificados self-signed con NetworkSecurityConfig, tipado de respuestas RouterOS (todos los valores son String), gestión de errores de red, modo local (LAN) y diseño escalable al modo remoto. Usar al implementar o depurar la capa de datos (`core/network/mikrotik/`) en aplicaciones Android/Kotlin, al crear nuevos endpoints REST, al configurar el cliente Ktor, o al manejar la conectividad con el router.
license: MIT
metadata:
  version: "1.0.0"
  etiquetas: [mikrotik, routeros, rest-api, ktor, android, kotlin, networking, v7]
compatibility: RouterOS 7.x · Ktor 3.6.x · Android API 28-37 (targetSdk 36+) · Kotlin 2.x
---

# Cliente REST RouterOS v7 — Kotlin + Ktor

La REST API de RouterOS v7 es un wrapper JSON sobre los comandos de consola. Disponible en `https://<ip>/rest/<menu>`. Cada menú de RouterOS tiene su ruta REST equivalente.

> [!IMPORTANT]
> **Todos los valores JSON de RouterOS son `String`**, incluyendo números y booleanos.
> `{"disabled":"false","mtu":"1500"}` — no son tipos nativos JSON. Los data classes DEBEN usar `String` o serializers custom, nunca `Boolean`/`Int` directamente.

---

## 1. Configuración del Cliente Ktor (Android)

### `core/network/mikrotik/ClienteMikrotik.kt`

```kotlin
import io.ktor.client.*
import io.ktor.client.engine.okhttp.*
import io.ktor.client.plugins.auth.*
import io.ktor.client.plugins.auth.providers.*
import io.ktor.client.plugins.contentnegotiation.*
import io.ktor.client.plugins.logging.*
import io.ktor.serialization.kotlinx.json.*
import kotlinx.serialization.json.Json

/**
 * Construye el HttpClient Ktor configurado para la REST API de RouterOS.
 * @param host IP o hostname del router (ej. "192.168.88.1")
 * @param usuario Usuario con política rest-api en el router
 * @param clave Contraseña del usuario
 * @param usarHttps Si true, usa https (recomendado). Si false, http (solo desarrollo).
 */
fun crearClienteMikrotik(
    host: String,
    usuario: String,
    clave: String,
    usarHttps: Boolean = true
): HttpClient = HttpClient(OkHttp) {

    install(ContentNegotiation) {
        json(Json {
            ignoreUnknownKeys = true   // RouterOS puede agregar campos nuevos en updates
            isLenient = true           // Tolera JSON levemente malformado
        })
    }

    install(Auth) {
        basic {
            credentials {
                BasicAuthCredentials(username = usuario, password = clave)
            }
            // Enviar credenciales en el primer request sin esperar el challenge 401
            sendWithoutRequest { request ->
                request.url.host == host
            }
        }
    }

    // Solo en builds de debug para no loguear credenciales en producción
    if (BuildConfig.DEBUG) {
        install(Logging) {
            level = LogLevel.BODY
            logger = object : Logger {
                override fun log(message: String) {
                    android.util.Log.d("MikrotikHTTP", message)
                }
            }
        }
    }
}
```

### URL Base del Router

```kotlin
// core/network/mikrotik/EndpointsMikrotik.kt

object EndpointsMikrotik {
    fun baseUrl(host: String, https: Boolean = true): String =
        if (https) "https://$host/rest" else "http://$host/rest"

    // Endpoints por categoría
    object Sistema {
        const val IDENTIDAD   = "/system/identity"
        const val RECURSOS    = "/system/resource"
        const val ROUTERBOARD = "/system/routerboard"
        const val REBOOT      = "/system/reboot"
        const val LOG         = "/log"
    }

    object Red {
        const val IP_ADDRESS    = "/ip/address"
        const val IP_ROUTE      = "/ip/route"
        const val INTERFACES    = "/interface"
        const val ARP           = "/ip/arp"
        const val FIREWALL_ADDR = "/ip/firewall/address-list"
    }

    object Hotspot {
        const val USUARIOS      = "/ip/hotspot/user"
        const val ACTIVOS       = "/ip/hotspot/active"
        const val COOKIES       = "/ip/hotspot/cookie"
        const val PERFILES      = "/ip/hotspot/user/profile"
        const val SERVIDORES    = "/ip/hotspot"
    }
}
```

---

## 2. Tipado Correcto de Respuestas RouterOS

### Regla de Oro: Todos los campos son `String`

```kotlin
// INCORRECTO — RouterOS no retorna Boolean nativo
@Serializable
data class DireccionIp(
    val address: String,
    val disabled: Boolean,   // ❌ ROMPE el parsing
    val dynamic: Boolean,    // ❌
)

// CORRECTO
@Serializable
data class DireccionIp(
    @SerialName(".id")       val id: String = "",
    val address: String = "",
    @SerialName("interface") val iface: String = "",   // "interface" es palabra reservada en Kotlin
    val disabled: String = "false",   // ✅ String
    val dynamic: String = "false",    // ✅ String
    val comment: String = ""
) {
    // Helpers de conveniencia en el dominio
    val estaActiva: Boolean get() = disabled == "false"
    val esDinamica: Boolean get() = dynamic == "true"
}
```

### Patrón para Campos Especiales

```kotlin
// El ID interno de RouterOS siempre tiene el prefijo ".id"
// En Kotlin, usar @SerialName para mapearlo:

@Serializable
data class UsuarioHotspot(
    @SerialName(".id")      val id: String = "",
    val name: String = "",
    val profile: String = "default",
    val password: String = "",
    val comment: String = "",           // Fecha de vencimiento en el sistema real
    val disabled: String = "false",
    @SerialName("bytes-in")   val bytesIn: String = "0",
    @SerialName("bytes-out")  val bytesOut: String = "0",
    @SerialName("uptime")     val tiempoConectado: String = "0s"
) {
    val estaActivo: Boolean get() = disabled == "false"
}
```

---

## 3. Repositorio de Red — Capa de Datos

```kotlin
// core/network/mikrotik/RepositorioMikrotikImpl.kt

class RepositorioMikrotikImpl(
    private val cliente: HttpClient,
    private val baseUrl: String
) : RepositorioMikrotik {

    override suspend fun obtenerIdentidad(): ResultadoRed<IdentidadRouter> =
        ejecutarRequest {
            cliente.get("$baseUrl${EndpointsMikrotik.Sistema.IDENTIDAD}")
                .body<IdentidadRouter>()
        }

    override suspend fun obtenerDireccionesIp(): ResultadoRed<List<DireccionIp>> =
        ejecutarRequest {
            cliente.get("$baseUrl${EndpointsMikrotik.Red.IP_ADDRESS}")
                .body<List<DireccionIp>>()
        }

    // Helper privado: envuelve cualquier llamada en ResultadoRed
    private suspend fun <T> ejecutarRequest(bloque: suspend () -> T): ResultadoRed<T> =
        try {
            ResultadoRed.Exito(bloque())
        } catch (e: HttpRequestTimeoutException) {
            ResultadoRed.Error.Timeout
        } catch (e: UnresolvedAddressException) {
            ResultadoRed.Error.SinConexion
        } catch (e: ClientRequestException) {
            when (e.response.status) {
                HttpStatusCode.Unauthorized -> ResultadoRed.Error.Autorizacion
                HttpStatusCode.NotFound     -> ResultadoRed.Error.NoEncontrado
                else                        -> ResultadoRed.Error.Http(e.response.status.value)
            }
        } catch (e: Exception) {
            ResultadoRed.Error.Desconocido(e.message ?: "Error desconocido")
        }
}
```

### Modelo de Resultado de Red

```kotlin
// domain/model/ResultadoRed.kt

sealed class ResultadoRed<out T> {
    data class Exito<T>(val datos: T) : ResultadoRed<T>()
    sealed class Error : ResultadoRed<Nothing>() {
        data object Timeout        : Error()
        data object SinConexion    : Error()
        data object Autorizacion   : Error()
        data object NoEncontrado   : Error()
        data class Http(val codigo: Int) : Error()
        data class Desconocido(val mensaje: String) : Error()
    }
}
```

---

## 4. Certificados Self-Signed del Router

MikroTik genera un certificado self-signed por defecto. Android 7+ (API 24+) los bloquea. Solución declarativa sin tocar código:

### `res/xml/network_security_config.xml`

```xml
<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
    <!-- Solo en debug: confiar en el CA self-signed del router de desarrollo -->
    <debug-overrides>
        <trust-anchors>
            <certificates src="@raw/mikrotik_dev_ca" />
            <certificates src="system" />
        </trust-anchors>
    </debug-overrides>

    <!-- Producción: confiar en el CA específico del router del cliente -->
    <!-- Exportar el cert del router: /certificate export name=<cert> -->
    <domain-config cleartextTrafficPermitted="false">
        <domain includeSubdomains="false">192.168.88.1</domain>
        <trust-anchors>
            <certificates src="@raw/mikrotik_router_ca" />
        </trust-anchors>
    </domain-config>
</network-security-config>
```

### `AndroidManifest.xml`

```xml
<application
    android:networkSecurityConfig="@xml/network_security_config"
    ...>
```

> [!WARNING]
> **Nunca** implementar un `X509TrustManager` que acepte todo (empty `checkServerTrusted`).
> Vulnera al técnico en redes con MitM y Google Play rechaza la app por esta práctica.

---

## 5. Inyección con Hilt

```kotlin
// di/ModuloRed.kt

@Module
@InstallIn(SingletonComponent::class)
object ModuloRed {

    @Provides @Singleton
    fun proveerClienteMikrotik(
        configuracion: ConfiguracionRouter  // DataStore con IP/usuario/clave
    ): HttpClient = crearClienteMikrotik(
        host = configuracion.host,
        usuario = configuracion.usuario,
        clave = configuracion.clave,
        usarHttps = configuracion.usarHttps
    )

    @Provides @Singleton
    fun proveerRepositorioMikrotik(
        cliente: HttpClient,
        configuracion: ConfiguracionRouter
    ): RepositorioMikrotik = RepositorioMikrotikImpl(
        cliente = cliente,
        baseUrl = EndpointsMikrotik.baseUrl(configuracion.host, configuracion.usarHttps)
    )
}
```

---

## 6. Modo Local → Remoto (Escalabilidad)

```kotlin
// domain/repository/RepositorioMikrotik.kt — La interfaz NO cambia

interface RepositorioMikrotik {
    suspend fun obtenerIdentidad(): ResultadoRed<IdentidadRouter>
    suspend fun obtenerDireccionesIp(): ResultadoRed<List<DireccionIp>>
    // ...
}

// Hoy: solo implementación local (LAN)
// Futuro: HybridMikrotikRepository decide según preferencia del plan del inquilino

// Nota: la interfaz ya está lista para el híbrido, sin over-engineer hoy.
// Upgrade path: inyectar ConfiguracionConectividad que retorna la URL correcta.
```

---

## 7. Testing del Cliente (sin router físico)

```kotlin
// test/ClienteMikrotikTest.kt

@Test
fun `obtenerIdentidad parsea respuesta RouterOS correctamente`() = runTest {
    val motorSimulado = MockEngine { _ ->
        respond(
            content = """{"name":"Router-MikroTik"}""",
            status = HttpStatusCode.OK,
            headers = headersOf(HttpHeaders.ContentType, "application/json")
        )
    }

    val cliente = HttpClient(motorSimulado) {
        install(ContentNegotiation) { json(Json { ignoreUnknownKeys = true }) }
    }

    val repo = RepositorioMikrotikImpl(cliente, "https://192.168.88.1/rest")
    val resultado = repo.obtenerIdentidad()

    assertTrue(resultado is ResultadoRed.Exito)
    assertEquals("Router-MikroTik", (resultado as ResultadoRed.Exito).datos.nombre)
}

@Test
fun `error 401 retorna ResultadoRed_Error_Autorizacion`() = runTest {
    val motorError = MockEngine { _ ->
        respond(content = "", status = HttpStatusCode.Unauthorized)
    }
    // ...
    assertTrue(resultado is ResultadoRed.Error.Autorizacion)
}
```

---

## 8. Árbol de Decisión — Capa de Red MikroTik

```
¿Qué necesito implementar?
├── Nuevo endpoint REST
│   ├── Agregar constante en EndpointsMikrotik
│   ├── Crear data class con @Serializable (campos como String)
│   └── Agregar método en RepositorioMikrotikImpl + interfaz
├── Error de conexión o autenticación
│   ├── 401 Unauthorized → revisar usuario/política rest-api en router
│   ├── SSL Error → agregar cert a network_security_config.xml
│   ├── Timeout → revisar IP del router y conectividad LAN
│   └── 404 Not Found → verificar ruta REST en la documentación oficial
├── Campos booleanos/numéricos no parsean
│   └── Cambiar tipo a String en el data class (SIEMPRE son String en RouterOS)
└── Escalar a modo remoto
    └── Cambiar baseUrl en ConfiguracionRouter (misma interfaz, distinta URL)
```

---

## 9. Exportar Certificado del Router (Comando RouterOS)

```routeros
# En la terminal del router, exportar el certificado para Android:
/certificate export name=<nombre-cert> export-passphrase=""
# El archivo queda en /files/cert_export_<nombre-cert>.crt
# Descargar vía Winbox → Files o /tool fetch desde la app
```

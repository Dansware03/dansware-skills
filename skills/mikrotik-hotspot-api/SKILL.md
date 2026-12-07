---
name: mikrotik-hotspot-api
description: Operaciones completas del módulo Hotspot de RouterOS v7 mediante REST API desde Android/Kotlin. Cubre gestión de usuarios hotspot (crear, activar, desactivar, eliminar), lectura de sesiones activas, consulta de perfiles de velocidad, limpieza de cookies y sesiones, y sincronización con Room para modo offline-first. Usar al implementar la pantalla de gestión de clientes hotspot, la creación/corte de tickets de acceso, el dashboard de sesiones activas, o cualquier operación CRUD sobre `/ip/hotspot` en aplicaciones Android/Kotlin.
license: MIT
metadata:
  version: "1.0.0"
  etiquetas: [mikrotik, routeros, hotspot, rest-api, android, kotlin, usuarios, tickets, v7]
compatibility: RouterOS 7.x · Ktor 3.6.x · Android API 28-37 (targetSdk 36+) · Kotlin 2.x
---

# Hotspot RouterOS v7 — REST API desde Android

El módulo Hotspot de RouterOS gestiona el acceso a internet con autenticación por usuario y contraseña. La REST API expone todas las operaciones como endpoints CRUD estándar bajo `/rest/ip/hotspot/`.

> [!IMPORTANT]
> Todos los valores en las respuestas JSON de RouterOS son **String**.
> `"disabled":"false"` NO es booleano. Usar `.estaActivo` como propiedad computed en el data class.

---

## 1. Data Classes — Modelos Hotspot

```kotlin
// core/network/mikrotik/model/ModelosHotspot.kt

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

/** Usuario registrado en /ip/hotspot/user */
@Serializable
data class UsuarioHotspot(
    @SerialName(".id")         val id: String = "",
    val name: String = "",
    val profile: String = "default",
    val password: String = "",
    val comment: String = "",           // Fecha de vencimiento: "YYYY-MM-DD HH:MM:SS"
    val disabled: String = "false",
    @SerialName("mac-address") val mac: String = "",
    @SerialName("bytes-in")    val bytesIn: String = "0",
    @SerialName("bytes-out")   val bytesOut: String = "0",
    @SerialName("limit-uptime")     val limiteUptime: String = "",
    @SerialName("limit-bytes-in")   val limiteBytesIn: String = "0",
    @SerialName("limit-bytes-out")  val limiteBytesOut: String = "0"
) {
    val estaActivo: Boolean get() = disabled == "false"
    val tieneVencimiento: Boolean get() = comment.length == 19 && comment[4] == '-'
}

/** Sesión activa en /ip/hotspot/active */
@Serializable
data class SesionHotspotActiva(
    @SerialName(".id")         val id: String = "",
    val user: String = "",
    val address: String = "",
    val uptime: String = "0s",
    @SerialName("mac-address") val mac: String = "",
    @SerialName("bytes-in")    val bytesIn: String = "0",
    @SerialName("bytes-out")   val bytesOut: String = "0",
    val server: String = "",
    val comment: String = ""
)

/** Perfil de velocidad en /ip/hotspot/user/profile */
@Serializable
data class PerfilHotspot(
    @SerialName(".id")         val id: String = "",
    val name: String = "",
    @SerialName("rate-limit")  val rateLimit: String = "",  // ej. "5M/5M"
    @SerialName("session-timeout") val sessionTimeout: String = ""
)

/** Body para crear/actualizar un usuario */
@Serializable
data class NuevoUsuarioHotspot(
    val name: String,
    val password: String,
    val profile: String = "default",
    val comment: String = "",           // Fecha de vencimiento
    val disabled: String = "false"
)
```

---

## 2. Repositorio Hotspot

```kotlin
// core/network/mikrotik/RepositorioHotspotImpl.kt

import io.ktor.client.*
import io.ktor.client.call.*
import io.ktor.client.request.*
import io.ktor.http.*

class RepositorioHotspotImpl(
    private val cliente: HttpClient,
    private val baseUrl: String
) : RepositorioHotspot {

    // ── Usuarios ──────────────────────────────────────────────────

    override suspend fun obtenerUsuarios(): ResultadoRed<List<UsuarioHotspot>> =
        ejecutarRequest {
            cliente.get("$baseUrl/ip/hotspot/user").body()
        }

    override suspend fun obtenerUsuario(id: String): ResultadoRed<UsuarioHotspot> =
        ejecutarRequest {
            cliente.get("$baseUrl/ip/hotspot/user/$id").body()
        }

    override suspend fun crearUsuario(usuario: NuevoUsuarioHotspot): ResultadoRed<UsuarioHotspot> =
        ejecutarRequest {
            cliente.put("$baseUrl/ip/hotspot/user") {
                contentType(ContentType.Application.Json)
                setBody(usuario)
            }.body()
        }

    override suspend fun actualizarUsuario(
        id: String,
        cambios: NuevoUsuarioHotspot
    ): ResultadoRed<Unit> =
        ejecutarRequest {
            cliente.patch("$baseUrl/ip/hotspot/user/$id") {
                contentType(ContentType.Application.Json)
                setBody(cambios)
            }
            Unit
        }

    override suspend fun eliminarUsuario(id: String): ResultadoRed<Unit> =
        ejecutarRequest {
            cliente.delete("$baseUrl/ip/hotspot/user/$id")
            Unit
        }

    // ── Activar / Desactivar ──────────────────────────────────────

    /**
     * Desactiva un usuario hotspot (lo deja en la lista pero sin acceso).
     * También elimina su sesión activa y cookies para corte inmediato.
     */
    override suspend fun desactivarUsuario(nombre: String): ResultadoRed<Unit> =
        ejecutarRequest {
            // 1. Obtener el ID del usuario por nombre
            val usuarios: List<UsuarioHotspot> = cliente
                .get("$baseUrl/ip/hotspot/user") { parameter("name", nombre) }
                .body()
            val id = usuarios.firstOrNull()?.id
                ?: return@ejecutarRequest Unit  // Usuario no existe, nada que hacer

            // 2. Deshabilitar
            cliente.patch("$baseUrl/ip/hotspot/user/$id") {
                contentType(ContentType.Application.Json)
                setBody(mapOf("disabled" to "true"))
            }

            // 3. Cerrar sesión activa
            limpiarSesion(nombre)
        }

    override suspend fun activarUsuario(id: String): ResultadoRed<Unit> =
        ejecutarRequest {
            cliente.patch("$baseUrl/ip/hotspot/user/$id") {
                contentType(ContentType.Application.Json)
                setBody(mapOf("disabled" to "false"))
            }
            Unit
        }

    // ── Sesiones Activas ──────────────────────────────────────────

    override suspend fun obtenerSesionesActivas(): ResultadoRed<List<SesionHotspotActiva>> =
        ejecutarRequest {
            cliente.get("$baseUrl/ip/hotspot/active").body()
        }

    override suspend fun limpiarSesion(nombreUsuario: String): ResultadoRed<Unit> =
        ejecutarRequest {
            // Eliminar sesión activa
            val sesiones: List<SesionHotspotActiva> = cliente
                .get("$baseUrl/ip/hotspot/active") { parameter("user", nombreUsuario) }
                .body()
            sesiones.forEach { sesion ->
                cliente.delete("$baseUrl/ip/hotspot/active/${sesion.id}")
            }

            // Eliminar cookies
            val cookies: List<Map<String, String>> = cliente
                .get("$baseUrl/ip/hotspot/cookie") { parameter("user", nombreUsuario) }
                .body()
            cookies.forEach { cookie ->
                val cookieId = cookie[".id"] ?: return@forEach
                cliente.delete("$baseUrl/ip/hotspot/cookie/$cookieId")
            }
            Unit
        }

    // ── Perfiles ──────────────────────────────────────────────────

    override suspend fun obtenerPerfiles(): ResultadoRed<List<PerfilHotspot>> =
        ejecutarRequest {
            cliente.get("$baseUrl/ip/hotspot/user/profile").body()
        }

    // ── Helper ────────────────────────────────────────────────────

    private suspend fun <T> ejecutarRequest(bloque: suspend () -> T): ResultadoRed<T> =
        try {
            ResultadoRed.Exito(bloque())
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

---

## 3. Interfaz del Dominio

```kotlin
// domain/repository/RepositorioHotspot.kt

interface RepositorioHotspot {
    suspend fun obtenerUsuarios(): ResultadoRed<List<UsuarioHotspot>>
    suspend fun obtenerUsuario(id: String): ResultadoRed<UsuarioHotspot>
    suspend fun crearUsuario(usuario: NuevoUsuarioHotspot): ResultadoRed<UsuarioHotspot>
    suspend fun actualizarUsuario(id: String, cambios: NuevoUsuarioHotspot): ResultadoRed<Unit>
    suspend fun eliminarUsuario(id: String): ResultadoRed<Unit>
    suspend fun activarUsuario(id: String): ResultadoRed<Unit>
    suspend fun desactivarUsuario(nombre: String): ResultadoRed<Unit>
    suspend fun obtenerSesionesActivas(): ResultadoRed<List<SesionHotspotActiva>>
    suspend fun limpiarSesion(nombreUsuario: String): ResultadoRed<Unit>
    suspend fun obtenerPerfiles(): ResultadoRed<List<PerfilHotspot>>
}
```

---

## 4. Operaciones HTTP Equivalentes por Acción

| Acción | Método HTTP | Endpoint | Body |
|--------|-------------|----------|------|
| Listar usuarios | `GET` | `/ip/hotspot/user` | — |
| Obtener uno | `GET` | `/ip/hotspot/user/<id>` | — |
| Crear usuario | `PUT` | `/ip/hotspot/user` | `NuevoUsuarioHotspot` |
| Modificar usuario | `PATCH` | `/ip/hotspot/user/<id>` | campos a cambiar |
| Eliminar usuario | `DELETE` | `/ip/hotspot/user/<id>` | — |
| Sesiones activas | `GET` | `/ip/hotspot/active` | — |
| Cerrar sesión | `DELETE` | `/ip/hotspot/active/<id>` | — |
| Listar perfiles | `GET` | `/ip/hotspot/user/profile` | — |
| Listar cookies | `GET` | `/ip/hotspot/cookie` | — |
| Eliminar cookie | `DELETE` | `/ip/hotspot/cookie/<id>` | — |

> [!NOTE]
> RouterOS usa `PUT` para crear (no `POST`). `PATCH` para modificar parcialmente.
> `GET` con `?<campo>=<valor>` filtra resultados (ej. `?user=juan` filtra por usuario).

---

## 5. Filtros en GET (Query Parameters)

```kotlin
// Buscar usuario por nombre
cliente.get("$baseUrl/ip/hotspot/user") {
    parameter("name", "juan123")
}

// Buscar sesiones activas de un usuario específico
cliente.get("$baseUrl/ip/hotspot/active") {
    parameter("user", "juan123")
}

// Solo traer campos específicos (reduce payload, importante para routers con poca RAM)
cliente.get("$baseUrl/ip/hotspot/user") {
    parameter(".proplist", "name,disabled,comment,profile")
}
```

---

## 6. Caso de Uso: Crear Ticket de Acceso

```kotlin
// domain/usecase/CrearTicketHotspot.kt

class CrearTicketHotspot(
    private val repositorioHotspot: RepositorioHotspot
) {
    /**
     * Crea un usuario hotspot con fecha de vencimiento como comment.
     * El script RouterOS CorteTickets leerá el comment para cortarlo automáticamente.
     */
    suspend operator fun invoke(
        nombre: String,
        clave: String,
        perfil: String,
        fechaVencimiento: String   // "YYYY-MM-DD HH:MM:SS"
    ): ResultadoRed<UsuarioHotspot> {
        val nuevoUsuario = NuevoUsuarioHotspot(
            name = nombre,
            password = clave,
            profile = perfil,
            comment = fechaVencimiento,   // ← Protocolo compartido con script RouterOS
            disabled = "false"
        )
        return repositorioHotspot.crearUsuario(nuevoUsuario)
    }
}
```

---

## 7. Sincronización con Room (Offline-First)

```kotlin
// data/repository/HotspotOfflineFirstRepository.kt

class HotspotOfflineFirstRepository(
    private val remoto: RepositorioHotspot,
    private val dao: UsuarioHotspotDao           // Room DAO
) : RepositorioHotspot by remoto {              // Delegar todo al remoto por defecto

    /** Sobreescribir obtenerUsuarios para persistir en Room */
    override suspend fun obtenerUsuarios(): ResultadoRed<List<UsuarioHotspot>> {
        val resultado = remoto.obtenerUsuarios()
        if (resultado is ResultadoRed.Exito) {
            dao.reemplazarTodos(resultado.datos.map { it.toEntidad() })
        }
        return resultado
    }
}

// Nota: delegate pattern evita reimplementar cada método.
// El DAO solo actúa cuando la red responde. Sin red → la UI lee Room directamente.
```

---

## 8. Testing de Operaciones Hotspot

```kotlin
@Test
fun `crearUsuario retorna UsuarioHotspot con id asignado por RouterOS`() = runTest {
    val motorSimulado = MockEngine { request ->
        when {
            request.method == HttpMethod.Put -> respond(
                content = """{"\.id":"*1","name":"juan123","disabled":"false","profile":"default","comment":"2026-10-01 12:00:00"}""",
                status = HttpStatusCode.Created,
                headers = headersOf(HttpHeaders.ContentType, "application/json")
            )
            else -> respond("", HttpStatusCode.NotFound)
        }
    }

    val repo = RepositorioHotspotImpl(buildClienteConMotor(motorSimulado), BASE_URL)
    val nuevo = NuevoUsuarioHotspot("juan123", "pass1234", comment = "2026-10-01 12:00:00")
    val resultado = repo.crearUsuario(nuevo)

    assertTrue(resultado is ResultadoRed.Exito)
    assertEquals("*1", (resultado as ResultadoRed.Exito).datos.id)
    assertTrue(resultado.datos.estaActivo)
}
```

---

## 9. Árbol de Decisión — Operaciones Hotspot

```
¿Qué operación necesito?
├── Listar todos los usuarios → GET /ip/hotspot/user
│   └── Filtrar por campo → agregar ?nombre=valor al GET
├── Crear ticket de acceso → PUT /ip/hotspot/user + comment=fecha
├── Cortar acceso inmediato
│   ├── PATCH /ip/hotspot/user/<id> con disabled=true
│   └── DELETE sesiones activas + cookies
├── Ver quién está conectado ahora → GET /ip/hotspot/active
├── Ver perfiles de velocidad → GET /ip/hotspot/user/profile
└── Datos del router sin internet → leer Room (DAO local)
```

---
name: mikrotik-system-api
description: Operaciones de sistema y diagnóstico de RouterOS v7 mediante REST API desde Android/Kotlin. Cubre lectura de identidad del router, recursos del sistema (CPU, RAM, uptime), información del routerboard (modelo, firmware, serial), estado de interfaces de red, tabla ARP, logs del sistema, y reboot controlado. Usar al implementar el dashboard de estado del router, la pantalla de diagnóstico, la detección del modelo de hardware, la monitorización de recursos, o cualquier operación de `/system` y `/interface` en aplicaciones Android/Kotlin.
license: MIT
metadata:
  version: "1.0.0"
  etiquetas: [mikrotik, routeros, system, diagnostico, rest-api, android, kotlin, dashboard, v7]
compatibility: RouterOS 7.x · Ktor 3.6.x · Android API 28-37 (targetSdk 36+) · Kotlin 2.x
---

# Sistema y Diagnóstico RouterOS v7 — REST API desde Android

El módulo `/system` de RouterOS expone información de hardware, software, recursos del sistema y logs. Es la base del **dashboard de estado del router** en cualquier aplicación de gestión MikroTik.

> [!IMPORTANT]
> Los valores numéricos (CPU, RAM, uptime en segundos) llegan como **String**.
> Convertir con `.toLongOrNull() ?: 0L` para operar con ellos. Nunca asumir tipos nativos.

---

## 1. Data Classes — Modelos de Sistema

```kotlin
// core/network/mikrotik/model/ModelosSistema.kt

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

/** /system/identity */
@Serializable
data class IdentidadRouter(
    val name: String = ""
)

/** /system/resource — Estado en tiempo real del hardware */
@Serializable
data class RecursosRouter(
    val uptime: String = "0s",                          // ej. "3d2h15m"
    val version: String = "",                           // ej. "7.15 (stable)"
    @SerialName("build-time")     val buildTime: String = "",
    @SerialName("cpu-load")       val cargaCpu: String = "0",      // String, en %
    @SerialName("free-memory")    val memoriaLibre: String = "0",  // en bytes como String
    @SerialName("total-memory")   val memoriaTotal: String = "0",
    @SerialName("free-hdd-space") val espacioLibre: String = "0",
    @SerialName("total-hdd-space") val espacioTotal: String = "0",
    @SerialName("cpu-count")      val nucleosCpu: String = "1",
    @SerialName("cpu-frequency")  val frecuenciaCpu: String = "0",
    @SerialName("board-name")     val nombreBoard: String = "",    // ej. "RouterBOARD hEX"
    @SerialName("architecture-name") val arquitectura: String = "",
    val platform: String = ""
) {
    val cargaCpuInt: Int get() = cargaCpu.toIntOrNull() ?: 0
    val memoriaLibreMB: Long get() = (memoriaLibre.toLongOrNull() ?: 0L) / (1024 * 1024)
    val memoriaTotalMB: Long get() = (memoriaTotal.toLongOrNull() ?: 0L) / (1024 * 1024)
    val porcentajeMemoriaUsada: Int get() {
        val total = memoriaTotalMB
        return if (total == 0L) 0 else ((total - memoriaLibreMB) * 100 / total).toInt()
    }
}

/** /system/routerboard — Información de hardware permanente */
@Serializable
data class InfoRouterboard(
    val routerboard: String = "true",
    val model: String = "",                                      // ej. "RB750Gr3"
    @SerialName("serial-number")      val serial: String = "",
    @SerialName("firmware-type")      val tipoFirmware: String = "",
    @SerialName("factory-firmware")   val firmwareFabrica: String = "",
    @SerialName("current-firmware")   val firmwareActual: String = "",
    @SerialName("upgrade-firmware")   val firmwareUpgrade: String = ""
) {
    val tieneActualizacion: Boolean get() =
        firmwareActual.isNotEmpty() && firmwareUpgrade.isNotEmpty() &&
        firmwareActual != firmwareUpgrade
}

/** /interface — Una interfaz de red */
@Serializable
data class InterfazRed(
    @SerialName(".id")        val id: String = "",
    val name: String = "",
    val type: String = "",                    // "ether", "bridge", "wlan", etc.
    @SerialName("mac-address") val mac: String = "",
    val running: String = "false",            // "true" si tiene link
    val disabled: String = "false",
    val comment: String = "",
    @SerialName("rx-byte")  val bytesRx: String = "0",
    @SerialName("tx-byte")  val bytesTx: String = "0",
    @SerialName("rx-packet") val paquetesRx: String = "0",
    @SerialName("tx-packet") val paquetesTx: String = "0",
    @SerialName("rx-error")  val erroresRx: String = "0",
    @SerialName("tx-error")  val erroresTx: String = "0"
) {
    val estaActiva: Boolean get() = running == "true" && disabled == "false"
    val bytesRxLong: Long get() = bytesRx.toLongOrNull() ?: 0L
    val bytesTxLong: Long get() = bytesTx.toLongOrNull() ?: 0L
}

/** Entrada de la tabla ARP — /ip/arp */
@Serializable
data class EntradaArp(
    @SerialName(".id")         val id: String = "",
    val address: String = "",
    @SerialName("mac-address") val mac: String = "",
    @SerialName("interface") val iface: String = "",
    val complete: String = "false",
    val dynamic: String = "false"
)

/** Entrada de log — /log */
@Serializable
data class EntradaLog(
    @SerialName(".id")  val id: String = "",
    val time: String = "",
    val topics: String = "",
    val message: String = ""
)
```

---

## 2. Repositorio de Sistema

```kotlin
// core/network/mikrotik/RepositorioSistemaImpl.kt

import io.ktor.client.*
import io.ktor.client.call.*
import io.ktor.client.request.*
import io.ktor.http.*

class RepositorioSistemaImpl(
    private val cliente: HttpClient,
    private val baseUrl: String
) : RepositorioSistema {

    // ── Identidad y Hardware ──────────────────────────────────────

    override suspend fun obtenerIdentidad(): ResultadoRed<IdentidadRouter> =
        ejecutarRequest {
            cliente.get("$baseUrl/system/identity").body()
        }

    override suspend fun obtenerRecursos(): ResultadoRed<RecursosRouter> =
        ejecutarRequest {
            cliente.get("$baseUrl/system/resource").body()
        }

    override suspend fun obtenerInfoRouterboard(): ResultadoRed<InfoRouterboard> =
        ejecutarRequest {
            cliente.get("$baseUrl/system/routerboard").body()
        }

    // ── Interfaces ────────────────────────────────────────────────

    override suspend fun obtenerInterfaces(): ResultadoRed<List<InterfazRed>> =
        ejecutarRequest {
            cliente.get("$baseUrl/interface").body()
        }

    override suspend fun obtenerInterfaz(nombre: String): ResultadoRed<InterfazRed> =
        ejecutarRequest {
            val lista: List<InterfazRed> = cliente
                .get("$baseUrl/interface") { parameter("name", nombre) }
                .body()
            lista.first()
        }

    // ── ARP ───────────────────────────────────────────────────────

    override suspend fun obtenerTablaArp(): ResultadoRed<List<EntradaArp>> =
        ejecutarRequest {
            cliente.get("$baseUrl/ip/arp").body()
        }

    // ── Logs ──────────────────────────────────────────────────────

    /**
     * Obtiene las últimas N entradas del log del sistema.
     * RouterOS no soporta paginación nativa; se limita en cliente.
     */
    override suspend fun obtenerLogs(limite: Int = 50): ResultadoRed<List<EntradaLog>> =
        ejecutarRequest {
            val todos: List<EntradaLog> = cliente
                .get("$baseUrl/log").body()
            todos.takeLast(limite)  // Nota: no hay param de limit en REST, filtrar en cliente
        }

    /** Filtrar logs por tópico (ej. "hotspot", "system", "warning") */
    override suspend fun obtenerLogsPorTopico(topico: String): ResultadoRed<List<EntradaLog>> =
        ejecutarRequest {
            val todos: List<EntradaLog> = cliente.get("$baseUrl/log").body()
            todos.filter { it.topics.contains(topico, ignoreCase = true) }
        }

    // ── Acciones de Sistema ───────────────────────────────────────

    /**
     * Reinicia el router. La respuesta puede no llegar (conexión cae con el reboot).
     * Manejar el timeout como éxito silencioso.
     */
    override suspend fun reiniciarRouter(): ResultadoRed<Unit> =
        try {
            cliente.post("$baseUrl/system/reboot")
            ResultadoRed.Exito(Unit)
        } catch (e: HttpRequestTimeoutException) {
            ResultadoRed.Exito(Unit)  // Timeout esperado: el router se está reiniciando
        } catch (e: Exception) {
            ResultadoRed.Error.Desconocido(e.message ?: "Error al reiniciar")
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
            ResultadoRed.Error.Desconocido(e.message ?: "Error de red")
        }
}
```

---

## 3. Interfaz del Dominio

```kotlin
// domain/repository/RepositorioSistema.kt

interface RepositorioSistema {
    suspend fun obtenerIdentidad(): ResultadoRed<IdentidadRouter>
    suspend fun obtenerRecursos(): ResultadoRed<RecursosRouter>
    suspend fun obtenerInfoRouterboard(): ResultadoRed<InfoRouterboard>
    suspend fun obtenerInterfaces(): ResultadoRed<List<InterfazRed>>
    suspend fun obtenerInterfaz(nombre: String): ResultadoRed<InterfazRed>
    suspend fun obtenerTablaArp(): ResultadoRed<List<EntradaArp>>
    suspend fun obtenerLogs(limite: Int = 50): ResultadoRed<List<EntradaLog>>
    suspend fun obtenerLogsPorTopico(topico: String): ResultadoRed<List<EntradaLog>>
    suspend fun reiniciarRouter(): ResultadoRed<Unit>
}
```

---

## 4. Caso de Uso: Snapshot de Estado del Router (Dashboard)

```kotlin
// domain/usecase/ObtenerEstadoRouter.kt

/**
 * Agrega identidad + recursos + routerboard en una sola llamada compuesta.
 * Usado por el ViewModel del dashboard principal.
 */
class ObtenerEstadoRouter(
    private val repositorioSistema: RepositorioSistema
) {
    data class EstadoRouter(
        val nombre: String,
        val modelo: String,
        val version: String,
        val cargaCpu: Int,
        val memoriaUsadaPct: Int,
        val uptime: String,
        val serial: String,
        val tieneActualizacionFirmware: Boolean
    )

    suspend operator fun invoke(): ResultadoRed<EstadoRouter> {
        val identidad = repositorioSistema.obtenerIdentidad()
        val recursos = repositorioSistema.obtenerRecursos()
        val board = repositorioSistema.obtenerInfoRouterboard()

        // Cualquier error en las 3 llamadas propaga el error
        if (identidad is ResultadoRed.Error) return identidad
        if (recursos is ResultadoRed.Error) return recursos
        if (board is ResultadoRed.Error) return board

        val i = (identidad as ResultadoRed.Exito).datos
        val r = (recursos as ResultadoRed.Exito).datos
        val b = (board as ResultadoRed.Exito).datos

        return ResultadoRed.Exito(
            EstadoRouter(
                nombre = i.name,
                modelo = r.nombreBoard.ifEmpty { b.model },
                version = r.version,
                cargaCpu = r.cargaCpuInt,
                memoriaUsadaPct = r.porcentajeMemoriaUsada,
                uptime = r.uptime,
                serial = b.serial,
                tieneActualizacionFirmware = b.tieneActualizacion
            )
        )
    }
}
```

---

## 5. Referencia Completa de Endpoints de Sistema

| Endpoint REST | Descripción | Método |
|---------------|-------------|--------|
| `/system/identity` | Nombre del router | `GET` / `PATCH` |
| `/system/resource` | CPU, RAM, uptime, versión | `GET` |
| `/system/routerboard` | Modelo, serial, firmware | `GET` |
| `/system/reboot` | Reiniciar el router | `POST` |
| `/system/package/update` | Verificar actualizaciones RouterOS | `GET` |
| `/system/clock` | Fecha/hora del sistema | `GET` / `PATCH` |
| `/system/ntp/client` | Configuración NTP | `GET` / `PATCH` |
| `/interface` | Todas las interfaces | `GET` |
| `/interface/<id>` | Interfaz específica | `GET` / `PATCH` |
| `/ip/address` | Direcciones IP asignadas | `GET` |
| `/ip/arp` | Tabla ARP | `GET` |
| `/ip/route` | Tabla de rutas | `GET` |
| `/log` | Log del sistema | `GET` |

---

## 6. Monitoreo Periódico con WorkManager

```kotlin
// data/sync/TrabajadorMonitoreoRouter.kt

@HiltWorker
class TrabajadorMonitoreoRouter @AssistedInject constructor(
    @Assisted context: Context,
    @Assisted params: WorkerParameters,
    private val repositorioSistema: RepositorioSistema,
    private val dao: EstadoRouterDao
) : CoroutineWorker(context, params) {

    override suspend fun doWork(): Result {
        return when (val resultado = repositorioSistema.obtenerRecursos()) {
            is ResultadoRed.Exito -> {
                dao.guardarSnapshot(resultado.datos.toEntidad())
                Result.success()
            }
            is ResultadoRed.Error.SinConexion -> Result.retry()
            else -> Result.failure()
        }
    }
}

// Programar cada 5 minutos:
// WorkManager.getInstance(context)
//     .enqueueUniquePeriodicWork(
//         "monitoreo-router",
//         ExistingPeriodicWorkPolicy.KEEP,
//         PeriodicWorkRequestBuilder<TrabajadorMonitoreoRouter>(5, TimeUnit.MINUTES).build()
//     )
```

---

## 7. Testing del Repositorio de Sistema

```kotlin
@Test
fun `obtenerRecursos parsea cargaCpu y memoriaLibre como Int y Long`() = runTest {
    val json = """
        {
            "uptime": "2d15h30m",
            "version": "7.15 (stable)",
            "cpu-load": "23",
            "free-memory": "52428800",
            "total-memory": "67108864",
            "board-name": "RouterBOARD hEX",
            "architecture-name": "mipsbe"
        }
    """.trimIndent()

    val motorSimulado = MockEngine { _ ->
        respond(content = json, status = HttpStatusCode.OK,
            headers = headersOf(HttpHeaders.ContentType, "application/json"))
    }

    val repo = RepositorioSistemaImpl(buildClienteConMotor(motorSimulado), BASE_URL)
    val resultado = repo.obtenerRecursos()

    assertTrue(resultado is ResultadoRed.Exito)
    val datos = (resultado as ResultadoRed.Exito).datos
    assertEquals(23, datos.cargaCpuInt)
    assertEquals(50L, datos.memoriaLibreMB)     // 52428800 / (1024*1024) = 50 MB
    assertEquals(64L, datos.memoriaTotalMB)
    assertEquals(21, datos.porcentajeMemoriaUsada)  // (64-50)*100/64 = 21%
}

@Test
fun `reiniciarRouter maneja timeout como exito silencioso`() = runTest {
    val motorTimeout = MockEngine { _ ->
        throw HttpRequestTimeoutException("", null)
    }
    val repo = RepositorioSistemaImpl(buildClienteConMotor(motorTimeout), BASE_URL)
    val resultado = repo.reiniciarRouter()

    assertTrue(resultado is ResultadoRed.Exito)  // Timeout = router reiniciando = OK
}
```

---

## 8. Árbol de Decisión — Operaciones de Sistema

```
¿Qué información necesito del router?
├── Nombre/identidad del router → GET /system/identity
├── CPU, RAM, uptime, versión OS → GET /system/resource
├── Modelo, serial, firmware → GET /system/routerboard
├── Estado de interfaces (link up/down) → GET /interface
├── Quién está conectado a qué IP → GET /ip/arp
├── Qué pasó en el router (diagnóstico) → GET /log
│   └── Filtrar por hotspot → filtrar topics.contains("hotspot")
├── Cambiar nombre del router → PATCH /system/identity
└── Reiniciar router → POST /system/reboot
    └── Timeout al responder es NORMAL — manejar como éxito

¿El campo numérico no convierte?
└── Es String → usar .toIntOrNull() ?: 0 o .toLongOrNull() ?: 0L

¿Campos desconocidos en el JSON rompem el parsing?
└── Verificar ignoreUnknownKeys = true en el cliente Json
```

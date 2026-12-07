# Referencia: PowerSync — Entorno de Desarrollo Local

Guía de rutinas diarias y configuración del entorno Local-First con PowerSync y Supabase.

---

## 🚀 Rutina de inicio (cada mañana)

### 1. Iniciar Docker Desktop

Asegúrate de que Docker esté corriendo en segundo plano antes de continuar.

### 2. Verificar la IP local

Como la app usa un **teléfono físico**, necesitas la IP actual de tu PC.

```powershell
# Ejecutar en PowerShell
ipconfig
# Buscar: Adaptador de Ethernet Wi-Fi → Dirección IPv4
# Ejemplo: 192.168.123.35
```

### 3. Levantar los servicios

```bash
# Terminal 1: Supabase
npx supabase start

# Terminal 2: PowerSync
cd Tools/LocalDev/PowerSync
docker-compose up -d
```

### 4. Verificar que todo esté activo

```
# Desde el navegador o curl:
http://localhost:8088/probes/liveness
# Debe responder: {"status":"ok"}

# Panel de Supabase local:
http://localhost:54323
```

---

## 🛡️ Configuración de red y seguridad

### Abrir puertos en el Firewall de Windows (ejecutar como Administrador)

```powershell
# Supabase API
New-NetFirewallRule -DisplayName "LocalFirst-Supabase" `
    -Direction Inbound -LocalPort 54321 -Protocol TCP -Action Allow

# PowerSync
New-NetFirewallRule -DisplayName "LocalFirst-PowerSync" `
    -Direction Inbound -LocalPort 8088 -Protocol TCP -Action Allow
```

> Ejecutar solo una vez por PC. Si cambias de máquina, repetir.

### Modo de red WSL2

El archivo `.wslconfig` usa `networkingMode=mirrored`. Esto comparte automáticamente la IP `192.168.X.X` entre Windows y los contenedores Docker/Linux, sin configuración adicional.

---

## 🔄 Cuando la IP cambia

Si el router asigna una nueva IP al PC, actualizar en **dos archivos** del proyecto Android:

### `SupabaseManager.kt`

```kotlin
// Buscar esta línea y cambiar la IP
private const val SUPABASE_URL = "http://192.168.X.X:54321"
```

### `SupabaseConnector.kt`

```kotlin
// Buscar esta línea y cambiar la IP
override val endpoint = "http://192.168.X.X:8088"
```

> Tip: Puedes crear un archivo `.env` o constante de configuración centralizada para no repetir la IP en dos lugares.

---

## 🧹 Ciclo de mantenimiento del esquema

Cuando se modifiquen las migraciones SQL en Supabase, seguir este orden exacto:

```bash
# Paso 1: Resetear la base de datos local (borra y recrea todo el esquema)
npx supabase db reset

# Paso 2: Reiniciar PowerSync para que reconozca los nuevos schemas
docker-compose restart powersync

# Paso 3: Verificar que PowerSync reconoce las nuevas tablas
# Abrir: http://localhost:8088/probes/liveness
```

**Paso 4 (código):** Actualizar el `AppSchema` en `PowerSyncManager.kt`:

```kotlin
// Agregar la nueva tabla o columna
val AppSchema = Schema(
    Table(
        name = "nueva_tabla",
        columns = listOf(
            Column.text("nueva_columna"),
            Column.text("updated_at")
        )
    ),
    // ... tablas existentes
)
```

> ⚠️ Si omites el Paso 4, PowerSync **ignorará silenciosamente** la nueva columna.

---

## 📋 Checklist de inicio de sesión de desarrollo

```
[ ] Docker Desktop está corriendo
[ ] IP local verificada con ipconfig
[ ] npx supabase start ejecutado (ver: http://localhost:54323)
[ ] docker-compose up -d ejecutado en Tools/LocalDev/PowerSync
[ ] http://localhost:8088/probes/liveness responde OK
[ ] SupabaseManager.kt tiene la IP correcta
[ ] SupabaseConnector.kt tiene la IP correcta
[ ] Teléfono físico conectado a la misma red Wi-Fi que el PC
```

---

## Puertos del entorno local

| Servicio             | Puerto | URL                                     |
| -------------------- | ------ | --------------------------------------- |
| Supabase API         | 54321  | `http://localhost:54321`                |
| Supabase Studio      | 54323  | `http://localhost:54323`                |
| PowerSync            | 8088   | `http://localhost:8088`                 |
| PostgreSQL (directo) | 54322  | `postgresql://localhost:54322/postgres` |

---

## Comandos útiles de mantenimiento

```bash
# Ver logs de PowerSync en tiempo real
docker-compose logs -f powersync

# Ver logs de Supabase
npx supabase logs

# Detener todos los servicios
npx supabase stop
docker-compose down

# Verificar estado de contenedores
docker ps

# Restaurar esquema + datos de seed
npx supabase db reset
```

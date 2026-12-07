---
name: mikrotik-scripting
description: Motor de scripting RouterOS v7 (RouterOS 7.24+ / 7.25+). Sintaxis nativa .rsc, variables locales y globales, arrays, control de flujo (:if, :foreach, :while), manejo de errores (:do on-error), cálculo de fechas con epoch, manipulación de strings, /system scheduler, /tool fetch para webhooks y almacenamiento offline. Usar al escribir, depurar, optimizar o analizar scripts de RouterOS, automatizar tareas, crear schedulers o integrar el router con APIs externas.
license: MIT
metadata:
  version: "1.0.0"
  etiquetas: [mikrotik, routeros, scripting, scheduler, automation, v7]
compatibility: RouterOS 7.x (actualizado a 7.24 LTS / 7.25 Stable) · Modelos: hEX, hAP, RB, CCR, CHR
---

# Scripting RouterOS v7 — Guía y Patrones

RouterOS ejecuta scripts línea a línea. El prefijo `/` navega a un menú (e.g. `/ip firewall filter`); los dos puntos `:` introducen comandos internos del lenguaje (`:local`, `:if`, `:foreach`).

---

## 1. Variables y Tipos de Datos

### Variables Locales vs Globales

| Tipo | Alcance | Persistencia |
|---|---|---|
| `:local` | Solo dentro del script actual | Se destruye al terminar |
| `:global` | Entre scripts y schedulers en ejecución | Persiste mientras el router no reinicie |

```routeros
# Local: solo disponible en este script
:local nombrePlan "Diarios";
:local duracion 86400;

# Global: compartida entre scripts (patrón para compartir estado)
:global uName;
:global uPlan;
:global uMac;
:global uDuracion;
:global workerHost "172.16.40.11:8787";
```

> [!IMPORTANT]
> Las variables globales deben declararse con `:global` en CADA script que las use, incluso si ya existen. Esto las "importa" al scope local del script.

### Tipos de Datos

```routeros
:local texto    "hola mundo";      # str
:local numero   1024;              # num
:local bandera  true;              # bool
:local ipAddr   172.16.30.1;       # ip
:local arreglo  {"a";"b";"c"};     # array
:local nada;                       # nil (sin valor asignado)

# Verificar tipo en tiempo de ejecución
:if ([:type $texto] = "str") do={ :put "Es string" };
:if ([:type $nada] = "nil") do={ :put "Es nil" };
```

---

## 2. Manipulación de Strings

```routeros
:local fecha "2026-08-24 16:30:00";

# Extraer substrings con [:pick]
:local year  [:pick $fecha 0 4];   # "2026"
:local mes   [:pick $fecha 5 7];   # "08"
:local dia   [:pick $fecha 8 10];  # "24"

# Longitud de string
:local largo [:len $fecha];        # 19

# Convertir a número
:local año [:tonum $year];         # 2026

# Concatenar
:local resultado ("Año: " . $year . " Mes: " . $mes);

# Comparación de strings (ejemplo de comparación de expiración)
:if ($currentDateTime >= $uComment) do={ ... };
```

### Normalizar Formato de Fecha (RouterOS v6 vs v7)

RouterOS v7 usa `YYYY-MM-DD`; v6 usa `mmm/DD/YYYY`. Este patrón normaliza ambos:

```routeros
:local cDate [/system clock get date];
:local y  [:pick $cDate 0 4];
:local MM [:pick $cDate 5 7];
:local DD [:pick $cDate 8 10];

# Detectar formato v6 (usa "/" como separador en posición 4)
:if ([:pick $cDate 4] = "/") do={
    :local months {"jan"="01";"feb"="02";"mar"="03";"apr"="04";"may"="05";"jun"="06";"jul"="07";"aug"="08";"sep"="09";"oct"="10";"nov"="11";"dec"="12"};
    :local mLow [:lower [:pick $cDate 0 3]];
    :set MM ($months->$mLow);
    :set DD [:pick $cDate 4 6];
    :set y  [:pick $cDate 7 11];
};
:local fechaNormalizada "$y-$MM-$DD";
```

---

## 3. Control de Flujo

### Condicional `:if`

```routeros
:local nivel "Diarios";

:if ($nivel = "Diarios") do={
    :put "Plan de 1 día";
} else={
    :put "Otro plan";
};
```

### Bucle `:foreach` (ejemplo: corte de tickets vencidos)

```routeros
/ip hotspot user;
:foreach u in=[find disabled=no] do={
    :local uComment [get $u comment];

    # Verificar que el campo comment tiene formato fecha YYYY-MM-DD HH:MM:SS
    :if ([:type $uComment] = "str" and [:len $uComment] = 19 and [:pick $uComment 4 5] = "-" and [:pick $uComment 7 8] = "-") do={
        :if ($currentDateTime >= $uComment) do={
            :local uName [get $u name];
            disable $u;
            /ip hotspot active remove [/ip hotspot active find user=$uName];
            /ip hotspot cookie remove [/ip hotspot cookie find user=$uName];
            :log warning ("HOTSPOT: Ticket vencido. Usuario '$uName' cortado. Límite: $uComment");
        }
    }
};
```

### Bucle `:while`

```routeros
:local intentos 0;
:while ($intentos < 3) do={
    :set intentos ($intentos + 1);
    :put "Intento: $intentos";
};
```

---

## 4. Manejo de Errores (`:do {} on-error={}`)

El script RouterOS detiene su ejecución ante cualquier error de runtime. El bloque `on-error` previene esto.

```routeros
# Patrón defensivo: leer variable que podría no existir
:local uComment "";
:do {
    :set uComment [/ip hotspot user get [find name=$uName] comment];
} on-error={
    # Si el usuario no existe o el campo está vacío, uComment queda ""
};

# Patrón de fetch con fallback offline
:do {
    /tool fetch http-method=post \
        http-header-field="Content-Type: application/json" \
        http-data=$payload \
        url="http://$workerHost/registro" \
        keep-result=no;
    :log warning ("Venta registrada en la nube.");
} on-error={
    :log warning ("Fallo al conectar con API. Guardando offline.");
    :local fileContent "";
    :do {
        :set fileContent [/file get ventas_offline.txt contents];
    } on-error={
        /file print file=ventas_offline.txt;
        /file set ventas_offline.txt contents="";
    };
    /file set ventas_offline.txt contents="$fileContent$offlineData\n";
};
```

---

## 5. Cálculo de Fechas con Epoch (Activar Tickets con Expiración Exacta)

RouterOS v7 expone `[:timestamp]` (epoch Unix). Este fragmento calcula la fecha exacta de expiración desde epoch:

```routeros
:local offset [/system clock get gmt-offset];
# Convertir offset sin signo a firmado (workaround de entero 32-bit)
:if ($offset > 0x7FFFFFFF) do={ :set offset ($offset - 0x100000000) };

:local targetEpoch ([:tonum [:timestamp]] + $offset + $uDuracion + 60);

# Algoritmo Gregoriano: epoch → YYYY-MM-DD HH:MM:SS
:local z (($targetEpoch / 86400) + 719468);
:local tempZ $z;
:if ($z < 0) do={ :set tempZ ($z - 146096) };
:local era ($tempZ / 146097);
:local doe ($z - $era * 146097);
:local yoe (($doe - $doe/1460 + $doe/36524 - $doe/146096) / 365);
:local y ($yoe + $era * 400);
:local doy ($doe - (365*$yoe + $yoe/4 - $yoe/100));
:local mp ((5*$doy + 2)/153);
:local d ($doy - (153*$mp + 2)/5 + 1);
:local m 0;
:if ($mp < 10) do={ :set m ($mp + 3) } else={ :set m ($mp - 9) };
:if ($m <= 2) do={ :set y ($y + 1) };

# Formatear con cero inicial
:local MM "$m"; :if ($m < 10) do={:set MM "0$m"};
:local DD "$d"; :if ($d < 10) do={:set DD "0$d"};
:local timeSecs ($targetEpoch % 86400);
:local h ($timeSecs / 3600);
:local min (($timeSecs % 3600) / 60);
:local s ($timeSecs % 60);
:local HH "$h"; :if ($h < 10) do={:set HH "0$h"};
:local mm "$min"; :if ($min < 10) do={:set mm "0$min"};
:local ss "$s"; :if ($s < 10) do={:set ss "0$s"};

:local targetDateTime "$y-$MM-$DD $HH:$mm:$ss";
```

---

## 6. `/tool fetch` y Procesamiento JSON Nativo (`:serialize` / `:deserialize`)

RouterOS v7 incluye comandos nativos para serializar y deserializar JSON directamente a arrays:

```routeros
# Serializar Array a JSON para POST
:local datos {evento="venta"; usuario=$uName; plan=$uPlan; timestamp=[:timestamp]};
:local payload [:serialize to=json $datos];

:do {
    /tool fetch \
        http-method=post \
        http-header-field="Content-Type: application/json" \
        http-data=$payload \
        url="http://servidor-local:8787/api/venta" \
        keep-result=no;
} on-error={
    :log error "Fallo al enviar webhook.";
};

# GET y Deserializar respuesta JSON nativamente
:local res [/tool fetch url="http://api.example.com/status" as-value output=user];
:if ($res->"status" = "finished") do={
    :local jsonStr ($res->"data");
    :local datosParseados [:deserialize from=json $jsonStr];
    :local estado ($datosParseados->"estado");
    :log info ("Estado remoto: " . $estado);
};
```

---

## 7. `/system scheduler` — Automatización Periódica

```routeros
# Ejecutar cada 5 minutos desde el inicio
/system scheduler
add name=Schedule-CorteTickets \
    on-event=CorteTickets \
    interval=5m \
    start-time=startup \
    policy=read,write;

# Ejecutar diariamente a las 00:05
add name=Schedule-CorteDHCP \
    on-event=CorteDHCP \
    interval=1d \
    start-date=2026-01-01 \
    start-time=00:05:00 \
    policy=read,write;
```

> [!TIP]
> Siempre incluir validación del reloj NTP al inicio de schedulers críticos para evitar cortes falsos por desincronización:
> ```routeros
> :local currentYear [:pick [/system clock get date] 0 4];
> :if ($currentYear < 2026) do={
>     :log error "Reloj desincronizado. Abortando.";
>     :error "Reloj desincronizado.";
> };
> ```

---

## 8. Árbol de Decisión para Scripting

```
¿Qué necesito hacer?
├── Tarea periódica → /system scheduler + script
├── Reacción a evento de usuario → Hotspot on-login / on-logout
├── Llamar a API externa → /tool fetch con :do on-error
├── Calcular fecha de expiración → Algoritmo epoch (sección 5)
├── Leer/modificar entidades → :foreach + [get] + [set]
└── Depurar → :log warning/info/error + /log print
```

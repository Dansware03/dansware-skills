---
name: mikrotik-traffic-qos
description: Gestión de ancho de banda y calidad de servicio (QoS) en RouterOS v7. Cubre PCQ (Per Connection Queue) para reparto equitativo, Queue Tree jerárquico con HTB, marcado de paquetes con Mangle por segmento/prioridad (Gaming VIP, MGMT, Planes ISP), límites garantizados (limit-at) y máximos (max-limit), y el algoritmo CAKE para eliminar bufferbloat. Usar al diseñar planes de velocidad, priorizar tráfico, crear colas por tipo de cliente o implementar QoS en ISP/Hotspot.
license: MIT
metadata:
  version: "1.0.0"
  etiquetas: [mikrotik, routeros, qos, queues, pcq, htb, cake, mangle, bandwidth, v7]
compatibility: RouterOS 7.x (actualizado a 7.24 LTS / 7.25 Stable) · Modelos: hEX, hAP, RB, CCR, CHR
---

# QoS y Gestión de Ancho de Banda en RouterOS v7

---

## 1. Conceptos Clave Antes de Empezar

| Concepto | Definición |
|---|---|
| `max-limit` | Velocidad máxima absoluta (no puede superarse) |
| `limit-at` | Velocidad **garantizada** en momentos de congestión |
| `priority` | 1 = mayor prioridad, 8 = menor (en Queue Tree) |
| `burst-limit` | Velocidad pico durante ráfaga inicial |
| `burst-threshold` | Velocidad a partir de la cual inicia el control de burst |
| `burst-time` | Tiempo máximo que puede sostenerse el burst |
| **PCQ** | Divide el ancho de banda equitativamente entre todos los flujos del segmento |
| **HTB** | Hierarchical Token Bucket — árbol jerárquico de colas |

> [!IMPORTANT]
> **FastTrack y Queues son incompatibles.** Si FastTrack está activo, las conexiones aceleradas saltan completamente Queue Tree y Simple Queues. Para usar QoS en RouterOS v7, debes desactivar FastTrack o excluir el tráfico que quieres controlar.

---

## 2. PCQ — Per Connection Queue (Reparto Equitativo)

PCQ divide el ancho de banda entre todos los usuarios del mismo segmento. Ideal para ISPs con múltiples clientes en la misma subred.

```routeros
# Definición de tipos PCQ por segmento
/queue type

# PCQ para clientes internos (30 Mbps down / 15 Mbps up por flujo)
add name=PCQ-Internos-DOWN  kind=pcq pcq-classifier=dst-address pcq-rate=30M pcq-limit=250KiB pcq-total-limit=30000KiB;
add name=PCQ-Internos-UP    kind=pcq pcq-classifier=src-address pcq-rate=15M pcq-limit=250KiB pcq-total-limit=30000KiB;

# PCQ para ventas fijas (mensuales + semanales)
add name=PCQ-VentasFijas-DOWN kind=pcq pcq-classifier=dst-address pcq-rate=20M pcq-limit=300KiB pcq-total-limit=30000KiB;
add name=PCQ-VentasFijas-UP   kind=pcq pcq-classifier=src-address pcq-rate=10M pcq-limit=300KiB pcq-total-limit=30000KiB;

# PCQ para diarios (tickets)
add name=PCQ-Diarios-DOWN kind=pcq pcq-classifier=dst-address pcq-rate=16M pcq-limit=200KiB pcq-total-limit=30000KiB;
add name=PCQ-Diarios-UP   kind=pcq pcq-classifier=src-address pcq-rate=8M  pcq-limit=200KiB pcq-total-limit=30000KiB;

# PCQ para gratis/nodos (limitado)
add name=PCQ-Gratis-DOWN kind=pcq pcq-classifier=dst-address pcq-rate=12M pcq-limit=100KiB pcq-total-limit=10000KiB;
add name=PCQ-Gratis-UP   kind=pcq pcq-classifier=src-address pcq-rate=6M  pcq-limit=100KiB pcq-total-limit=10000KiB;
```

---

## 3. Queue Tree — Árbol Jerárquico con Prioridades

El Queue Tree requiere que los paquetes estén previamente marcados con `/ip firewall mangle`.

```routeros
/queue tree

# Raíz: límite total del enlace (ajustar según capacidad real del ISP, ~90-95%)
add name=Total-Download parent=global max-limit=600M queue=default;
add name=Total-Upload   parent=global max-limit=600M queue=default;

# Prioridad 1 — VIP Gaming (latencia crítica, garantizado 15 Mbps, máximo 15 Mbps)
add name=D-Q0-Gaming parent=Total-Download priority=1 limit-at=15M max-limit=15M  packet-mark=pkt-gaming-down;
add name=U-Q0-Gaming parent=Total-Upload   priority=1 limit-at=15M max-limit=15M  packet-mark=pkt-gaming-up;

# Prioridad 1 — MGMT (gestión interna, alta prioridad)
add name=D-Q1-MGMT parent=Total-Download priority=1 limit-at=20M max-limit=50M   packet-mark=pkt-mgmt-down;
add name=U-Q1-MGMT parent=Total-Upload   priority=1 limit-at=20M max-limit=50M   packet-mark=pkt-mgmt-up;

# Prioridad 2 — Internos (dispositivos de la empresa)
add name=D-Q2-Internos parent=Total-Download priority=2 limit-at=30M  max-limit=100M  packet-mark=pkt-internos-down  queue=PCQ-Internos-DOWN;
add name=U-Q2-Internos parent=Total-Upload   priority=2 limit-at=15M  max-limit=50M   packet-mark=pkt-internos-up    queue=PCQ-Internos-UP;

# Prioridad 3 — Ventas Fijas (mensuales + semanales)
add name=D-Q3-VentasFijas parent=Total-Download priority=3 limit-at=100M max-limit=300M packet-mark=pkt-ventasfijas-down queue=PCQ-VentasFijas-DOWN;
add name=U-Q3-VentasFijas parent=Total-Upload   priority=3 limit-at=50M  max-limit=150M packet-mark=pkt-ventasfijas-up   queue=PCQ-VentasFijas-UP;

# Prioridad 4 — Diarios (tickets de acceso temporal)
add name=D-Q4-Diarios parent=Total-Download priority=4 limit-at=50M max-limit=200M packet-mark=pkt-diarios-down queue=PCQ-Diarios-DOWN;
add name=U-Q4-Diarios parent=Total-Upload   priority=4 limit-at=20M max-limit=100M packet-mark=pkt-diarios-up   queue=PCQ-Diarios-UP;

# Sin prioridad — Gratis/Nodos (best effort, limitado)
add name=D-Q8-Gratis parent=Total-Download limit-at=2M max-limit=20M packet-mark=pkt-gratis-down queue=PCQ-Gratis-DOWN;
add name=U-Q8-Gratis parent=Total-Upload   limit-at=8M max-limit=10M packet-mark=pkt-gratis-up   queue=PCQ-Gratis-UP;
```

---

## 4. Mangle — Marcado de Paquetes para Queue Tree

El marcado es el paso previo obligatorio. Sin marks, Queue Tree no funciona.

```routeros
/ip firewall mangle

# --- Gaming VIP (puertos UDP específicos + Address-List de servidores) ---
add chain=prerouting action=mark-connection new-connection-mark=conn-gaming \
    dst-port=3074,3478-3479,3659,5000-5500,7000-7500 protocol=udp comment="Mark Conn - Gaming (Part 1)";
add chain=prerouting action=mark-connection new-connection-mark=conn-gaming \
    dst-port=9000-9100,10001-10010,27000-27050,30000-30015 protocol=udp comment="Mark Conn - Gaming (Part 2)";
add chain=prerouting action=mark-connection new-connection-mark=conn-gaming \
    dst-address-list=IPs-Servidores-Gaming comment="Mark Conn - Gaming por IP/Dominio";
add chain=prerouting action=mark-packet new-packet-mark=pkt-gaming-up passthrough=no \
    connection-mark=conn-gaming in-interface-list=LAN;
add chain=postrouting action=mark-packet new-packet-mark=pkt-gaming-down passthrough=no \
    connection-mark=conn-gaming out-interface-list=LAN;

# --- MGMT ---
add chain=prerouting action=mark-connection new-connection-mark=conn-mgmt src-address=172.16.5.0/24;
add chain=prerouting action=mark-packet new-packet-mark=pkt-mgmt-up passthrough=no \
    connection-mark=conn-mgmt src-address=172.16.5.0/24;
add chain=postrouting action=mark-packet new-packet-mark=pkt-mgmt-down passthrough=no \
    connection-mark=conn-mgmt dst-address=172.16.5.0/24;

# --- Ventas Fijas (Mensuales + Semanales) ---
add chain=prerouting action=mark-connection new-connection-mark=conn-ventasfijas \
    src-address-list=IPs-Ventas-Fijas;
add chain=prerouting action=mark-packet new-packet-mark=pkt-ventasfijas-up passthrough=no \
    connection-mark=conn-ventasfijas src-address-list=IPs-Ventas-Fijas;
add chain=postrouting action=mark-packet new-packet-mark=pkt-ventasfijas-down passthrough=no \
    connection-mark=conn-ventasfijas dst-address-list=IPs-Ventas-Fijas;

# --- Diarios ---
add chain=prerouting action=mark-connection new-connection-mark=conn-diarios \
    src-address-list=IPs-Diarios;
add chain=prerouting action=mark-packet new-packet-mark=pkt-diarios-up passthrough=no \
    connection-mark=conn-diarios src-address-list=IPs-Diarios;
add chain=postrouting action=mark-packet new-packet-mark=pkt-diarios-down passthrough=no \
    connection-mark=conn-diarios dst-address-list=IPs-Diarios;

# --- Gratis ---
add chain=prerouting action=mark-connection new-connection-mark=conn-gratis \
    src-address-list=IPs-Gratuitos;
add chain=prerouting action=mark-packet new-packet-mark=pkt-gratis-up passthrough=no \
    connection-mark=conn-gratis src-address-list=IPs-Gratuitos;
add chain=postrouting action=mark-packet new-packet-mark=pkt-gratis-down passthrough=no \
    connection-mark=conn-gratis dst-address-list=IPs-Gratuitos;
```

---

## 5. Simple Queues — Por IP o Rango (Plan Individual)

Para asignar velocidades específicas a un cliente puntual (no un segmento completo):

```routeros
/queue simple

# Plan: 10 Mbps down / 5 Mbps up para una IP específica
add name=cliente-172.16.10.55 \
    target=172.16.10.55 \
    max-limit=5M/10M \
    comment="Cliente Juan - Plan Mensual 10M";

# Con burst: 20 Mbps por 10 segundos si está por debajo de 8 Mbps
add name=cliente-con-burst \
    target=172.16.20.30 \
    max-limit=5M/10M \
    burst-limit=10M/20M \
    burst-threshold=4M/8M \
    burst-time=10s/10s \
    comment="Cliente con burst inicial";
```

---

## 6. CAKE — Algoritmo Moderno Anti-Bufferbloat (RouterOS v7)

CAKE es la solución moderna para eliminar latencia por bufferbloat en el enlace WAN. Reemplaza configuraciones complejas de HTB+FQ_CODEL.

```routeros
# Definir tipo de cola CAKE
/queue type
add name=CAKE-WAN kind=cake cake-rtt=100ms;

# Aplicar CAKE a la interfaz WAN en Simple Queue
/queue simple
add name=Control-WAN \
    target=0.0.0.0/0 \
    interface=ether1 \
    max-limit=95M/95M \
    queue=CAKE-WAN/CAKE-WAN \
    comment="CAKE en WAN: Anti-bufferbloat. Ajustar max-limit al 90-95% del enlace real";
```

> [!TIP]
> Configurar `max-limit` al **90-95% de la velocidad real del enlace** para que CAKE (no el ISP) controle la congestión y pueda priorizar el tráfico efectivamente.

---

## 7. Hotspot — Perfil con Pool y Velocidad por Plan

```routeros
/ip hotspot user profile

# Plan Diarios: pool de IPs propias, idle y keepalive controlados, on-login a script
add name=Diarios \
    address-pool=pool-diarios \
    idle-timeout=30m \
    keepalive-timeout=10m \
    mac-cookie-timeout=1d \
    status-autorefresh=5m \
    on-login=":do { :global uName $user; :global uPlan \"Diarios\"; :global uDuracion 86400; :global uMac $\"mac-address\"; /system script run ActivarTicket; } on-error={};";

# Plan Semanales
add name=Semanales \
    address-pool=pool-semanales \
    idle-timeout=30m \
    keepalive-timeout=10m \
    mac-cookie-timeout=52w1d \
    on-login=":do { :global uName $user; :global uPlan \"Semanales\"; :global uDuracion 604800; :global uMac $\"mac-address\"; /system script run ActivarTicket; } on-error={};";
```

---

## 8. Árbol de Decisión — QoS

```
¿Qué necesito hacer?
├── Control equitativo entre MUCHOS usuarios en un segmento → PCQ (sección 2)
├── Priorizar tipos de tráfico (Gaming > VoIP > Navegación > P2P) → Queue Tree + Mangle (sección 3 + 4)
├── Velocidad fija para UN cliente o IP específica → Simple Queue (sección 5)
├── Reducir latencia en el enlace WAN (bufferbloat) → CAKE (sección 6)
├── Control de velocidad por plan Hotspot → Hotspot User Profile (sección 7)
└── ¿FastTrack activado? → Desactivar o excluir el tráfico a controlar antes de configurar queues
```

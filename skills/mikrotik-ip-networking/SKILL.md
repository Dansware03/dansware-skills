---
name: mikrotik-ip-networking
description: Diseño, planificación y configuración de redes IPv4 e IPv6 en RouterOS v7. Cubre subnetting CIDR, IP Pools segmentados por plan/VLAN, DHCP Server y leases estáticos, Bridges multi-interfaz, enrutamiento estático y dual-stack IPv4+IPv6 con SLAAC, DHCPv6-PD y Neighbor Discovery. Usar al diseñar el esquema de direccionamiento, crear subredes, configurar DHCP, Bridges, rutas o implementar IPv6.
license: MIT
metadata:
  version: "1.0.0"
  etiquetas: [mikrotik, routeros, ipv4, ipv6, dhcp, subnetting, bridge, networking, v7]
compatibility: RouterOS 7.x (actualizado a 7.24 LTS / 7.25 Stable) · Modelos: hEX, hAP, RB, CCR, CHR
---

# IP Networking en RouterOS v7 — IPv4 & IPv6

---

## 1. Bridge Multi-Interfaz (Capa 2)

El Bridge agrupa interfaces físicas y Wi-Fi en un único dominio de broadcast. Todos los puertos LAN deben pertenecer al mismo bridge para compartir segmento.

```routeros
# Crear el bridge principal
/interface bridge
add name=bridge-LAN comment="Puente para puertos locales y Wi-Fi";

# Agregar interfaces físicas al bridge
/interface bridge port
add bridge=bridge-LAN interface=ether2;
add bridge=bridge-LAN interface=ether3;
add bridge=bridge-LAN interface=ether4;
add bridge=bridge-LAN interface=ether5;
```

---

## 2. Esquema de Direccionamiento IPv4 por Segmento (ISP/Hotspot)

Patrón recomendado de segmentación por tipo de cliente. Cada tipo de cliente tiene su propio segmento `/24`:

| Segmento | Descripción | Rango de Hosts |
|---|---|---|
| `172.16.5.0/24` | MGMT (Administración) | `.10` – `.50` |
| `172.16.10.0/24` | Clientes Mensuales | `.10` – `.250` |
| `172.16.20.0/24` | Clientes Semanales | `.10` – `.250` |
| `172.16.30.0/23` | Clientes Diarios (Tickets) | `.10` – `31.250` |
| `172.16.40.0/24` | Dispositivos Internos | `.10` – `.50` |
| `172.16.50.0/24` | Invitados | `.10` – `.100` |
| `172.16.60.0/24` | Nodos / Gratis | `.10` – `.50` |

```routeros
# Asignar IPs al bridge-LAN (Gateway de cada segmento)
/ip address
add address=172.16.5.1/24   interface=bridge-LAN comment="1 - MGMT (Gestión)";
add address=172.16.10.1/24  interface=bridge-LAN comment="2 - Mensuales";
add address=172.16.20.1/24  interface=bridge-LAN comment="3 - Semanales";
add address=172.16.30.1/23  interface=bridge-LAN comment="4 - Diarios (Tickets)";
add address=172.16.40.1/24  interface=bridge-LAN comment="5 - Internos";
add address=172.16.50.1/24  interface=bridge-LAN comment="6 - Invitados";
add address=172.16.60.1/24  interface=bridge-LAN comment="7 - Gratis (Nodos)";
```

---

## 3. IP Pools

```routeros
/ip pool
add name=pool-mgmt      ranges=172.16.5.10-172.16.5.50;
add name=pool-mensuales ranges=172.16.10.10-172.16.10.250;
add name=pool-semanales ranges=172.16.20.10-172.16.20.250;
add name=pool-diarios   ranges=172.16.30.10-172.16.31.250;
add name=pool-internos  ranges=172.16.40.10-172.16.40.50;
add name=pool-invitados ranges=172.16.50.10-172.16.50.100;
add name=pool-gratis    ranges=172.16.60.10-172.16.60.50;
```

---

## 4. DHCP Server por Segmento

```routeros
# Un servidor DHCP con add-arp=yes para crear entradas ARP automáticas
/ip dhcp-server
add name=dhcp-hotspot \
    interface=bridge-LAN \
    address-pool=pool-diarios \
    add-arp=yes \
    lease-time=1d;

# Redes DHCP — gateway y DNS para cada segmento
/ip dhcp-server network
add address=172.16.10.0/24 gateway=172.16.10.1 dns-server=172.16.10.1 comment="Mensuales";
add address=172.16.20.0/24 gateway=172.16.20.1 dns-server=172.16.20.1 comment="Semanales";
add address=172.16.30.0/23 gateway=172.16.30.1 dns-server=172.16.30.1 comment="Diarios";
add address=172.16.40.0/24 gateway=172.16.40.1 dns-server=172.16.40.1 comment="Internos";
add address=172.16.50.0/24 gateway=172.16.50.1 dns-server=172.16.50.1 comment="Invitados";
add address=172.16.60.0/24 gateway=172.16.60.1 dns-server=172.16.60.1 comment="Gratis";
```

### DHCP Lease Estático (Reserva de IP por MAC)

```routeros
/ip dhcp-server lease
add server=dhcp-hotspot \
    mac-address=48:EA:62:3C:CC:B8 \
    address=172.16.40.11 \
    comment="Servidor Local / Equipo Fijo";
```

### DNS con Solicitudes Remotas

```routeros
/ip dns
set allow-remote-requests=yes servers=1.1.1.1,8.8.8.8;
```

---

## 5. Listas de Interfaces WAN / LAN

```routeros
/interface list
add name=WAN;
add name=LAN;

/interface list member
add interface=ether1    list=WAN;
add interface=bridge-LAN list=LAN;
```

---

## 6. Enrutamiento Estático

```routeros
# Ruta por defecto hacia el gateway WAN (IP fija)
/ip route
add dst-address=0.0.0.0/0 \
    gateway=192.168.1.1 \
    distance=1 \
    comment="Ruta por defecto IP Fija";
```

---

## 7. IPv6 — Dual-Stack con RouterOS v7

### Habilitar IPv6 en la interfaz WAN (DHCPv6-PD del ISP)

```routeros
# Cliente DHCPv6 con Prefix Delegation
/ipv6 dhcp-client
add interface=ether1 \
    pool-name=prefix-wan \
    pool-prefix-length=64 \
    request=prefix \
    add-default-route=yes \
    use-peer-dns=yes;
```

### Asignar Prefijo Delegado a la LAN

```routeros
# Asignar subred /64 del prefijo delegado a la interfaz LAN
/ipv6 address
add interface=bridge-LAN \
    from-pool=prefix-wan \
    advertise=yes;
```

### SLAAC — Anuncios de Router (RA)

```routeros
# Publicar prefijo para autoconfiguración de clientes
/ipv6 nd
add interface=bridge-LAN \
    ra-interval=30s-1m \
    advertise-dns=yes \
    dns=2606:4700:4700::1111,2001:4860:4860::8888;
```

### DHCPv6 Server (Para asignación gestionada)

```routeros
/ipv6 pool
add name=pool-lan-v6 prefix=2001:db8::/48 prefix-length=64;

/ipv6 dhcp-server
add name=dhcpv6-lan \
    interface=bridge-LAN \
    address-pool=pool-lan-v6;
```

### Tabla de Subnetting IPv6 de Referencia Rápida

| Prefijo | Tamaño | Uso Típico |
|---|---|---|
| `/32` | Bloque de ISP | Delegado por el carrier |
| `/48` | Bloque de sitio | Red de empresa/ISP completa |
| `/56` | Sub-sitio | Varios edificios o VLANs |
| `/64` | Segmento LAN | **Una subred de usuarios** |
| `/128` | Host único | Dirección de loopback/servidor |

> [!IMPORTANT]
> Nunca subdividir un `/64`; los algoritmos de SLAAC y Neighbor Discovery asumen siempre `/64` para las subredes de acceso de usuarios.

---

## 8. Árbol de Decisión — Diseño de Red

```
¿Nueva subred?
├── ¿Es temporal/por tipo de cliente? → /ip pool + /ip dhcp-server network
├── ¿Dispositivo fijo (servidor/AP)? → lease estático + address reservada
├── ¿Solo IPv4? → secciones 2-6
├── ¿Dual-Stack IPv4+IPv6?
│   ├── ¿ISP entrega prefijo con DHCPv6-PD? → sección 7.1 + 7.2
│   └── ¿Prefijo estático del ISP? → /ipv6 address add interface=... address=PREFIJO/64
└── ¿Aislar segmento de otros? → ver skill mikrotik-firewall-sec
```

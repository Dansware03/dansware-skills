---
name: mikrotik-firewall-sec
description: Seguridad perimetral y filtrado de tráfico en RouterOS v7. Modelo Stateful (established/related/invalid), Address-Lists para aislamiento inter-cliente y cortes dinámicos, cadenas input/forward/raw, NAT (masquerade, port-forward), Mangle para marcado de paquetes, protección ICMPv6 para no romper IPv6, y hardening de servicios del router. Usar al diseñar o modificar reglas de firewall, crear listas de bloqueo, configurar NAT, aislar clientes o asegurar acceso de administración.
license: MIT
metadata:
  version: "1.0.0"
  etiquetas: [mikrotik, routeros, firewall, seguridad, nat, mangle, address-list, icmpv6, v7]
compatibility: RouterOS 7.x (actualizado a 7.24 LTS / 7.25 Stable) · Modelos: hEX, hAP, RB, CCR, CHR
---

# Firewall y Seguridad en RouterOS v7

---

## 1. Modelo Stateful — Regla de Oro (RouterOS v7)

Siempre la **primera regla** en `input` y `forward` debe aceptar conexiones establecidas, relacionadas y no rastreadas (`established,related,untracked`):

```routeros
# En chain=input
/ip firewall filter
add chain=input \
    connection-state=established,related,untracked \
    action=accept \
    comment="Aceptar establecidas, relacionadas y untracked (Input)";

add chain=input \
    connection-state=invalid \
    action=drop \
    comment="Anti-Scan: Bloquear paquetes inválidos (Input)";

# En chain=forward
add chain=forward \
    connection-state=established,related,untracked \
    action=accept \
    comment="Aceptar establecidas, relacionadas y untracked (Forward)";

add chain=forward \
    connection-state=invalid \
    action=drop \
    comment="Anti-Scan: Bloquear paquetes inválidos (Forward)";
```

---

## 2. Address-Lists — Base del Sistema de Control

Las Address-Lists son el núcleo del sistema de aislamiento y cortes. Se usan en filtros, NAT y Mangle.

```routeros
/ip firewall address-list

# Segmentación por tipo de cliente
add list=IPs-Internos       address=172.16.40.0/24  comment="Dispositivos internos";
add list=IPs-Ventas-Fijas   address=172.16.10.0/24  comment="Mensuales";
add list=IPs-Ventas-Fijas   address=172.16.20.0/24  comment="Semanales";
add list=IPs-Diarios        address=172.16.30.0/23  comment="Tickets Diarios";
add list=IPs-Gratuitos      address=172.16.50.0/24  comment="Invitados";
add list=IPs-Gratuitos      address=172.16.60.0/24  comment="Gratis/Nodos";

# Control de aislamiento inter-cliente (todos los clientes no pueden verse entre sí)
add list=Clientes-Aislados  address=172.16.10.0/24  comment="Aislamiento Mensuales";
add list=Clientes-Aislados  address=172.16.20.0/24  comment="Aislamiento Semanales";
add list=Clientes-Aislados  address=172.16.30.0/23  comment="Aislamiento Diarios";
add list=Clientes-Aislados  address=172.16.50.0/24  comment="Aislamiento Invitados";
add list=Clientes-Aislados  address=172.16.60.0/24  comment="Aislamiento Gratis";

# Administración — solo estas subredes pueden acceder al router
add list=Permitidos-Admin   address=172.16.5.0/24   comment="Subred MGMT";
add list=Permitidos-Admin   address=172.16.40.0/24  comment="Internos";

# Subredes autorizadas a salir a WAN (anti-spoofing)
add list=Subredes-Autorizadas-LAN address=172.16.0.0/18 comment="Todas las LAN";

# Clientes con acceso solo a internet (sin acceso al router)
add list=Redes-Solo-Internet address=172.16.10.0/24;
add list=Redes-Solo-Internet address=172.16.20.0/24;
add list=Redes-Solo-Internet address=172.16.30.0/23;
add list=Redes-Solo-Internet address=172.16.50.0/24;
add list=Redes-Solo-Internet address=172.16.60.0/24;

# Lista dinámica de clientes cortados (gestionada por scripts)
# Se agrega/quita con: /ip firewall address-list add/remove address=$lIP list=Clientes-Cortados
```

---

## 3. Firewall Filter — Cadena `input` (Proteger el Router)

```routeros
/ip firewall filter

# ICMP: Solo PMTUD y Time Exceeded desde WAN (no bloquear todo ICMP o se rompe MTU)
add chain=input action=accept icmp-options=3:4  protocol=icmp in-interface-list=WAN comment="Permitir PMTUD (WAN)";
add chain=input action=accept icmp-options=11:0 protocol=icmp in-interface-list=WAN comment="Permitir Time Exceeded (WAN)";

# ICMP de administradores internos OK; todo otro ICMP: DROP (modo stealth)
add chain=input action=accept protocol=icmp src-address-list=Permitidos-Admin comment="Ping solo Administradores";
add chain=input action=drop   protocol=icmp comment="Bloquear todo otro ICMP (Stealth)";

# Servicios para clientes de red
add chain=input action=accept dst-port=67 protocol=udp src-address-list=Redes-Solo-Internet comment="Permitir DHCP a Clientes";
add chain=input action=accept dst-port=53 protocol=udp src-address-list=Redes-Solo-Internet comment="Permitir DNS UDP a Clientes";
add chain=input action=accept dst-port=53 protocol=tcp src-address-list=Redes-Solo-Internet comment="Permitir DNS TCP a Clientes";
add chain=input action=accept dst-port=80,443 protocol=tcp src-address-list=Redes-Solo-Internet comment="Permitir Portal Hotspot";
add chain=input action=accept hotspot=from-client,local-dst comment="Permitir Tráfico Interno del Hotspot";

# DROP total de clientes al router y protección WAN
add chain=input action=drop src-address-list=Redes-Solo-Internet comment="Ocultar Router a Clientes LAN";
add chain=input action=drop dst-port=53 in-interface-list=WAN protocol=udp comment="Anti-DDoS: Bloquear DNS UDP externo";
add chain=input action=drop dst-port=53 in-interface-list=WAN protocol=tcp comment="Anti-DDoS: Bloquear DNS TCP externo";
add chain=input action=drop in-interface-list=WAN comment="Bloquear todo lo demás desde WAN";
```

---

## 4. Firewall Filter — Cadena `forward` (Tráfico entre Redes)

```routeros
/ip firewall filter

# Clientes cortados no pueden enviar ni recibir tráfico
add chain=forward action=drop src-address-list=Clientes-Cortados comment="Bloqueo Clientes Cortados (src)";
add chain=forward action=drop dst-address-list=Clientes-Cortados comment="Bloqueo Clientes Cortados (dst)";

# Solo tráfico autenticado por Hotspot puede ir a internet
add chain=forward action=accept hotspot=auth comment="Permitir Tráfico Autenticado Hotspot";

# Aislamiento Capa 3: clientes no pueden verse entre sí
add chain=forward action=drop \
    connection-state=new \
    src-address-list=Clientes-Aislados \
    dst-address-list=Clientes-Aislados \
    comment="Aislamiento Inter-Cliente (Capa 3)";

# Clientes no pueden acceder a redes de gestión
add chain=forward action=drop \
    connection-state=new \
    src-address-list=Clientes-Aislados \
    dst-address-list=Permitidos-Admin \
    comment="Bloquear clientes a subredes MGMT/Internos";

# Anti-spoofing: IPs no autorizadas no salen a WAN
add chain=forward action=drop \
    connection-state=new \
    in-interface-list=LAN \
    out-interface-list=WAN \
    src-address-list=!Subredes-Autorizadas-LAN \
    comment="Bloqueo IP no autorizada hacia WAN";
```

---

## 5. Tabla Raw — Mitigación DDoS

La tabla `raw` procesa paquetes ANTES del connection tracking, logrando máximo rendimiento.

```routeros
/ip firewall raw

# Bloquear ICMP desde WAN en raw (menor costo de CPU que en filter)
add chain=prerouting action=drop in-interface-list=WAN protocol=icmp comment="Drop ICMP WAN (raw)";
```

Para bloqueos masivos DDoS, agregar IPs dinámicamente:
```routeros
# Agregar atacante a blacklist con timeout de 1 hora
/ip firewall address-list add list=BlackList address=1.2.3.4 timeout=1h comment="DDoS detectado";

# En raw: drop todos en BlackList
/ip firewall raw add chain=prerouting src-address-list=BlackList action=drop comment="BlackList DDoS";
```

---

## 6. NAT — Masquerade y Port Forwarding

```routeros
/ip firewall nat

# Masquerade universal: funciona con PPPoE o IP fija automáticamente
add chain=srcnat \
    action=masquerade \
    out-interface-list=WAN \
    comment="NAT Universal (auto PPPoE o IP Fija)";

# Port Forwarding (dstnat)
add chain=dstnat \
    protocol=tcp \
    dst-port=8080 \
    in-interface-list=WAN \
    action=dst-nat \
    to-addresses=172.16.40.10 \
    to-ports=80 \
    comment="Forward puerto 8080 WAN → servidor interno";
```

---

## 7. Mangle — Marcado de Paquetes para QoS

El marcado es necesario para que Queue Tree pueda aplicar políticas de ancho de banda por tipo de cliente.

```routeros
/ip firewall mangle

# Camuflar TTL en WAN (evitar detección de NAT por el ISP)
add chain=postrouting action=change-ttl new-ttl=set:64 out-interface-list=WAN \
    comment="Camuflaje WAN: Normalizar TTL a 64";

# Marcar conexiones y paquetes por segmento (patrón estándar por segmento)
add chain=prerouting action=mark-connection new-connection-mark=conn-internos \
    src-address-list=IPs-Internos comment="Mark Conn - Internos";
add chain=prerouting action=mark-packet new-packet-mark=pkt-internos-up passthrough=no \
    connection-mark=conn-internos src-address-list=IPs-Internos comment="Mark Packet - Internos UP";
add chain=postrouting action=mark-packet new-packet-mark=pkt-internos-down passthrough=no \
    connection-mark=conn-internos dst-address-list=IPs-Internos comment="Mark Packet - Internos DOWN";
```

---

## 8. ICMPv6 — Reglas Obligatorias para No Romper IPv6

> [!CAUTION]
> **Nunca bloquear todo ICMPv6.** IPv6 depende de él para Neighbor Discovery, Router Advertisements y Path MTU Discovery. Bloquearlo todo rompe la conectividad IPv6.

```routeros
/ipv6 firewall filter

# 1. Establecidas/relacionadas primero
add chain=input  action=accept connection-state=established,related comment="IPv6 Establecidas";
add chain=forward action=accept connection-state=established,related comment="IPv6 Forward Establecidas";

# 2. ICMPv6 OBLIGATORIO — Neighbor Discovery y Router Advertisements
add chain=input action=accept protocol=icmpv6 icmp-options=133:0  comment="RS - Router Solicitation";
add chain=input action=accept protocol=icmpv6 icmp-options=134:0  comment="RA - Router Advertisement";
add chain=input action=accept protocol=icmpv6 icmp-options=135:0  comment="NS - Neighbor Solicitation";
add chain=input action=accept protocol=icmpv6 icmp-options=136:0  comment="NA - Neighbor Advertisement";
add chain=input action=accept protocol=icmpv6 icmp-options=2:0    comment="Packet Too Big (PMTUD)";

# 3. DHCPv6 (puertos 546/547)
add chain=input action=accept protocol=udp dst-port=546 src-address=fe80::/10 comment="DHCPv6 Client";

# 4. Bloquear prefijos inválidos
add chain=input action=drop src-address=::/128       comment="Drop Unspecified";
add chain=input action=drop src-address=::1/128      comment="Drop Loopback externo";
add chain=input action=drop src-address=fec0::/10    comment="Drop Site-Local (deprecated)";

# 5. Drop por defecto
add chain=input  action=drop comment="IPv6 Drop resto input";
add chain=forward action=drop comment="IPv6 Drop resto forward";
```

---

## 9. Hardening de Servicios del Router

```routeros
# Deshabilitar servicios innecesarios
/ip service
set ftp          disabled=yes;
set ssh          disabled=yes;
set telnet       disabled=yes;
set www          address=172.16.5.0/24,172.16.40.0/24;
set www-ssl      address=172.16.5.0/24,172.16.40.0/24;
set winbox       address=172.16.5.0/24,172.16.40.0/24;
set api          address=172.16.5.0/24,172.16.40.0/24;
set reverse-proxy disabled=yes;

# Deshabilitar discovery y MAC-server
/ip neighbor discovery-settings set discover-interface-list=none;
/tool mac-server set allowed-interface-list=none;
/tool mac-server mac-winbox set allowed-interface-list=none;
/tool mac-server ping set enabled=no;
/tool bandwidth-server set enabled=no;
```

---

## 10. Árbol de Decisión — Firewall

```
¿Qué necesito hacer?
├── Proteger el router de acceso externo → Reglas chain=input (sección 3)
├── Controlar tráfico entre clientes → Reglas chain=forward + Address-Lists (sección 2 + 4)
├── Aislar clientes (que no se vean entre sí) → list=Clientes-Aislados (sección 4)
├── Cortar cliente por mora → Agregar IP a list=Clientes-Cortados (script → sección 2)
├── Salir a internet desde LAN → NAT masquerade (sección 6)
├── Abrir puerto desde internet → dstnat (sección 6)
├── Priorizar tráfico → Mangle + Queue Tree (ver skill mikrotik-traffic-qos)
├── Mitigar DDoS a gran escala → Tabla raw (sección 5)
└── Habilitar IPv6 → Reglas ICMPv6 obligatorias (sección 8)
```

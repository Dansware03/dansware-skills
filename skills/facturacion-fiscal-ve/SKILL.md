---
name: facturacion-fiscal-ve
description: Reglas técnicas, tributarias y de arquitectura para implementar facturación fiscal legal en Venezuela (SENIAT, Imprenta Digital Autorizada API, Impresora Fiscal, IVA, IGTF 3% y tasa oficial BCV). Usar siempre que se diseñen, auditen o programen módulos de ventas, facturación, POS, ERP, cobros multimoneda o notas de crédito/débito para Venezuela en cualquier stack tecnológico.
---

# Skill: Facturación Fiscal y Tributaria en Venezuela (SENIAT)

Esta guía establece las reglas obligatorias de arquitectura, base de datos, cálculo tributario e integración fiscal para cualquier sistema de facturación, POS, ERP o e-commerce que opere en Venezuela bajo las providencias del SENIAT vigentes al 06/12/2026: **SNAT/2026/00093** (G.O. N.º 43.484 del 21/10/2026, que moderniza el régimen de emisión y deroga la **SNAT/2011/0071** y la **SNAT/2024/000102**, con *vacatio legis* de 180 días hasta abril de 2027), **SNAT/2026/00084** (que derogó la **SNAT/2024/000121** sobre proveedores tecnológicos), **SNAT/2014/0032** y **SNAT/2022/000013**.

## 1. Principios Normativos Obligatorios (Diciembre 2026)

1. **Sin conexión directa a servidores del SENIAT para emisión (salvo canales gratuitos oficiales):**
   - El sistema administrativo/ERP nunca emite números de control por cuenta propia ni se conecta directamente al SENIAT para timbrar facturas.
   - Bajo **SNAT/2026/00093**, existe **libre elección del medio de emisión** (la máquina fiscal deja de ser obligatoria de forma absoluta):
     - **Medios Digitales o Electrónicos:** Imprenta Digital o proveedor tecnológico autorizado integrado vía API REST, o bien el Portal Web / Aplicativo Móvil gratuito del SENIAT.
     - **Máquinas Fiscales homologadas:** Vía Spooler/agente local (opcional según el giro comercial).
   - **Talonarios físicos en papel:** Quedan estrictamente reservados para **contingencia** (fallas eléctricas, de internet o averías mecánicas), debiendo registrarse los datos en el sistema digital al día siguiente.
2. **Moneda de curso legal y Tasa BCV:**
   - Todo documento fiscal debe expresar sus totales, bases imponibles e impuestos en **Bolívares (VES)** utilizando la **tasa oficial del Banco Central de Venezuela (BCV)** vigente al momento de la emisión.
   - Bajo **SNAT/2026/00093**, si la operación se pacta en moneda extranjera (USD/EUR), la factura **debe reflejar obligatoriamente la doble expresión** (monto en divisa y su equivalente en VES) junto con el tipo de cambio oficial BCV aplicado.
3. **Inmutabilidad Fiscal:**
   - Una vez que un documento tiene estado `EMITIDA` y posee `numero_control_fiscal` o `serial_maquina_fiscal`, **queda estrictamente prohibido ejecutar `UPDATE` sobre montos/ítems o `DELETE` físico/lógico**.
   - Cualquier anulación total, devolución parcial o ajuste posterior debe realizarse creando un nuevo documento fiscal: **Nota de Crédito (NC)** o **Nota de Débito (ND)** vinculado a la factura original.

## 2. Reglas de Modelado de Datos (Agnóstico de Motor SQL)

### Tipos de Datos Numéricos
Prohibido usar tipos de punto flotante inexactos (`FLOAT`, `DOUBLE`, `REAL`, `number` sin redondeo decimal estricto):
- **Montos monetarios e impuestos:** `DECIMAL(14, 2)` / `NUMERIC(14, 2)` (o enteros en céntimos).
- **Tasas de cambio BCV:** `DECIMAL(14, 4)` / `NUMERIC(14, 4)`.
- **Cantidades / Pesos:** `DECIMAL(12, 3)` / `NUMERIC(12, 3)`.

### Configuración Fiscal de la Empresa / Tenant (`configuracion_fiscal`)
El sistema debe parametrizar por empresa o sucursal:
- `rif_empresa`: Formato `^[VEJPGC]-[0-9]{8}-[0-9]$`.
- `condicion_sujeto_pasivo`: `ORDINARIO` | `ESPECIAL` (define si es Agente de Percepción de IGTF y Agente de Retención de IVA/ISLR).
- `es_agente_percepcion_igtf`: `BOOLEAN` (Solo `true` si es Sujeto Pasivo Especial).
- `alicuota_igtf_divisas`: `DECIMAL(5,2)` (Por defecto `3.00`).
- `modalidad_emision`: `NO_FISCAL` | `IMPRENTA_DIGITAL` | `IMPRESORA_FISCAL`.

### Campos Obligatorios en la Entidad de Documentos Fiscales (`facturas` / `ventas`)
- `tipo_documento`: `FACTURA` | `NOTA_CREDITO` | `NOTA_DEBITO` | `ORDEN_ENTREGA`
- `modalidad_emision`: `NO_FISCAL` | `IMPRENTA_DIGITAL` | `IMPRESORA_FISCAL`
- `estado_fiscal`: `PENDIENTE` | `EMITIDA` | `ERROR_FISCAL` | `ANULADA_POR_NC`
- `numero_documento_interno`: Correlativo interno único por serie/sucursal.
- `numero_factura_fiscal`: `VARCHAR(50) NULL` (Asignado por Imprenta Digital o Impresora Fiscal).
- `numero_control_fiscal`: `VARCHAR(50) NULL` (Obligatorio en Imprenta Digital, ej. `00-00000001`).
- `serial_maquina_fiscal`: `VARCHAR(50) NULL` (Obligatorio en Impresora Fiscal, ej. `Z1B...`).
- `reporte_z_numero`: `VARCHAR(20) NULL` (Opcional/Recomendado para cierre diario de Impresora Fiscal).
- `moneda_referencia`: `USD` | `EUR`
- `tasa_bcv`: `DECIMAL(14, 4) NOT NULL` (Tasa oficial exacta del momento de emisión).
- `monto_exento_ves`: `DECIMAL(14, 2) NOT NULL DEFAULT 0.00`
- `base_imponible_general_ves`: `DECIMAL(14, 2) NOT NULL DEFAULT 0.00` (16%)
- `monto_iva_general_ves`: `DECIMAL(14, 2) NOT NULL DEFAULT 0.00`
- `base_imponible_reducida_ves`: `DECIMAL(14, 2) NOT NULL DEFAULT 0.00` (8%)
- `monto_iva_reducido_ves`: `DECIMAL(14, 2) NOT NULL DEFAULT 0.00`
- `base_igtf_ves`: `DECIMAL(14, 2) NOT NULL DEFAULT 0.00` (Suma de pagos en divisas/cripto fuera de banca nacional).
- `monto_igtf_ves`: `DECIMAL(14, 2) NOT NULL DEFAULT 0.00` (3% sobre `base_igtf_ves` si `es_agente_percepcion_igtf = true`).
- `total_documento_ves`: `DECIMAL(14, 2) NOT NULL`
- **Campos de referencia (Obligatorios si `tipo_documento` es `NOTA_CREDITO` o `NOTA_DEBITO`):**
  - `documento_origen_id`: FK al documento original.
  - `numero_factura_afectada`: `VARCHAR(50) NULL`
  - `numero_control_afectado`: `VARCHAR(50) NULL`
  - `fecha_factura_afectada`: `DATE NULL`
- **Auditoría e Integración:**
  - `url_pdf_fiscal`: `TEXT NULL`
  - `hash_seguridad_fiscal`: `VARCHAR(255) NULL`
  - `payload_enviado_json`: `JSON/JSONB NULL`
  - `respuesta_fiscal_raw`: `JSON/JSONB NULL`

## 3. Reglas de Cálculo Tributario (IVA e IGTF)

### A. Impuesto al Valor Agregado (IVA)
1. Clasificar cada ítem según su tipo de impuesto:
   - **Exento (`0.00%`):** Productos o servicios exentos por ley o decreto.
   - **Alícuota General (`16.00%`):** Tarifa estándar vigente.
   - **Alícuota Reducida (`8.00%`):** Rubros específicos según Ley de IVA.
   - **Alícuota Adicional / Suntuaria (`15.00%` adicional):** Solo bienes de consumo suntuario si aplica.
2. El IVA se calcula sobre la base imponible neta (después de aplicar descuentos comerciales en línea).

### B. Impuesto a las Grandes Transacciones Financieras (IGTF 3%)
1. **Verificación de Sujeto Pasivo:**
   - Si `configuracion_fiscal.es_agente_percepcion_igtf == false`, entonces `base_igtf_ves = 0.00` y `monto_igtf_ves = 0.00` **siempre**, sin importar con qué moneda pague el cliente.
2. **Clasificación de Métodos de Pago (cuando `es_agente_percepcion_igtf == true`):**
   - **NO graban IGTF (0%):** Efectivo en Bolívares (`EFECTIVO_VES`), Pago Móvil, Transferencias nacionales en VES, Punto de Venta Débito/Crédito de banca nacional (incluso si pasa una tarjeta internacional, ya que liquida en VES dentro del sistema bancario nacional), Biopago.
   - **SÍ graban IGTF (3%):** Pagos percibidos en moneda extranjera o criptoactivos no soberanos fuera del sistema bancario intermediario venezolano (`EFECTIVO_USD`, `EFECTIVO_EUR`, `EFECTIVO_COP`, `ZELLE`, `BINANCE_PAY`, `PAYPAL`, `TRANSFERENCIA_EXTERIOR`).
3. **Cálculo en cobros mixtos (Multipago):**
   - `base_igtf_ves = MIN(total_factura_sin_igtf_ves, suma_pagos_en_divisas_convertidos_a_ves_a_tasa_bcv)`
   - `monto_igtf_ves = ROUND(base_igtf_ves * (alicuota_igtf_divisas / 100), 2)`
   - *Nota sobre vueltos en divisas:* La base del IGTF nunca puede superar el total de la factura (IVA incluido) que efectivamente se está cancelando en divisas.

## 4. Arquitectura de Integración (Patrón Strategy / Ports & Adapters)

Desacoplar la lógica de negocio del proveedor fiscal mediante una interfaz o puerto estándar (`FiscalProviderPort` / `FiscalProviderInterface`):

- `emitInvoice(InvoicePayload): FiscalResult`
- `emitCreditNote(CreditNotePayload): FiscalResult`
- `emitDebitNote(DebitNotePayload): FiscalResult`
- `getStatus(DocumentReference): FiscalStatusResult`

### Adaptadores Requeridos
1. **Adaptador Imprenta Digital (Cloud REST API):**
   - Se ejecuta desde el backend hacia el endpoint HTTPS de la Imprenta Digital Autorizada.
   - Maneja autenticación (Bearer Token / API Key), timeouts explícitos y reintentos idempotentes (usando `numero_documento_interno` como clave de idempotencia para evitar doble timbrado si cae la red).
   - Almacena `numero_control_fiscal`, `numero_factura_fiscal`, `url_pdf_fiscal` y `respuesta_fiscal_raw`.
2. **Adaptador Impresora Fiscal (Hardware Local):**
   - En aplicaciones web/nube, el navegador o backend **no** se comunica por puerto COM directamente desde internet; se comunica con un **Agente/Spooler Local** (`http://127.0.0.1:puerto` o WebSockets locales) o en apps de escritorio (Rust/Tauri, Python, Electron) directamente con la librería/SDK serial (ej. protocolo TFHKA, Bixolon, Hasar, PnP).
   - Captura el `numero_factura_fiscal` impreso y el `serial_maquina_fiscal` devueltos por el estado de la impresora.
3. **Adaptador No Fiscal / Contingencia:**
   - Permite operar en entornos de prueba o generar notas de entrega internas cuando la modalidad es `NO_FISCAL`.

### Flujo Transaccional Seguro
1. Validar datos fiscales del cliente y coherencia matemática (`Subtotal + IVA + IGTF == Total`).
2. Abrir transacción de base de datos, bloquear stock si aplica, y registrar el documento en estado `PENDIENTE` guardando el `payload_enviado_json`.
3. Invocar el adaptador fiscal fuera del bloqueo pesado de base de datos (o al final de la transacción):
   - **Si responde ÉXITO:** Actualizar estado a `EMITIDA`, guardar `numero_control_fiscal` / `numero_factura_fiscal` y confirmar operación.
   - **Si falla por red/hardware:** Marcar `estado_fiscal = 'ERROR_FISCAL'`, guardar el detalle en `respuesta_fiscal_raw` y habilitar un endpoint/botón de **Reintentar Emisión Fiscal** idempotente (sin duplicar descuentos de inventario ni cobros).

## 5. Reglas de Interfaz de Usuario (Frontend / POS / Web / Mobile)

1. **Validación de Identificación Fiscal (RIF / Cédula):**
   - Validar formato mediante expresión regular: `^[VEJPGC]-?[0-9]{6,9}(-?[0-9])?$` y normalizar antes de guardar (ej. `J-12345678-9` o `V-12345678`).
   - Exigir obligatoriamente: **RIF/Cédula**, **Nombre o Razón Social**, **Dirección Fiscal** y **Teléfono/Correo** (indispensable en facturación electrónica/Imprenta Digital según SNAT/2026/00093 y régimen transitorio de SNAT/2024/000102).
2. **Calculadora Multipago en Tiempo Real:**
   - Mostrar simultáneamente los montos en **VES (moneda legal principal)** y el equivalente referencial en **USD/EUR** junto a la etiqueta visible: `Tasa BCV: Bs. XX,XXXX`.
   - Si `es_agente_percepcion_igtf == true`, recalcular en vivo el recargo del 3% de IGTF a medida que el operador introduce abonos en divisas, mostrando claramente cuánto resta por pagar tanto en VES como en divisas (incluyendo el IGTF generado).
3. **Flujo de Anulación / Devolución:**
   - Bloquear cualquier botón de "Eliminar venta" o "Editar factura" sobre documentos con `estado_fiscal == 'EMITIDA'`.
   - Presentar en su lugar la acción **"Emitir Nota de Crédito (Anulación / Devolución)"**, solicitando el motivo y seleccionando si es total o parcial antes de reintegrar inventario.
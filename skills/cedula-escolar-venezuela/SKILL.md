---
name: cedula-escolar-venezuela
description: Guía de referencia sobre el cálculo, validación y restricciones de la Cédula Escolar en Venezuela (MPPE/SAIME). Explica la fórmula oficial de 12 dígitos, la exclusividad desde nivel Inicial hasta 6to Grado y la transición opcional a Cédula de Identidad a partir de los 9 años. Usar siempre que se realicen inscripciones, validaciones o desarrollos relacionados con identidad estudiantil en Venezuela.
license: MIT
metadata:
  autor: Antigravity
  version: "1.0.0"
  idioma: español
  etiquetas: [cedula-escolar, inscripcion, venezuela, saime, estudiantes, escolaridad]
---

# Habilidad: Cédula Escolar en Venezuela

Esta habilidad detalla el funcionamiento, la estructura, la asignación y las reglas de negocio de la **Cédula Escolar** en el sistema educativo venezolano (MPPE / SIGE / Gescolar). Debe usarse siempre que se realicen inscripciones, validaciones o desarrollos relacionados con la identidad de los estudiantes en cualquier sistema de gestión educativa.

---

## 1. Definición y Propósito
La Cédula Escolar es un identificador único de 12 caracteres alfanuméricos utilizado en Venezuela para registrar a los niños en el sistema educativo que aún no poseen Cédula de Identidad emitida por el SAIME (Servicio Administrativo de Identificación, Migración y Extranjería).

Es de uso **exclusivo para estudiantes** desde la Educación Inicial (I Nivel) hasta la Educación Primaria (6to Grado).

---

## 2. Reglas de Edad y Transición (SAIME)
* **Menores de 9 años:** Es **obligatorio** el uso de la **Cédula Escolar** o pasaporte (en caso de extranjeros), debido a que el SAIME solo emite cédulas de identidad a partir de los 9 años.
* **A partir de los 9 años:** El estudiante tiene la opción de realizar la transición y **cambiar su Cédula Escolar por la Cédula de Identidad**, o bien conservar de forma temporal la Cédula Escolar en su registro académico si aún no ha tramitado la identidad civil. La UI y la lógica de negocio deben permitir esta elección para alumnos de 9 años de edad en adelante.

---

## 3. Estructura y Fórmula Oficial del Código (12 Caracteres)

La cédula escolar consta exactamente de 12 dígitos estructurados bajo la siguiente fórmula:

```
[N][P][AA][CCCCCCCC]
```

Donde:
* **`N` (Carácter 1 - Nacionalidad):** 
  * `V` si el niño es venezolano (o si al menos uno de los progenitores es venezolano).
  * `E` si el niño es extranjero.
* **`P` (Carácter 2 - Orden de nacimiento / Tipo de parto):** 
  * `1` para parto sencillo (si la madre tiene un solo hijo nacido en ese año).
  * `2` al `9` para morochos, gemelos, trillizos o varios hijos/representados de la misma madre nacidos en el mismo año (se asigna `1` al primero, `2` al segundo, etc.).
* **`AA` (Caracteres 3 y 4 - Año de nacimiento):**
  * Corresponde a las dos últimas cifras del año de nacimiento del estudiante (ej: `15` para el año 2015, `20` para el año 2020).
* **`CCCCCCCC` (Caracteres 5 al 12 - Cédula del progenitor):**
  * Cédula de identidad de la madre. Si la madre no está registrada o no está disponible, se utiliza la del padre.
  * **Importante:** Si la cédula del progenitor tiene menos de 8 dígitos (ej. 6 o 7 dígitos), se deben **anteponer ceros (`0`)** a la izquierda hasta completar estrictamente los 8 caracteres.

### Ejemplo de Generación:
* **Estudiante:** Venezolano, nacido en 2017, parto sencillo.
* **Cédula de la Madre:** `V-18.234.567` (8 dígitos: `18234567`).
* **Cálculo:**
  * Nacionalidad: `V`
  * Parto: `1`
  * Año: `17`
  * Cédula: `18234567`
  * **Cédula Escolar Resultante:** `V11718234567`

---

## 4. Reglas de Validación de Software

Al implementar o auditar el formulario de inscripciones, se deben validar las siguientes invariantes:

1. **Longitud:** La cédula escolar debe tener exactamente 12 caracteres (sin guiones ni puntos).
2. **Nacionalidad:** El primer carácter debe ser únicamente `'V'` o `'E'`.
3. **Consistencia de Edad:**
   - Si la fecha de nacimiento indica una edad menor a 9 años, se debe rechazar el uso del tipo de documento "Cédula Identidad".
   - Si la edad es mayor o igual a 9 años, se habilitan ambos campos ("Cédula Identidad" y "Cédula Escolar") para libre elección del usuario.
4. **Resiliencia ante Búsquedas:** La búsqueda de reingreso por número de documento debe soportar indistintamente la búsqueda por Cédula de Identidad o por Cédula Escolar previa.

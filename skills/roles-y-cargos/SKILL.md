---
name: roles-y-cargos
description: Reglas y arquitectura de control de accesos y roles binarios (ADMIN vs rol operativo) en Next.js y Supabase RLS. Úsala al diseñar permisos, guardias de rutas/Server Actions, políticas RLS o menús condicionales por rol.
---

# Lógica de Roles y Accesos (Next.js + Supabase RLS)

Esta Skill define un patrón estricto y pragmático para el control de accesos basado en roles simples (`ADMIN` vs rol operativo, ej. `OPERADOR` o `DOCENTE`). Fiel al principio YAGNI, prescinde de catálogos complejos de permisos y centraliza la autorización en la columna `rol` de la tabla `usuarios`.

## 1. Simplificación Arquitectónica (YAGNI)

No se requiere una tabla de cargos ni matriz de permisos dinámica. La autorización se maneja mediante la columna `rol` en `usuarios`:

| Rol Permitido     | Valor en DB (varchar) | Propósito Principal                                               |
| :---------------- | :-------------------- | :---------------------------------------------------------------- |
| **Administrador** | `'ADMIN'`             | Control total del sistema, configuración, catálogos y reportes.   |
| **Operador**      | `'OPERADOR'`          | Actor transaccional. Solo consulta catálogos y ejecuta su flujo.  |

## 2. Los Roles y Control de Acceso (Permisos)

El sistema en Next.js y las políticas RLS (`Row Level Security`) en Supabase se rigen estrictamente por estas reglas:

### `'ADMIN'`

- **Permisos en BD (Lectura/Escritura):** Acceso global sobre configuración, catálogos y entidades maestras del sistema.
- **Permiso en Frontend:** Acceso a todas las rutas protegidas, paneles de creación y vistas de reportes globales.

### `'OPERADOR'` (o rol operativo equivalente)

- **Permisos en BD (Lectura):** Puede consultar únicamente los catálogos y entidades necesarias para su trabajo.
- **Permisos en BD (Escritura):** **RESTRINGIDO**. Solo tiene permiso de escritura (Insert/Update) sobre las tablas transaccionales de su área.
- **Permiso en Frontend:** Su panel se limita a las pantallas operativas asignadas.

## 3. Reglas de Negocio y Automatizaciones

Para mantener el sistema seguro y sin bloqueos al momento del registro (Supabase Auth):

### A. Registro del Primer Usuario (Auto-Admin)

Cuando un usuario nuevo se registra en el sistema:

1. Si la tabla `usuarios` está completamente **vacía**, se asume que este primer usuario es el administrador inicial.
2. Un trigger en Supabase le asigna automáticamente: `rol = 'ADMIN'`.

### B. Creación de Usuarios Operativos

Cualquier usuario que se registre después del primer administrador recibe por defecto el rol operativo (o es creado directamente por el `'ADMIN'` desde su panel).

## 4. Validación en Código de Aplicación (Next.js)

Todo el enrutamiento protegido y las Server Actions deben verificar el rol antes de ejecutar mutaciones en la base de datos.

### Guardia en Server Components y Server Actions

Para proteger páginas enteras o acciones sensibles, se utiliza una guardia utilitaria (ej. `requerirRol`):

```typescript
// En un Server Component o Server Action protegida:
import { requerirRol } from '@/compartido/guardias/requerir-rol'

// Si el usuario no es ADMIN, la función redirige o arroja un error automáticamente
const usuario = await requerirRol(['ADMIN'])

// A partir de aquí, es seguro ejecutar la mutación en Supabase...
```

### Visualización Condicional en la Interfaz (UI)

Cuando se consume el perfil del usuario autenticado en layouts o componentes:

- Valida `usuario.rol === 'ADMIN'` para renderizar enlaces administrativos y de configuración.
- Si el usuario tiene rol operativo, el menú lateral solo debe mostrar sus opciones de trabajo.

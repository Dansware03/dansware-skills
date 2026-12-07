# Referencia: Base de Datos (PostgreSQL — Supabase)

Guía completa de diseño de base de datos para sistemas con arquitectura Local-First (PostgreSQL / Supabase).

---

## Reglas de nomenclatura SQL

| Elemento       | Regla                       | Correcto ✅                          | Incorrecto ❌                   |
| -------------- | --------------------------- | ------------------------------------ | ------------------------------- |
| Tablas         | `snake_case`, singular      | `estudiante`, `inscripcion`          | `students`, `Inscripciones`     |
| Columnas       | `snake_case`, singular      | `primer_nombre`, `fecha_nacimiento`  | `firstName`, `Fecha_Nacimiento` |
| Clave primaria | `UUID` v4, siempre          | `id UUID DEFAULT gen_random_uuid()`  | `id SERIAL`, `id INTEGER`       |
| Auditoría      | `created_at` + `updated_at` | `TIMESTAMPTZ NOT NULL DEFAULT NOW()` | Omitirlos                       |
| Foreign Keys   | `<tabla_singular>_id`       | `estudiante_id`, `personal_id`       | `id_estudiante`, `FK_docente`   |
| Índices        | `idx_<tabla>_<columna>`     | `idx_estudiante_primer_apellido`     | índices sin nombre descriptivo  |

---

## Plantilla base de tabla (copiar y adaptar)

```sql
-- ============================================================
-- Tabla: <nombre_en_singular>
-- Descripción: <qué almacena esta tabla>
-- ============================================================
CREATE TABLE nombre_en_singular (
    -- Identificación universal (obligatorio)
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Relaciones (si aplica)
    -- tabla_relacionada_id  UUID NOT NULL REFERENCES tabla_relacionada(id) ON DELETE CASCADE,

    -- Campos del dominio (en español, snake_case)
    campo_texto     TEXT NOT NULL,
    campo_fecha     DATE,
    campo_entero    INTEGER DEFAULT 0,
    campo_booleano  BOOLEAN DEFAULT FALSE,

    -- Auditoría (obligatorio en TODAS las tablas)
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Habilitar RLS (obligatorio)
ALTER TABLE nombre_en_singular ENABLE ROW LEVEL SECURITY;

-- Trigger para actualizar updated_at automáticamente
-- Nota: La función moddatetime() puede habilitarse mediante la extensión moddatetime en Supabase
CREATE TRIGGER handle_updated_at
BEFORE UPDATE ON nombre_en_singular
FOR EACH ROW EXECUTE FUNCTION moddatetime();
```

---

## Tablas de Ejemplo del Dominio

### `estudiante` — Datos del estudiante

```sql
CREATE TABLE estudiante (
  "id" UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  "tipo_documento" tipo_documento DEFAULT 'CEDULA',
  "numero_documento" varchar UNIQUE,
  "primer_nombre" varchar,
  "segundo_nombre" varchar,
  "primer_apellido" varchar,
  "segundo_apellido" varchar,
  "nacionalidad" nacionalidad,
  "fecha_nacimiento" date,
  "sexo" genero,
  "created_at" TIMESTAMPTZ DEFAULT NOW(),
  "updated_at" TIMESTAMPTZ DEFAULT NOW()
);
```

### `inscripcion` — Registro de inscripción

```sql
CREATE TABLE "inscripcion" (
  "id" UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  "estudiante_id" uuid REFERENCES "estudiante" ("id"),
  "periodo_seccion_id" uuid REFERENCES "periodo_seccion" ("id"),
  "fecha_inscripcion" date,
  "estatus" estatus_academico DEFAULT 'EN_CURSO',
  "created_at" TIMESTAMPTZ DEFAULT NOW(),
  "updated_at" TIMESTAMPTZ DEFAULT NOW()
);
```

---

## Políticas RLS por rol

```sql
-- Roles del sistema: 'admin', 'teacher', 'secretary'

-- Los administradores tienen acceso total
CREATE POLICY "admin_full_access" ON students
FOR ALL USING (auth.jwt() ->> 'role' = 'admin');

-- Los docentes solo leen
CREATE POLICY "teachers_read_students" ON students
FOR SELECT USING (auth.jwt() ->> 'role' IN ('teacher', 'secretary', 'admin'));

-- La secretaría puede insertar y actualizar
CREATE POLICY "secretary_write_students" ON students
FOR INSERT WITH CHECK (auth.jwt() ->> 'role' IN ('secretary', 'admin'));

CREATE POLICY "secretary_update_students" ON students
FOR UPDATE USING (auth.jwt() ->> 'role' IN ('secretary', 'admin'));
```

---

## Valores de tipo JSONB

Usar `JSONB` para datos variables o estructuras que pueden crecer:

```sql
-- Ejemplo de datos de salud como JSONB
UPDATE students
SET health_data = '{
    "weight_kg": 45.5,
    "height_cm": 152,
    "blood_type": "O+",
    "allergies": ["penicilina"]
}'::JSONB
WHERE id = 'uuid-del-estudiante';
```

---

## Checklist antes de hacer deploy de una migración

- [ ] Todas las tablas tienen `id UUID PRIMARY KEY`
- [ ] Todas las tablas tienen `created_at` y `updated_at` como `TIMESTAMPTZ`
- [ ] RLS habilitado con `ALTER TABLE ... ENABLE ROW LEVEL SECURITY`
- [ ] Políticas RLS definidas para cada rol
- [ ] Trigger `set_updated_at` creado para cada tabla
- [ ] Nombres en `snake_case` y en inglés
- [ ] Tablas en plural, columnas en singular
- [ ] Actualizar `PowerSyncManager.kt` si se agregaron columnas/tablas

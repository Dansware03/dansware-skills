---
name: documentacion-codigo
description: Estándares estrictos para documentar funciones, Server Actions y componentes TypeScript/React usando TSDoc, y generación automática de la web de documentación con TypeDoc bajo filosofía pragmática (YAGNI).
---

# Documentación de Código y TSDoc

Esta Skill define cómo el agente debe documentar el código fuente utilizando **TSDoc** y cómo se generará la web de documentación estática con **TypeDoc**.

## 1. Filosofía Lazy Dev para Documentar (YAGNI)

El mejor comentario es el que no hace falta escribir.

- **Prohibido documentar lo obvio:** Si una función se llama `obtenerEstudiantesActivos()` y devuelve `Estudiante[]`, NO escribas un comentario que diga "Obtiene los estudiantes activos".
- **Solo documenta el POR QUÉ y las REGLAS:** Escribe comentarios solo para explicar decisiones de negocio (ej. "Aplicamos factor 0.20 para convertir de escala base 100 a escala 20"), advertencias de rendimiento, o casos límite (edge cases).

## 2. Estándar TSDoc

Cuando una Server Action, Componente complejo o Utilidad requiera documentación, se debe usar estrictamente el formato TSDoc (`/** ... */`). Todo en **ESPAÑOL**.

### Ejemplo para una Server Action:

```typescript
/**
 * Calcula la calificación definitiva de una inscripción y la guarda en base de datos.
 *
 * @remarks
 * Esta función asume que la sumatoria de puntos ya fue validada (máximo 100).
 * Aplica el factor de conversión obligatorio de 0.20 para el Récord Académico.
 *
 * @param inscripcionId - El UUID de la inscripción en la base de datos.
 * @param totalPuntos - Sumatoria bruta sobre 100 puntos.
 * @returns La nota final en escala del 1 al 20, o un error de Supabase.
 * @throws {Error} Si el totalPuntos excede 100.
 */
export async function calcularNotaDefinitiva(inscripcionId: string, totalPuntos: number) { ... }

```

### Ejemplo para un Componente de React (Props):

En React, en lugar de documentar el componente, se documenta la **Interfaz** de las props para que TypeDoc la extraiga automáticamente:

```typescript
/**
 * Propiedades para el selector de estudiantes.
 */
interface SelectorEstudianteProps {
  /** El ID de la asignatura seleccionada previamente en cascada */
  asignaturaId: number
  /** Función que se emite cuando el docente hace clic en un estudiante */
  onSeleccion: (id: string) => void
}
```

## 3. Generación de la Web (TypeDoc)

El sistema utiliza `typedoc` para leer el código y crear un sitio web estático.
Si se te solicita "actualizar la web de documentación", debes ejecutar el comando configurado en el `package.json` (`npm run docs`) que invocará a TypeDoc.

**Regla de Salida:** TypeDoc depositará el HTML generado en la carpeta `/docs-web`. Esta carpeta DEBE estar en el `.gitignore` para no ensuciar el repositorio con archivos estáticos autogenerados.

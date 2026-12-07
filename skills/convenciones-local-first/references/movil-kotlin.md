# Referencia: Móvil — Kotlin / Android (PowerSync + Room)

Guía completa de convenciones y patrones para la app Android en Kotlin / Jetpack Compose.

---

## Convenciones de nomenclatura Kotlin

| Elemento       | Convención                               | Correcto ✅                                   | Incorrecto ❌                            |
| -------------- | ---------------------------------------- | --------------------------------------------- | ---------------------------------------- |
| Clases         | `PascalCase`                             | `StudentRepository`, `SyncManager`            | `student_repository`, `syncmanager`      |
| Interfaces     | `PascalCase`                             | `StudentDataSource`, `SyncCallback`           | `IStudentDataSource` (no usar prefijo I) |
| Funciones      | `camelCase`                              | `fetchLocalData()`, `syncWithCloud()`         | `fetch_local_data()`, `FetchData()`      |
| Variables      | `camelCase`                              | `studentName`, `isSyncing`, `enrollmentYear`  | `student_name`, `EsSync`                 |
| Constantes     | `UPPER_SNAKE_CASE` en `companion object` | `SUPABASE_URL`, `MAX_RETRY`                   | `supabaseUrl`, `maxRetry`                |
| Archivos       | `PascalCase`                             | `StudentRepository.kt`, `PowerSyncManager.kt` | `student_repository.kt`                  |
| Paquetes       | minúsculas, sin guiones                  | `com.ejemplo.app.student`, `com.ejemplo.app.sync` | `com.ejemplo.app.Student`              |
| Lambdas/params | `camelCase`                              | `onStudentSaved`, `onError`                   | `on_error`, `OnStudentSaved`             |

---

## Arquitectura de capas (MVVM)

```
UI Layer          →  Compose Screens + ViewModels
                         ↓
Domain Layer      →  Use Cases + Repository Interfaces
                         ↓
Data Layer        →  Repository Impl + Room DAOs + PowerSync
                         ↓
Sync Layer        →  PowerSyncDatabase + SupabaseConnector
```

**Regla de flujo de dependencias:**

- La UI **nunca** accede directamente a Room o PowerSync
- Los ViewModels **nunca** conocen Room ni Supabase
- Los Repositories son la única puerta de entrada a los datos

---

## Patrón completo: Entidad Room

```kotlin
/**
 * Entidad Room que mapea la tabla 'students' de Supabase/SQLite local.
 * El id es siempre UUID en formato String para compatibilidad con PowerSync.
 */
@Entity(tableName = "students")
data class Student(
    @PrimaryKey
    val id: String,                         // UUID como String
    @ColumnInfo(name = "first_name")
    val firstName: String,
    @ColumnInfo(name = "last_name")
    val lastName: String,
    @ColumnInfo(name = "birth_date")
    val birthDate: String?,
    val gender: String?,
    @ColumnInfo(name = "updated_at")
    val updatedAt: String
) {
    /** Nombre completo formateado para mostrar en la UI. */
    val fullName: String get() = "$firstName $lastName"
}
```

---

## Patrón completo: DAO

```kotlin
/**
 * DAO de acceso a datos de estudiantes en la base de datos Room local.
 * PowerSync sincroniza esta base de datos con Supabase automáticamente.
 */
@Dao
interface StudentDao {

    /**
     * Observa todos los estudiantes ordenados por apellido.
     * Emite automáticamente cuando PowerSync actualiza la tabla.
     *
     * @return Flow que emite la lista actualizada ante cada cambio.
     */
    @Query("SELECT * FROM students ORDER BY last_name ASC")
    fun observeAll(): Flow<List<Student>>

    /**
     * Obtiene un estudiante por su UUID.
     *
     * @param studentId UUID del estudiante a buscar.
     * @return El estudiante encontrado o null si no existe.
     */
    @Query("SELECT * FROM students WHERE id = :studentId")
    suspend fun getById(studentId: String): Student?

    /**
     * Inserta o reemplaza un estudiante. PowerSync usa REPLACE para sync.
     *
     * @param student Objeto Student a persistir.
     */
    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(student: Student)

    /**
     * Actualiza los datos de un estudiante existente.
     *
     * @param student Objeto Student con los datos actualizados.
     */
    @Update
    suspend fun update(student: Student)
}
```

---

## Patrón completo: Repository

```kotlin
/**
 * Implementación del repositorio de estudiantes.
 * Fuente única de verdad: lee de Room, escribe a través de PowerSync.
 */
class StudentRepositoryImpl @Inject constructor(
    private val studentDao: StudentDao,
    private val powerSyncDb: PowerSyncDatabase
) : StudentRepository {

    companion object {
        private const val TAG = "StudentRepository"   // Para Logcat
    }

    /**
     * Retorna un flujo reactivo con todos los estudiantes.
     * Se actualiza automáticamente cuando PowerSync sincroniza con Supabase.
     */
    override fun getAllStudents(): Flow<List<Student>> {
        return studentDao.observeAll()
    }

    /**
     * Guarda un nuevo estudiante aplicando la estrategia offline-first.
     * PowerSync propaga el cambio a Supabase cuando hay conexión disponible.
     *
     * @param student Datos del estudiante a guardar.
     * @throws Exception Si falla la escritura local.
     */
    override suspend fun saveStudent(student: Student) {
        try {
            // Escritura local inmediata (offline-first)
            studentDao.insert(student)
            // PowerSync detecta el cambio y lo propaga a Supabase
        } catch (e: Exception) {
            Log.e(TAG, "Error al guardar estudiante: ${e.message}", e)
            throw e
        }
    }

    /**
     * Busca un estudiante por su UUID.
     *
     * @param studentId UUID del estudiante.
     * @return El estudiante o null si no existe localmente.
     */
    override suspend fun getStudentById(studentId: String): Student? {
        return studentDao.getById(studentId)
    }
}
```

---

## Patrón completo: ViewModel

```kotlin
/**
 * ViewModel para la pantalla de lista de estudiantes.
 * Gestiona el estado de la UI y expone datos desde el repositorio.
 */
@HiltViewModel
class StudentListViewModel @Inject constructor(
    private val studentRepository: StudentRepository
) : ViewModel() {

    // Estado observable de la UI
    private val _uiState = MutableStateFlow<StudentListUiState>(StudentListUiState.Loading)
    val uiState: StateFlow<StudentListUiState> = _uiState.asStateFlow()

    // Texto de búsqueda observable
    private val _searchQuery = MutableStateFlow("")
    val searchQuery: StateFlow<String> = _searchQuery.asStateFlow()

    init {
        observeStudents()
    }

    /**
     * Inicia la observación reactiva de estudiantes desde el repositorio.
     * Se cancela automáticamente cuando el ViewModel es destruido.
     */
    private fun observeStudents() {
        viewModelScope.launch {
            studentRepository.getAllStudents()
                .catch { error ->
                    _uiState.value = StudentListUiState.Error(
                        message = error.message ?: "Error desconocido al cargar estudiantes"
                    )
                }
                .collect { studentList ->
                    _uiState.value = if (studentList.isEmpty()) {
                        StudentListUiState.Empty
                    } else {
                        StudentListUiState.Success(students = studentList)
                    }
                }
        }
    }

    /**
     * Actualiza el texto de búsqueda para filtrar la lista.
     *
     * @param query Texto de búsqueda ingresado por el usuario.
     */
    fun onSearchQueryChanged(query: String) {
        _searchQuery.value = query
    }
}

/**
 * Estados posibles de la pantalla de lista de estudiantes.
 */
sealed class StudentListUiState {
    data object Loading : StudentListUiState()
    data object Empty : StudentListUiState()
    data class Success(val students: List<Student>) : StudentListUiState()
    data class Error(val message: String) : StudentListUiState()
}
```

---

## Configuración de PowerSync

### Schema (debe estar sincronizado con Supabase)

```kotlin
/**
 * Definición del esquema local de PowerSync.
 * IMPORTANTE: Actualizar este objeto cada vez que se modifiquen tablas en Supabase.
 * Ejecutar 'docker-compose restart powersync' después de cambios de esquema.
 */
val AppSchema = Schema(
    Table(
        name = "students",
        columns = listOf(
            Column.text("first_name"),
            Column.text("last_name"),
            Column.text("birth_date"),
            Column.text("gender"),
            Column.text("nationality"),
            Column.text("address"),
            Column.text("updated_at")
        )
    ),
    Table(
        name = "academic_records",
        columns = listOf(
            Column.text("student_id"),
            Column.text("school_year"),
            Column.text("grade_level"),
            Column.text("grade_literal"),
            Column.text("teacher_id"),
            Column.text("updated_at")
        )
    )
)
```

### Manager de PowerSync

```kotlin
/**
 * Singleton que gestiona la conexión y ciclo de vida de PowerSync.
 * Provee acceso a la base de datos sincronizada.
 */
class PowerSyncManager private constructor(context: Context) {

    companion object {
        private const val DB_FILENAME = "app_local.db"

        @Volatile
        private var instance: PowerSyncManager? = null

        /**
         * Retorna la instancia singleton del manager.
         *
         * @param context Contexto de aplicación Android.
         */
        fun getInstance(context: Context): PowerSyncManager {
            return instance ?: synchronized(this) {
                instance ?: PowerSyncManager(context.applicationContext).also {
                    instance = it
                }
            }
        }
    }

    val database: PowerSyncDatabase = PowerSyncDatabase(
        factory = DatabaseDriverFactory(context),
        schema = AppSchema,
        dbFilename = DB_FILENAME
    )

    /**
     * Inicia la sincronización con Supabase. Llamar solo cuando el usuario esté autenticado.
     *
     * @param connector Conector de Supabase con las credenciales del usuario.
     */
    suspend fun startSync(connector: SupabaseConnector) {
        database.connect(connector)
    }

    /**
     * Detiene la sincronización. Llamar al cerrar sesión o la app.
     */
    suspend fun stopSync() {
        database.disconnect()
    }
}
```

---

## Configuración de endpoints (entorno local de desarrollo)

```kotlin
// SupabaseManager.kt
object SupabaseManager {
    // Cambiar la IP si el router asigna una dirección diferente
    private const val SUPABASE_URL = "http://192.168.X.X:54321"
    private const val SUPABASE_KEY  = "tu-anon-key-local"

    val client: SupabaseClient by lazy {
        createSupabaseClient(
            supabaseUrl = SUPABASE_URL,
            supabaseKey = SUPABASE_KEY
        ) {
            install(Auth)
            install(Postgrest)
        }
    }
}

// SupabaseConnector.kt
class SupabaseConnector : PowerSyncBackendConnector() {

    // Cambiar la IP si el router asigna una dirección diferente
    override val endpoint = "http://192.168.X.X:8088"

    override suspend fun fetchCredentials(): PowerSyncCredentials { ... }
    override suspend fun uploadData(database: PowerSyncDatabase) { ... }
}
```

---

## Estructura de directorios del proyecto Android

```
mobile/
├── app/
│   └── src/main/
│       ├── AndroidManifest.xml
│       └── java/com/ejemplo/app/
│           ├── MainActivity.kt
│           ├── di/                    # Módulos de Hilt
│           │   ├── DatabaseModule.kt
│           │   └── RepositoryModule.kt
│           ├── data/
│           │   ├── local/             # Room DAOs y Entities
│           │   │   ├── StudentDao.kt
│           │   │   └── StudentEntity.kt
│           │   ├── repository/        # Implementaciones de Repository
│           │   │   └── StudentRepositoryImpl.kt
│           │   └── sync/              # PowerSync y Supabase
│           │       ├── PowerSyncManager.kt
│           │       ├── SupabaseManager.kt
│           │       └── SupabaseConnector.kt
│           ├── domain/
│           │   ├── model/             # Modelos de dominio
│           │   │   └── Student.kt
│           │   └── repository/        # Interfaces de Repository
│           │       └── StudentRepository.kt
│           └── ui/
│               ├── students/          # Módulo de estudiantes
│               │   ├── StudentListScreen.kt
│               │   ├── StudentListViewModel.kt
│               │   └── StudentDetailScreen.kt
│               └── theme/             # AppTheme, colores, tipografía
│                   └── Theme.kt
```

---

## Checklist antes de hacer un commit (Android)

- [ ] Clases en `PascalCase`, funciones/variables en `camelCase`
- [ ] Comentarios en español, nombres de código en inglés
- [ ] KDoc (`/** */`) en todas las clases, funciones públicas y parámetros
- [ ] `AppSchema` actualizado si se modificaron tablas en Supabase
- [ ] No hay referencias directas a Room ni PowerSync desde la UI o ViewModels
- [ ] Estados de UI modelados como `sealed class` con `data object` y `data class`
- [ ] Coroutines lanzadas dentro de `viewModelScope.launch` (no `GlobalScope`)
- [ ] Manejo de errores con `catch` en los Flow y exponerlos vía `UiState.Error`

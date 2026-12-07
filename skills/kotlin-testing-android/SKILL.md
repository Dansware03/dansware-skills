---
name: kotlin-testing-android
description: Estrategia y patrones de testing para aplicaciones Android con Kotlin, Jetpack Compose, Room y sincronización offline-first. Cubre tests unitarios de ViewModels y repositorios con fakes/mocks (MockK, Turbine, JUnit 5), tests de UI con Compose Testing (composeTestRule), tests de Room en memoria, y cómo testear flujos offline-first. Compatible con Android 8 al 16 (API 26-36). Usar cuando se creen tests para ViewModels, repositorios, pantallas Compose, flujos de sincronización, o cuando haya dudas sobre qué testear y con qué herramientas en Android.
license: MIT
metadata:
  autor: Dansware
  version: "1.1.0"
  etiquetas:
    [
      testing,
      kotlin,
      android,
      compose,
      room,
      offline-first,
      viewmodel,
      turbine,
      mockk,
      hilt,
    ]
compatibility: Kotlin 2.x · Android 8-16 (API 26-36) · Compose BOM 2026 · JUnit 5 · MockK · Turbine · Hilt Testing
---

# Testing en Android (Kotlin / Jetpack Compose)

Esta skill define la estrategia de testing para aplicaciones Android modernas con Kotlin y Jetpack Compose, garantizando la calidad de la lógica de negocio, la UI y los flujos offline-first.

---

## Pirámide de Testing Android

```
          ╔═══════════════════════════╗
          ║  Tests de UI (Compose)    ║  ← Pocos (composeTestRule, pantallas críticas)
          ╚═══════════════════════════╝
        ╔═════════════════════════════════╗
        ║  Tests de Integración (Room)    ║  ← Moderados (BD en memoria)
        ╚═════════════════════════════════╝
       ╔═══════════════════════════════════════╗
       ║  Tests Unitarios (ViewModel / Repo)   ║  ← Muchos (coroutines, Turbine, MockK)
       ╚═══════════════════════════════════════╝
```

---

## Árbol de Decisión

**¿Estás testeando un ViewModel?**
→ Test unitario con `MockK` para el repositorio + `Turbine` para el `StateFlow`
→ Ver [Sección: Tests de ViewModel](#viewmodel)

**¿Estás testeando un Repository?**
→ Test unitario con fakes del DAO y PowerSyncDatabase mockeado
→ Ver [Sección: Tests de Repository](#repository)

**¿Estás testeando un DAO de Room?**
→ Test de integración con Room en memoria (`TestDatabase`)
→ Ver [Sección: Tests de Room](#room)

**¿Estás testeando una pantalla Compose?**
→ Test de UI con `createComposeRule()` + `composeTestRule`
→ Ver [Sección: Tests de UI Compose](#compose-ui)

**¿Estás testeando el flujo offline-first (sincronización local-remota)?**
→ Ver [Sección: Tests Offline-First](#powersync)

---

## Configuración: Dependencias de Testing

```toml
# libs.versions.toml
[versions]
junit5            = "5.11.4"
kotlinx-coroutines-test = "1.10.2"
mockk             = "1.14.11"
turbine           = "1.2.1"
room-testing      = "2.8.5" # o room3-testing = "3.0.3" con androidx.room3
hilt-testing      = "2.60.1"
compose-bom       = "2026.11.01"

[libraries]
# Tests unitarios
junit5-api        = { group = "org.junit.jupiter", name = "junit-jupiter-api",    version.ref = "junit5" }
junit5-engine     = { group = "org.junit.jupiter", name = "junit-jupiter-engine", version.ref = "junit5" }
junit5-params     = { group = "org.junit.jupiter", name = "junit-jupiter-params", version.ref = "junit5" }
coroutines-test   = { group = "org.jetbrains.kotlinx", name = "kotlinx-coroutines-test", version.ref = "kotlinx-coroutines-test" }
mockk             = { group = "io.mockk", name = "mockk", version.ref = "mockk" }
turbine           = { group = "app.cash.turbine", name = "turbine", version.ref = "turbine" }

# Tests de integración (Room)
room-testing      = { group = "androidx.room", name = "room-testing", version.ref = "room-testing" }
arch-core-testing = { group = "androidx.arch.core", name = "core-testing", version = "2.2.0" }

# Tests de UI (Compose + Hilt)
compose-bom       = { group = "androidx.compose", name = "compose-bom", version.ref = "compose-bom" }
compose-ui-test   = { group = "androidx.compose.ui", name = "ui-test-junit4" }
compose-ui-test-manifest = { group = "androidx.compose.ui", name = "ui-test-manifest" }
hilt-android-testing = { group = "com.google.dagger", name = "hilt-android-testing", version.ref = "hilt-testing" }
```

```kotlin
// build.gradle.kts del módulo :app
android {
    testOptions {
        unitTests {
            isIncludeAndroidResources = true   // Para Robolectric si se usa
            all { test ->
                test.useJUnitPlatform()        // Habilitar JUnit 5
            }
        }
    }
}

dependencies {
    // Tests unitarios (src/test/)
    testImplementation(libs.junit5.api)
    testImplementation(libs.junit5.params)
    testRuntimeOnly(libs.junit5.engine)
    testImplementation(libs.coroutines.test)
    testImplementation(libs.mockk)
    testImplementation(libs.turbine)

    // Tests de integración y UI (src/androidTest/)
    androidTestImplementation(platform(libs.compose.bom))
    androidTestImplementation(libs.room.testing)
    androidTestImplementation(libs.arch.core.testing)
    androidTestImplementation(libs.compose.ui.test)
    androidTestImplementation(libs.hilt.android.testing)
    debugImplementation(libs.compose.ui.test.manifest)
}
```

---

## Tests de ViewModel {#viewmodel}

```kotlin
// src/test/java/com/example/app/ui/enrollment/EnrollmentViewModelTest.kt
package com.example.app.ui.enrollment

import app.cash.turbine.test
import io.mockk.coEvery
import io.mockk.coVerify
import io.mockk.every
import io.mockk.mockk
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.test.StandardTestDispatcher
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain
import org.junit.jupiter.api.AfterEach
import org.junit.jupiter.api.Assertions.*
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.DisplayName
import org.junit.jupiter.api.Nested
import org.junit.jupiter.api.Test
import com.example.app.domain.model.Student
import com.example.app.domain.repository.StudentRepository

@ExperimentalCoroutinesApi
@DisplayName("EnrollmentViewModel")
class EnrollmentViewModelTest {

    // Dispatcher controlado para tests de coroutines
    private val testDispatcher = StandardTestDispatcher()

    private val studentRepository: StudentRepository = mockk()
    private lateinit var viewModel: EnrollmentViewModel

    @BeforeEach
    fun setUp() {
        Dispatchers.setMain(testDispatcher)
    }

    @AfterEach
    fun tearDown() {
        Dispatchers.resetMain()
    }

    /** Crea estudiantes de prueba para los tests. */
    private fun crearEstudiantesFalsos(cantidad: Int = 3): List<Student> {
        return (1..cantidad).map { i ->
            Student(
                id = "uuid-$i",
                firstName = "Nombre$i",
                lastName = "Apellido$i",
                grade = "PRIMER GRADO",
                section = "A",
            )
        }
    }

    @Nested
    @DisplayName("Dado que hay estudiantes en la BD")
    inner class ConEstudiantes {

        @Test
        @DisplayName("El estado inicial es Success con la lista de estudiantes")
        fun `emite Success cuando hay estudiantes`() = runTest {
            val estudiantesFalsos = crearEstudiantesFalsos()
            every { studentRepository.getAllStudents() } returns flowOf(estudiantesFalsos)

            viewModel = EnrollmentViewModel(studentRepository)

            viewModel.uiState.test {
                // Primer emit: Loading
                assertEquals(EnrollmentUiState.Loading, awaitItem())
                // Segundo emit: Success
                val estado = awaitItem()
                assertTrue(estado is EnrollmentUiState.Success)
                assertEquals(3, (estado as EnrollmentUiState.Success).students.size)
                cancelAndIgnoreRemainingEvents()
            }
        }
    }

    @Nested
    @DisplayName("Dado que la BD está vacía")
    inner class SinEstudiantes {

        @Test
        @DisplayName("El estado es Empty cuando no hay estudiantes")
        fun `emite Empty cuando no hay estudiantes`() = runTest {
            every { studentRepository.getAllStudents() } returns flowOf(emptyList())

            viewModel = EnrollmentViewModel(studentRepository)

            viewModel.uiState.test {
                awaitItem()  // Loading
                assertEquals(EnrollmentUiState.Empty, awaitItem())
                cancelAndIgnoreRemainingEvents()
            }
        }
    }

    @Nested
    @DisplayName("Cuando ocurre un error de red")
    inner class ConError {

        @Test
        @DisplayName("El estado es Error con el mensaje correspondiente")
        fun `emite Error cuando el repositorio lanza excepción`() = runTest {
            every { studentRepository.getAllStudents() } returns
                kotlinx.coroutines.flow.flow { throw RuntimeException("Sin conexión") }

            viewModel = EnrollmentViewModel(studentRepository)

            viewModel.uiState.test {
                awaitItem()  // Loading
                val estado = awaitItem()
                assertTrue(estado is EnrollmentUiState.Error)
                assertTrue((estado as EnrollmentUiState.Error).message.contains("Sin conexión"))
                cancelAndIgnoreRemainingEvents()
            }
        }
    }

    @Test
    @DisplayName("enrollStudent llama al repositorio con los IDs correctos")
    fun `enrollStudent invoca el repositorio`() = runTest {
        every { studentRepository.getAllStudents() } returns flowOf(emptyList())
        coEvery { studentRepository.enrollStudent(any(), any()) } returns Unit

        viewModel = EnrollmentViewModel(studentRepository)
        viewModel.enrollStudent(studentId = "uuid-1", sectionId = "section-A")

        testDispatcher.scheduler.advanceUntilIdle()

        coVerify(exactly = 1) { studentRepository.enrollStudent("uuid-1", "section-A") }
    }
}
```

---

## Tests de Repository {#repository}

```kotlin
// src/test/java/com/example/app/data/repository/StudentRepositoryImplTest.kt
package com.example.app.data.repository

import app.cash.turbine.test
import io.mockk.coEvery
import io.mockk.coVerify
import io.mockk.every
import io.mockk.mockk
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.test.runTest
import org.junit.jupiter.api.Assertions.*
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.DisplayName
import org.junit.jupiter.api.Test
import com.example.app.data.local.StudentDao
import com.example.app.data.local.StudentEntity
import com.example.app.domain.model.Student

@ExperimentalCoroutinesApi
@DisplayName("StudentRepositoryImpl")
class StudentRepositoryImplTest {

    private val studentDao: StudentDao = mockk()
    private lateinit var repository: StudentRepositoryImpl

    @BeforeEach
    fun setUp() {
        repository = StudentRepositoryImpl(studentDao)
    }

    /** Crea una entidad Room de prueba. */
    private fun crearEntidad(
        id: String = "uuid-test",
        firstName: String = "María",
        lastName: String = "González",
    ) = StudentEntity(
        id = id,
        firstName = firstName,
        lastName = lastName,
        birthDate = "2012-05-20",
        gender = "F",
        updatedAt = "2026-06-07T00:00:00Z",
    )

    @Test
    @DisplayName("getAllStudents delega al DAO y mapea correctamente")
    fun `getAllStudents retorna flujo mapeado desde el DAO`() = runTest {
        val entidades = listOf(crearEntidad())
        every { studentDao.observeAll() } returns flowOf(entidades)

        repository.getAllStudents().test {
            val estudiantes = awaitItem()
            assertEquals(1, estudiantes.size)
            assertEquals("María", estudiantes[0].firstName)
            awaitComplete()
        }
    }

    @Test
    @DisplayName("saveStudent inserta en el DAO")
    fun `saveStudent llama insert en el DAO`() = runTest {
        coEvery { studentDao.insert(any()) } returns Unit

        val estudiante = Student(
            id = "uuid-nuevo",
            firstName = "Carlos",
            lastName = "Ramírez",
            grade = "SEGUNDO GRADO",
            section = "B",
        )

        repository.saveStudent(estudiante)

        coVerify(exactly = 1) { studentDao.insert(any()) }
    }

    @Test
    @DisplayName("saveStudent propaga la excepción del DAO")
    fun `saveStudent relanza excepciones del DAO`() = runTest {
        coEvery { studentDao.insert(any()) } throws RuntimeException("Fallo en BD local")

        val estudiante = Student("id", "Test", "Test", "PRIMER GRADO", "A")

        assertThrows(RuntimeException::class.java) {
            kotlinx.coroutines.runBlocking { repository.saveStudent(estudiante) }
        }
    }
}
```

---

## Tests de DAO con Room en Memoria {#room}

```kotlin
// src/androidTest/java/com/example/app/data/local/StudentDaoTest.kt
package com.example.app.data.local

import androidx.room.Room
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import app.cash.turbine.test
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.runTest
import org.junit.After
import org.junit.Assert.*
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith

/**
 * Tests de integración del StudentDao con Room en memoria.
 * Corre en un dispositivo o emulador Android.
 */
@RunWith(AndroidJUnit4::class)
@ExperimentalCoroutinesApi
class StudentDaoTest {

    private lateinit var baseDatos: AppDatabase
    private lateinit var studentDao: StudentDao

    @Before
    fun crearBaseDatos() {
        // Base de datos en memoria — se destruye al cerrar
        baseDatos = Room.inMemoryDatabaseBuilder(
            context    = ApplicationProvider.getApplicationContext(),
            klass      = AppDatabase::class.java,
        )
            .allowMainThreadQueries()   // Solo en tests
            .build()

        studentDao = baseDatos.studentDao()
    }

    @After
    fun cerrarBaseDatos() {
        baseDatos.close()
    }

    /** Crea una entidad de prueba para los tests. */
    private fun crearEntidad(
        id: String = "uuid-maria",
        firstName: String = "María",
    ) = StudentEntity(
        id = id,
        firstName = firstName,
        lastName = "González",
        birthDate = "2012-05-20",
        gender = "F",
        updatedAt = "2026-06-07T00:00:00Z",
    )

    @Test
    fun insertar_y_observar_estudiante() = runTest {
        val entidad = crearEntidad()
        studentDao.insert(entidad)

        studentDao.observeAll().test {
            val lista = awaitItem()
            assertEquals(1, lista.size)
            assertEquals("María", lista[0].firstName)
            cancelAndIgnoreRemainingEvents()
        }
    }

    @Test
    fun obtener_por_id_retorna_entidad_correcta() = runTest {
        val entidad = crearEntidad()
        studentDao.insert(entidad)

        val resultado = studentDao.getById("uuid-maria")

        assertNotNull(resultado)
        assertEquals("María", resultado?.firstName)
    }

    @Test
    fun obtener_por_id_inexistente_retorna_null() = runTest {
        val resultado = studentDao.getById("id-que-no-existe")
        assertNull(resultado)
    }

    @Test
    fun insertar_con_conflicto_reemplaza_existente() = runTest {
        val original = crearEntidad(firstName = "María")
        val actualizado = crearEntidad(firstName = "Maria José")   // Mismo id

        studentDao.insert(original)
        studentDao.insert(actualizado)   // OnConflictStrategy.REPLACE

        val resultado = studentDao.getById("uuid-maria")
        assertEquals("Maria José", resultado?.firstName)
    }

    @Test
    fun bd_vacia_retorna_lista_vacia() = runTest {
        studentDao.observeAll().test {
            val lista = awaitItem()
            assertTrue(lista.isEmpty())
            cancelAndIgnoreRemainingEvents()
        }
    }
}
```

---

## Tests de UI con Compose Testing {#compose-ui}

```kotlin
// src/androidTest/java/com/example/app/ui/enrollment/EnrollmentScreenTest.kt
package com.example.app.ui.enrollment

import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import dagger.hilt.android.testing.HiltAndroidRule
import dagger.hilt.android.testing.HiltAndroidTest
import io.mockk.every
import io.mockk.mockk
import kotlinx.coroutines.flow.MutableStateFlow
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import com.example.app.domain.model.Student
import com.example.app.presentation.theme.AppTheme

/**
 * Tests de la pantalla EnrollmentScreen con Compose Testing.
 * Verifica que los elementos visuales correctos se muestran según el estado.
 */
@HiltAndroidTest
class EnrollmentScreenTest {

    @get:Rule(order = 0)
    val hiltRule = HiltAndroidRule(this)

    @get:Rule(order = 1)
    val composeRule = createComposeRule()

    /** Estado de UI controlado para los tests. */
    private val estadoUI = MutableStateFlow<EnrollmentUiState>(EnrollmentUiState.Loading)
    private val viewModel: EnrollmentViewModel = mockk(relaxed = true)

    @Before
    fun setUp() {
        hiltRule.inject()
        every { viewModel.uiState } returns estadoUI
    }

    @Test
    fun muestra_indicador_de_carga_en_estado_loading() {
        estadoUI.value = EnrollmentUiState.Loading

        composeRule.setContent {
            AppTheme {
                EnrollmentScreen(viewModel = viewModel)
            }
        }

        // Verificar que el indicador de carga es visible
        composeRule.onNodeWithTag("loading_indicator").assertIsDisplayed()
    }

    @Test
    fun muestra_lista_de_estudiantes_en_estado_success() {
        val estudiantes = listOf(
            Student("1", "María", "González", "PRIMER GRADO", "A"),
            Student("2", "Carlos", "Ramírez", "PRIMER GRADO", "A"),
        )
        estadoUI.value = EnrollmentUiState.Success(estudiantes)

        composeRule.setContent {
            AppTheme {
                EnrollmentScreen(viewModel = viewModel)
            }
        }

        // Verificar que los nombres aparecen en la lista
        composeRule.onNodeWithText("María González").assertIsDisplayed()
        composeRule.onNodeWithText("Carlos Ramírez").assertIsDisplayed()
    }

    @Test
    fun muestra_mensaje_vacio_cuando_no_hay_estudiantes() {
        estadoUI.value = EnrollmentUiState.Empty

        composeRule.setContent {
            AppTheme {
                EnrollmentScreen(viewModel = viewModel)
            }
        }

        composeRule.onNodeWithTag("empty_state").assertIsDisplayed()
        composeRule.onNodeWithText("No hay estudiantes inscritos").assertIsDisplayed()
    }

    @Test
    fun muestra_mensaje_de_error_cuando_falla() {
        estadoUI.value = EnrollmentUiState.Error("Error de conexión")

        composeRule.setContent {
            AppTheme {
                EnrollmentScreen(viewModel = viewModel)
            }
        }

        composeRule.onNodeWithTag("error_message").assertIsDisplayed()
        composeRule.onNodeWithText("Error de conexión").assertIsDisplayed()
    }

    @Test
    fun boton_inscribir_navega_al_formulario() {
        val estudiantes = listOf(
            Student("1", "María", "González", "PRIMER GRADO", "A"),
        )
        estadoUI.value = EnrollmentUiState.Success(estudiantes)

        var navego = false

        composeRule.setContent {
            AppTheme {
                EnrollmentScreen(
                    viewModel = viewModel,
                    onNavigateToForm = { navego = true },
                )
            }
        }

        composeRule.onNodeWithTag("btn_nueva_inscripcion").performClick()
        assert(navego) { "Se esperaba navegar al formulario al hacer clic" }
    }
}
```

---

## Tests Offline-First (Sincronización Local-Remota) {#powersync}

```kotlin
// src/test/java/com/example/app/data/sync/OfflineFirstStrategyTest.kt
package com.example.app.data.sync

import io.mockk.*
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.runTest
import org.junit.jupiter.api.Assertions.*
import org.junit.jupiter.api.DisplayName
import org.junit.jupiter.api.Test

/**
 * Tests del comportamiento offline-first (Room / PowerSync / WorkManager).
 * Verifica que los datos se escriben localmente ANTES de intentar sincronizar.
 */
@ExperimentalCoroutinesApi
@DisplayName("Estrategia Offline-First")
class OfflineFirstStrategyTest {

    @Test
    @DisplayName("Los datos se guardan localmente aunque no haya conexión")
    fun `guardar estudiante persiste localmente sin importar el estado de red`() = runTest {
        val daoFake = FakeStudentDao()
        val repository = StudentRepositoryImpl(daoFake)

        val estudiante = Student("id-1", "María", "González", "PRIMER GRADO", "A")

        // Simular operación sin conexión remota
        repository.saveStudent(estudiante)

        // El DAO local debe tener el registro aunque el backend remoto no esté disponible
        assertEquals(1, daoFake.estudiantesGuardados.size)
        assertEquals("María", daoFake.estudiantesGuardados[0].firstName)
    }

    @Test
    @DisplayName("La UI responde inmediatamente con los datos locales")
    fun `el flow del DAO emite antes de la sincronización remota`() = runTest {
        val daoFake = FakeStudentDao()
        val repository = StudentRepositoryImpl(daoFake)

        // Insertar directamente en el DAO (simula lo que PowerSync haría al sincronizar)
        daoFake.insertarDirecto(
            StudentEntity("id-1", "Carlos", "Ramírez", "2011-08-15", "M", "2026-06-07")
        )

        // Verificar que el repositorio refleja los datos del DAO local inmediatamente
        val estudiantes = mutableListOf<List<Student>>()
        repository.getAllStudents().collect { estudiantes.add(it) }

        assertTrue(estudiantes.isNotEmpty())
        assertEquals("Carlos", estudiantes.first()[0].firstName)
    }
}

/** DAO falso en memoria para tests unitarios de PowerSync. */
class FakeStudentDao : StudentDao {

    val estudiantesGuardados = mutableListOf<StudentEntity>()
    private val _datos = mutableListOf<StudentEntity>()

    override fun observeAll() = kotlinx.coroutines.flow.flow {
        emit(_datos.toList())
    }

    override suspend fun getById(studentId: String): StudentEntity? {
        return _datos.find { it.id == studentId }
    }

    override suspend fun insert(student: StudentEntity) {
        estudiantesGuardados.add(student)
        _datos.removeIf { it.id == student.id }
        _datos.add(student)
    }

    override suspend fun update(student: StudentEntity) {
        _datos.replaceAll { if (it.id == student.id) student else it }
    }

    fun insertarDirecto(entity: StudentEntity) {
        _datos.add(entity)
    }
}
```

---

## Comandos para Ejecutar Tests en Android

```batch
:: Tests unitarios (no requieren dispositivo Android)
gradlew :app:test --tests "com.example.app.*"

:: Tests con filtro por anotación/tag
gradlew :app:test --tests "com.example.app.ui.enrollment.EnrollmentViewModelTest"

:: Tests de integración (requieren emulador o dispositivo)
gradlew :app:connectedAndroidTest

:: Reporte de cobertura
gradlew :app:jacocoTestReport

:: Solo tests rápidos (excluir tests de UI)
gradlew :app:test --tests "com.example.app.data.*" --tests "com.example.app.domain.*"
```

---

## Checklist de Tests Android antes de Commit

- [ ] ¿El ViewModel tiene tests con `Turbine` para cada estado de UI?
- [ ] ¿Los tests del ViewModel usan `StandardTestDispatcher`?
- [ ] ¿Los tests del DAO usan Room en memoria (no la BD de producción)?
- [ ] ¿Los tests del Repository verifican que el DAO es llamado correctamente con `MockK`?
- [ ] ¿Los tests de UI verifican solo lo visible, no la lógica de negocio?
- [ ] ¿Los elementos de Compose tienen `testTag` para poder referenciarlos?
- [ ] ¿Todos los coroutines en tests usan `runTest` (no `runBlocking`)?
- [ ] ¿`gradlew :app:test` pasa sin errores?

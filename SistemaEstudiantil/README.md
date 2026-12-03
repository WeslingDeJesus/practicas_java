# SIGE — Sistema Integral de Gestión Estudiantil

Sistema web universitario con **microservicios Spring Boot**, **MySQL con procedimientos almacenados** para todos los
CRUD, **mapa y geolocalización** de recintos y aulas, y un **asistente con IA (Claude)** que responde las preguntas
institucionales de los estudiantes: procesos, inscripción, notas, horarios, anuncios, calendario, recintos y más.

La institución de los datos de ejemplo, *Universidad del Valle Dorado*, es ficticia.

```
                    Navegador (React + Vite, :5173)
                                │  /api/**
                                ▼
                   ┌────────────────────────┐
                   │   API Gateway  :9000   │   rutas lb:// con lista fija de servicios
                   └───────────┬────────────┘
        ┌──────────────┬───────┴──────┬────────────────┬────────────────────┐
        ▼              ▼              ▼                ▼                    ▼
 servicio-auth  servicio-academico  servicio-campus  servicio-comunicaciones  servicio-asistente
    :9001            :9002              :9003              :9004                    :9005
 usuarios, JWT  carreras, pensum,   recintos, edificios, anuncios, calendario,   chat con Claude
 bitácora       materias, períodos, aulas, mapa,       trámites, preguntas      (tool use) o
                docentes, estudiantes, geocodificación frecuentes, búsqueda    modo básico
                secciones, inscripción, (OpenStreetMap)  FULLTEXT                     │
                calificaciones, índice                                              │ consulta los
        │              │   ▲  ▲          │                │                        │ demás servicios
        ▼              ▼   │  │          ▼                ▼                        ▼ con el JWT del usuario
    sige_auth   sige_academico          sige_campus   sige_comunicaciones     sige_asistente
                (MySQL de WAMP: una base por microservicio, todo el acceso con CALL sp_...)
```

## Tecnologías

| Capa | Tecnología |
|---|---|
| Backend | Java 21, Spring Boot 4.2, Spring Cloud 2026.0 (Gateway, LoadBalancer con lista fija de servicios), hilos virtuales, Spring JDBC, Bean Validation |
| Seguridad | JWT (jjwt, HMAC-SHA256) validado en cada microservicio, BCrypt, roles `ESTUDIANTE`, `DOCENTE`, `ADMIN` |
| Base de datos | MySQL 8.4 (WAMP), **una base por microservicio**, 130 procedimientos almacenados y funciones |
| IA | API de Claude con el SDK oficial `com.anthropic:anthropic-java` (modelo `claude-opus-5-5`, *tool use*) |
| Mapas | Leaflet + OpenStreetMap, geocodificación con Nominatim, API de Geolocalización del navegador, `ST_Distance_Sphere` de MySQL |
| Frontend | React 19, Vite 8, Axios (reutiliza componentes, hooks y estilos de ExtraSistem) |

## Requisitos

- **JDK 21** (`java -version`)
- **Node.js 20+**
- **WAMP encendido** (MySQL 8 en el puerto 3306, usuario `root` sin contraseña, la configuración por defecto de WAMP)
- Internet la primera vez (dependencias de Maven y npm) y para ver los mapas
- Opcional: una **API key de Anthropic** para el asistente con IA

## Cómo ejecutarlo

1. Enciende **WAMP** y espera a que el icono quede en verde.
2. Doble clic en **`iniciar.cmd`** (o `.\iniciar.ps1` en PowerShell). El script:
   - comprueba MySQL,
   - compila el backend la primera vez (unos minutos),
   - abre una ventana por servicio: los 5 microservicios y el gateway,
   - instala las dependencias del frontend y lo arranca.
3. Abre **http://localhost:5173**.

Al arrancar, cada microservicio crea su base (`sige_auth`, `sige_academico`, `sige_campus`, `sige_comunicaciones`,
`sige_asistente`), aplica sus tablas y procedimientos almacenados y, si está vacía, carga los datos de ejemplo.

Para detener todo: **`detener.cmd`** (o `.\detener.ps1`) y cierra la ventana del frontend.
Opciones: `.\iniciar.ps1 -Compilar` recompila; `.\iniciar.ps1 -SinFrontend` solo arranca el backend.

### En Linux con Docker

Solo hace falta Docker (no JDK, Node ni MySQL). Desde la carpeta `SistemaEstudiantil`:

```bash
docker compose up -d --build   # la primera vez compila y descarga dependencias (unos minutos)
docker compose logs -f         # registros (o: docker compose logs -f servicio-auth)
docker compose down            # detiene todo; con -v borra además los datos y se recargan los de ejemplo
```

Abre **http://localhost:5174** (puerto 5174 porque el 5173 suele estar ocupado). MySQL 8.4 corre en un contenedor
(`127.0.0.1:3306`, root sin contraseña, como WAMP) y los servicios usan la red del host, así que la configuración
es la misma. Tras cambiar código del backend, vuelve a ejecutar `docker compose up -d --build`; el frontend recarga solo.

**Asistente con modelo local**: por defecto usa [Ollama](https://ollama.com) en un contenedor (`127.0.0.1:11434`)
con `qwen3:4b-instruct`, que se descarga solo la primera vez (2.5 GB). Funciona en CPU, sin tarjeta gráfica:
la primera pregunta tarda un par de minutos (carga el modelo) y las siguientes unos 30-70 s. Mientras está cargado
ocupa unos 4.5 GB de RAM y se libera tras 30 minutos sin preguntas. Para probar otro modelo de Ollama, elige uno
con soporte de herramientas (*tools*) y, en CPU, sin razonamiento (*thinking*), que lo haría mucho más lento:

```bash
SIGE_IA_MODELO=<modelo> docker compose up -d    # se descarga solo; un modelo más grande es más preciso y más lento
```

**Asistente con Gemini** (vía el proxy [LiteLLM](https://github.com/BerriAI/litellm), que traduce el formato de la
API de Anthropic al de Gemini, sin cambiar el código):

1. Crea una API key en https://aistudio.google.com/apikey (cuenta personal de Google; tiene nivel gratuito).
2. `cp .env.ejemplo .env`, pega la clave en `GEMINI_API_KEY` y genera la clave interna `LITELLM_MASTER_KEY`.
   `.env` está en `.gitignore`: nunca subas tus claves a git.
3. `docker compose up -d`. Por defecto usa `gemini-flash-lite-latest`; cámbialo con `GEMINI_MODELO` en `.env`.
   En el nivel gratuito el límite es por minuto y por modelo (5 peticiones/minuto en el Flash normal) y cada
   pregunta gasta 2 o 3; si se supera, el asistente responde en modo básico hasta que se recupera.

Para volver al modelo local, comenta la línea `COMPOSE_FILE` de `.env` y ejecuta `docker compose up -d --remove-orphans`.
Ten en cuenta que el asistente envía al modelo datos del estudiante (notas, horario); en el nivel gratuito de Gemini,
Google puede usar ese contenido para mejorar sus productos.

Para usar Claude en lugar del modelo local:
`ANTHROPIC_BASE_URL= ANTHROPIC_API_KEY=sk-ant-... SIGE_IA_MODELO=claude-opus-5-5 docker compose up -d`.

<details>
<summary>Arranque manual (sin el script)</summary>

```powershell
cd backend
.\mvnw.cmd -DskipTests install
# Una terminal por servicio (iniciar.ps1 añade -XX:+UseSerialGC -XX:TieredStopAtLevel=1 para gastar menos RAM):
java -jar servicio-auth\target\servicio-auth-1.0.0.jar
java -jar servicio-academico\target\servicio-academico-1.0.0.jar
java -jar servicio-campus\target\servicio-campus-1.0.0.jar
java -jar servicio-comunicaciones\target\servicio-comunicaciones-1.0.0.jar
java -jar servicio-asistente\target\servicio-asistente-1.0.0.jar
java -jar api-gateway\target\api-gateway-1.0.0.jar
# Frontend
cd ..\frontend
npm install
npm run dev
```
</details>

## Usuarios de demostración (contraseña `demo1234`)

| Usuario | Rol | Para probar |
|---|---|---|
| `2026-0101` | Estudiante · Ana María Rodríguez (Ing. de Software) | Panel, inscripción 2027-1 (con prerrequisitos pendientes), horario, récord con una materia reprobada, asistente |
| `2025-0102`, `2025-0103`… `2026-0111`, `2025-0112` | Estudiantes | Otras carreras, recintos y cohortes (usuario = matrícula) |
| `pguzman` | Docente · 4 secciones en 2026-3 | Lista de clase, registrar notas finales y publicarlas |
| `jmartinez`, `msantos`, `lfernandez`, `rjimenez`, `calmonte`, `ftaveras`, `ybatista`, `hvaldez`, `prosario` | Docentes | |
| `admin`, `registro` | Administración académica | Todo el CRUD, usuarios, indicadores |

Datos de ejemplo: 4 carreras, 31 materias con prerrequisitos, 5 períodos (tres cerrados, **2026-3 en curso** y **2027-1
con inscripción abierta**), 10 docentes, 48 estudiantes con historial de notas, 99 secciones, 5 recintos con 8 edificios y
25 aulas, 9 anuncios, 24 fechas de calendario, 14 trámites y 22 preguntas frecuentes.

Para volver a los datos de ejemplo: detén el backend, borra las bases `sige_*` (por ejemplo desde phpMyAdmin de WAMP) y
vuelve a iniciar. Para empezar sin datos de ejemplo pon `sige.db.datos-demo=false` en el `application.properties` de
cada servicio: servicio-auth crea entonces solo el usuario `admin` / `admin1234`, que debe cambiar la contraseña al entrar.

## Qué hace cada rol

| Módulo | Estudiante | Docente | Administración |
|---|---|---|---|
| Panel | Índice, créditos, avance, clases de hoy, fechas y anuncios | Secciones, estudiantes y notas pendientes | Indicadores por carrera, rendimiento, inscripciones por período, campus y uso del asistente |
| Asistente IA | ✔ | ✔ | ✔ |
| Inscripción | Oferta de su pensum, prerrequisitos, cupos, créditos; inscribir y retirar | | Inscribir o retirar en nombre del estudiante (también tardía) |
| Mi horario | Cuadrícula semanal y enlace al aula en el mapa | | |
| Calificaciones | Récord por período con índice | Lista de clase: registrar y publicar | Récord completo de cualquier estudiante |
| Estudiantes, Docentes | | | Fichas, cuenta de acceso automática con contraseña temporal |
| Carreras y pensum, Materias, Períodos, Secciones | | | CRUD completo, prerrequisitos, período actual, aulas y horarios |
| Recintos y aulas | Mapa, recinto más cercano, buscar aula, cómo llegar | Igual | Además CRUD con selector en el mapa y búsqueda de direcciones |
| Calendario, Anuncios, Trámites y preguntas | Consulta | Consulta | CRUD |
| Usuarios | | | Cuentas, desbloqueo, restablecer contraseña, bitácora de accesos |

## Base de datos y procedimientos almacenados

Cada microservicio tiene su base y sus scripts en `src/main/resources/db/`:

| Archivo | Contenido |
|---|---|
| `01_esquema.sql` | Tablas (`CREATE TABLE IF NOT EXISTS`, InnoDB, utf8mb4) |
| `02_procedimientos.sql` | Vistas, funciones y procedimientos (`DROP` + `CREATE`, se actualizan en cada arranque) |
| `03_datos_demo.sql` | Procedimiento `sp_demo_cargar()` que llena la base solo si está vacía |

Los scripts usan la directiva `DELIMITER` igual que el cliente `mysql`, así que también se pueden ejecutar a mano en
phpMyAdmin o MySQL Workbench. El código Java **nunca escribe SQL**: todas las operaciones son `CALL sp_...` a través de
la clase `Procedimientos` del módulo `comun`.

Las reglas de negocio viven en los procedimientos y se informan con `SIGNAL SQLSTATE '45000'`:
`MYSQL_ERRNO` 5400 → HTTP 400, 5403 → 403, 5404 → 404 y 5409 → 409. El mensaje llega tal cual al usuario.

| Base | Procedimientos principales |
|---|---|
| `sige_auth` | `sp_usuario_listar/obtener/crear/actualizar/eliminar`, `sp_usuario_por_nombre`, `sp_usuario_login_fallido` (bloqueo tras 5 intentos), `sp_usuario_login_exitoso`, `sp_usuario_cambiar_password`, `sp_usuario_desbloquear`, `sp_acceso_registrar/listar` |
| `sige_academico` | CRUD de carreras, materias, períodos, docentes, estudiantes y secciones; `sp_pensum_*`, `sp_prerrequisito_*` (sin ciclos, con CTE recursiva), `sp_inscripcion_crear` (estado del estudiante, período abierto, pensum, prerrequisitos aprobados, materia ya aprobada o en curso, cupo, choque de horario por máscara de bits de días, máximo de créditos), `sp_inscripcion_retirar` (fecha límite), `sp_oferta_estudiante`, `sp_calificacion_registrar/publicar`, `sp_record_estudiante`, `sp_indice_estudiante`, `sp_indice_por_periodo`, `sp_resumen_*`; funciones `fn_literal`, `fn_puntos`, `fn_materia_aprobada`, `fn_materia_en_curso`, `fn_dias_mascara` |
| `sige_campus` | CRUD de recintos, edificios y aulas (validación de coordenadas, pisos y capacidad), `sp_recinto_cercanos` con `ST_Distance_Sphere`, `sp_aula_buscar`, `sp_campus_resumen` |
| `sige_comunicaciones` | CRUD de anuncios, eventos, trámites y preguntas; `sp_anuncio_vigentes` (por audiencia y fechas), `sp_evento_proximos`, `sp_conocimiento_buscar` (FULLTEXT por relevancia en preguntas, trámites, anuncios y calendario) |
| `sige_asistente` | `sp_conversacion_*`, `sp_mensaje_agregar/listar/valorar`, `sp_asistente_estadisticas` |

**Escala de calificaciones**: 1er parcial 25 + 2do parcial 25 + prácticas 20 + examen final 30 = 100.
A 90-100 (4) · B 80-89 (3) · C 70-79 (2) · D 60-69 (1) · F < 60 (0); se aprueba con 70. El índice es el promedio de
puntos ponderado por créditos. Estos valores son de ejemplo: ajústalos al reglamento de tu institución.

## Microservicios: cómo se comunican

- El **gateway** enruta `/api/auth/**` y `/api/usuarios/**` → auth, `/api/academico/**` → académico, `/api/campus/**` →
  campus, `/api/comunicaciones/**` → comunicaciones y `/api/asistente/**` → asistente, localizándolos por
  nombre (`lb://nombre-del-servicio`) en una **lista fija** (`spring.cloud.discovery.client.simple.instances`, en
  `sige-comun.properties` y en el gateway). En una sola PC no hace falta un servidor Eureka aparte: es un proceso
  Java menos.
- Cada servicio valida el **JWT** con el mismo secreto (`SIGE_JWT_SECRETO`) y aplica los roles con `@Requiere`.
- Llamadas entre servicios (`ClienteServicios` en `comun`) reenviando el token del usuario:
  - académico → auth: crea la cuenta del estudiante o docente al registrarlo;
  - académico → campus: valida el aula (capacidad y disponibilidad) al crear una sección y obtiene el nombre del recinto;
  - comunicaciones → campus: nombre del recinto de un anuncio o evento;
  - asistente → académico, campus y comunicaciones: las herramientas de la IA.
- Se guarda además el nombre del aula y del recinto en la sección como "foto" del dato, sin clave foránea entre bases.

## Geolocalización

- **Mapa** (Leaflet + OpenStreetMap) con los 5 recintos y los edificios del recinto elegido; ventana con dirección,
  teléfono, edificios y aulas.
- **Recinto más cercano**: el navegador entrega la ubicación del usuario (API de Geolocalización) y
  `sp_recinto_cercanos` ordena los recintos por distancia con `ST_Distance_Sphere`.
- **Cómo llegar**: abre la ruta en OpenStreetMap desde la ubicación del usuario.
- **Buscar aula** (por código, nombre o recursos) y enlace "Ver en el mapa" desde *Mi horario*.
- **Administración**: al crear o editar un recinto o edificio, busca la dirección (geocodificación con Nominatim) o
  haz clic en el mapa; la dirección se completa por geocodificación inversa. El servicio respeta la política de uso de
  Nominatim: máximo una petición por segundo, `User-Agent` propio y caché.

## Asistente IA

El servicio `servicio-asistente` usa la **API de Claude** con *tool use*: Claude decide qué consultar y el servicio
ejecuta esas herramientas contra los demás microservicios **con el token del usuario**. Así un estudiante solo obtiene
sus propias notas y horario.

| Herramienta | Quién | Qué consulta |
|---|---|---|
| `buscar_informacion_institucional` | Todos | Preguntas frecuentes, trámites, anuncios y calendario (búsqueda FULLTEXT) |
| `listar_tramites`, `consultar_anuncios`, `consultar_calendario`, `consultar_periodos`, `consultar_carreras`, `consultar_recintos`, `buscar_aulas` | Todos | Información institucional |
| `consultar_mi_situacion_academica`, `consultar_mis_calificaciones`, `consultar_mi_horario`, `consultar_oferta_inscripcion`, `consultar_mi_perfil` | Estudiante | Sus propios datos |
| `consultar_mis_secciones`, `consultar_mi_resumen_docente` | Docente | Sus secciones |
| `consultar_resumen_institucional` | Administración | Indicadores |

**Activarlo**: crea una API key en https://console.anthropic.com y defínela antes de iniciar:

```powershell
setx ANTHROPIC_API_KEY "sk-ant-..."   # abre una terminal nueva después
```

Configuración en `backend/servicio-asistente/src/main/resources/application.properties`: modelo
(`sige.ia.modelo`, por defecto `claude-opus-5-5`), esfuerzo (`sige.ia.esfuerzo=medium`), máximo de tokens, rondas de
herramientas y mensajes de historial. La solicitud usa caché del prompt del sistema y `fallbacks` del lado del servidor
por si el modelo rechaza una consulta. El uso de la API tiene costo según los tokens consumidos.

**Sin API key** (o si la API falla) el asistente responde en **modo básico**: detecta la intención por palabras clave
y usa las mismas herramientas para armar la respuesta (notas, horario, oferta, recintos, calendario, anuncios o el
mejor resultado de la base de conocimiento). La interfaz indica el modo de cada respuesta. Lo que el asistente sabe
de procesos sale de **Trámites y preguntas**: cuando administración edita esa información, el asistente la usa de
inmediato.

Las conversaciones se guardan por usuario, se pueden valorar (útil / no útil) y administración ve las estadísticas de
uso en su panel.

## API

Todas las rutas pasan por `http://localhost:9000/api` y, salvo el login, requieren `Authorization: Bearer <token>`.
Errores: `{ status, mensaje, errores? }`.

| Servicio | Rutas principales |
|---|---|
| auth | `POST /auth/login` · `GET /auth/yo` · `POST /auth/password` · `GET/POST/PUT/DELETE /usuarios[/{id}]` · `POST /usuarios/{id}/restablecer-password` · `POST /usuarios/{id}/desbloquear` · `GET /usuarios/accesos` |
| académico | `/academico/carreras[/{id}][/pensum]` · `/academico/materias[/{id}][/prerrequisitos]` · `/academico/periodos[/actual\|/inscripcion\|/{id}/actual]` · `/academico/docentes[/{id}/cuenta]` · `/academico/estudiantes[/{id}/record\|/inscripciones\|/oferta\|/cuenta]` · `/academico/secciones[/{id}/estudiantes\|/publicar]` · `POST /academico/inscripciones` · `POST /academico/inscripciones/{id}/retirar` · `PUT /academico/calificaciones/{inscripcionId}` · `/academico/mi/{perfil\|resumen\|inscripciones\|record\|oferta\|secciones}` · `GET /academico/resumen` |
| campus | `/campus/recintos[/{id}]` · `GET /campus/recintos/cercanos?lat&lng` · `/campus/edificios` · `/campus/aulas` · `GET /campus/geocodificar?q=` · `GET /campus/geocodificar/inversa?lat&lng` · `GET /campus/resumen` |
| comunicaciones | `/comunicaciones/anuncios` · `/comunicaciones/eventos[/proximos]` · `/comunicaciones/tramites` · `/comunicaciones/faq` · `GET /comunicaciones/conocimiento?q=` |
| asistente | `GET /asistente/estado` · `POST /asistente/preguntar { mensaje, conversacionId? }` · `/asistente/conversaciones[/{id}]` · `POST /asistente/mensajes/{id}/valorar` · `GET /asistente/estadisticas` |

## Configuración por variables de entorno

| Variable | Por defecto | Uso |
|---|---|---|
| `DB_HOST`, `DB_PUERTO` | `localhost`, `3306` | MySQL |
| `DB_USUARIO`, `DB_PASSWORD` | `root`, vacío | Credenciales de MySQL |
| `SIGE_JWT_SECRETO` | valor de desarrollo | Secreto compartido de los JWT (**cámbialo en producción**, mínimo 32 caracteres) |
| `SIGE_SERVICIOS_HOST` | `localhost` | Host donde corren los microservicios (lista fija de servicios) |
| `ANTHROPIC_API_KEY` | vacío | Activa el asistente con Claude |
| `ANTHROPIC_BASE_URL` | vacío | Proxy o gateway corporativo hacia la API de Claude |
| `SIGE_IA_MODELO` | `claude-opus-5-5` | Modelo del asistente |

La configuración común está en `backend/comun/src/main/resources/sige-comun.properties`.

## Pruebas

```powershell
cd backend; .\mvnw.cmd test          # separador de scripts SQL, hash de los usuarios demo, utilidades del asistente
cd frontend; npm run lint; npm run build
```

## Estructura

```
SistemaEstudiantil/
├─ iniciar.cmd / iniciar.ps1, detener.cmd / detener.ps1
├─ backend/                      Maven multimódulo
│  ├─ comun/                     JWT y roles, interceptor, Procedimientos (CALL), scripts SQL, errores, cliente entre servicios
│  ├─ api-gateway/               Spring Cloud Gateway
│  ├─ servicio-auth/             db/*.sql + controladores y servicios
│  ├─ servicio-academico/
│  ├─ servicio-campus/
│  ├─ servicio-comunicaciones/
│  └─ servicio-asistente/        ia/ (Claude, herramientas, modo básico)
└─ frontend/                     React + Vite
   └─ src/ api/servicio.js · components/ (Mapa, HorarioSemanal, ListaClase, RecordAcademico, Markdown…) · pages/
```

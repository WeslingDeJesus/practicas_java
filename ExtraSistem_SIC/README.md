# ExtraSistem SIC — Gestión de horas extra

Sistema completo para registrar, aprobar, pagar y reportar horas extra, con **usuarios multinivel**,
**flujo de aprobación en dos niveles**, **cálculo automático de recargos** (diurnas, nocturnas, descanso y feriados),
**cierre de nómina** y **reportes** exportables a CSV/Excel e imprimibles en PDF.

Backend: **Spring Boot 4 + JPA + SQLite** (contraseñas con BCrypt). Frontend: **React + Vite + Axios** (sin librerías de UI).

```
extrasistem-backend/   API REST en http://localhost:8081/api
  seguridad/   Sesiones por token, @Requiere(nivel mínimo), interceptor de autenticación
  model/       Empleado, Departamento, HoraExtra, Aprobacion, PeriodoNomina, Feriado, Configuracion, Usuario, Sesion, Auditoria
  service/     CalculadoraHoras, HoraExtraService (flujo), AlcanceService (qué ve cada nivel), ReporteService, PeriodoService…
  controller/  Auth, HorasExtra, Catalogo (empleados, departamentos, feriados, configuración, auditoría), Administracion (reportes, nómina, usuarios)
  config/      CORS, interceptor, dialecto SQLite corregido, datos de ejemplo (DataSeeder)

clinica-frontend/      App web (Vite)   ← puedes renombrarla a extrasistem-frontend
  src/api/servicio.js  Cliente Axios con el token de sesión
  src/pages/           Panel, Horas extra, Aprobaciones, Reportes, Empleados, Departamentos, Nómina, Usuarios, Configuración, Auditoría, Login
  src/components/      Formulario con cálculo en vivo, detalle con historial, gráficos, medidores
```

## Requisitos
- **JDK 17 o superior** (`JAVA_HOME` debe apuntar a él; con Java 8 Maven no compila)
- Node.js 20+

## Ejecutar

**1. Backend** (la primera vez crea `horas_extra.db` con una empresa de ejemplo y ~5 meses de horas extra):
```bash
cd extrasistem-backend
./mvnw spring-boot:run        # en Windows: mvnw.cmd spring-boot:run
```
Para volver a los datos de ejemplo, detén el backend y borra `extrasistem-backend/horas_extra.db`.
Para arrancar **sin datos de ejemplo**, pon `app.datos-demo=false` en `application.properties`: solo se crea el usuario
`admin` / `admin1234`, que deberá cambiar su contraseña al entrar.

**2. Frontend** (otra terminal):
```bash
cd clinica-frontend
npm install
npm run dev
```
Abre la URL que muestra Vite (http://localhost:5173). Vite redirige `/api` al backend.

**Pruebas del backend:** `./mvnw test` (cálculo de recargos y arranque completo con datos de ejemplo).

## Usuarios de demostración (contraseña `demo1234`)

| Usuario | Nivel | Qué puede hacer |
|---|---|---|
| `admin` | 4 · Administrador | Todo, incluidas las reglas de cálculo, reabrir nóminas y crear otros administradores |
| `cvargas`, `epolanco` | 3 · RRHH | Validación final, empleados, departamentos, feriados, nómina, usuarios de nivel 1–2, auditoría |
| `mperez` (Operaciones), `rcastillo` (Almacén), `lgarcia` (Tecnología), `pgomez` (Finanzas), `sherrera` (Ventas) | 2 · Supervisor | Aprueba las horas de su departamento, registra horas para su equipo, ve su equipo y sus reportes |
| `jrodriguez`, `amartinez`, `lmendez`, `dcruz` | 1 · Empleado | Registra, corrige y anula sus propias horas; ve su panel, límites y reportes propios |

## Niveles de acceso

Cada nivel incluye los permisos de los anteriores. El backend lo aplica en dos capas:
1. **Endpoint**: `@Requiere(Rol.X)` exige un nivel mínimo (403 si no se cumple).
2. **Datos**: `AlcanceService` limita qué empleados ve cada usuario — un empleado solo a sí mismo, un supervisor a los
   departamentos que tiene a cargo, RRHH y administrador a todos. Los salarios solo los ven RRHH y administradores.

Reglas de cuentas: RRHH solo crea y edita cuentas de nivel inferior al suyo; nadie se quita el rol ni se desactiva a sí
mismo; siempre queda un administrador activo. Las cuentas nuevas o restablecidas reciben una **contraseña temporal**
(se muestra una sola vez) que debe cambiarse al entrar. Tras **5 intentos fallidos** la cuenta se bloquea 15 minutos.
Las sesiones expiran tras 10 h sin actividad (configurable en `app.seguridad.*`).

## Flujo de una solicitud

```
PENDIENTE ──supervisor──▶ APROBADA SUPERVISOR ──RRHH──▶ APROBADA ──cierre de nómina──▶ PAGADA
    └──────────────── rechazar (con motivo) / anular ────────────────┘
```
- Nadie puede aprobar ni rechazar **sus propias** horas.
- RRHH puede aprobar una solicitud pendiente en un solo paso (queda registrado como "aprobación directa").
- Con "Aprobación en dos niveles" desactivada en Configuración, basta con el supervisor.
- Una solicitud pendiente o rechazada se puede **corregir y reenviar**; cada paso queda en su historial.
- Aprobación y rechazo **en lote** desde la bandeja de Aprobaciones.

## Cálculo

- **Tarifa por hora** = salario mensual ÷ 23.83 ÷ 8 (ambos valores configurables).
- **Día laborable**: horas diurnas × (1 + 35 %) + horas nocturnas × (1 + 50 %). Horario nocturno 21:00–07:00.
- **Día de descanso** (domingo) y **feriado**: todas las horas al 100 % de recargo.
- Si las horas cruzan la medianoche (p. ej. 20:00 a 01:00) se reparten minuto a minuto entre diurnas y nocturnas.
- Los montos se **congelan** al registrar: cambiar después el salario o las reglas no altera lo ya registrado.

Valores por defecto inspirados en el Código de Trabajo de la R.D.; **revísalos con tu departamento legal** y ajústalos
en *Configuración → Reglas de cálculo*. Los feriados de ejemplo usan las fechas fijas: verifica los traslados del
calendario oficial de cada año en *Configuración → Feriados*.

**Validaciones**: sin fechas futuras; retroactividad máxima de 30 días (RRHH sin límite); sin solapes con otras horas
del mismo empleado; mínimo 15 minutos y máximo 16 horas por registro; no se registra en períodos de nómina cerrados.
**Límites** (4 h/día, 24 h/semana, 80 h/mes): por defecto se aceptan con un aviso visible para quien aprueba;
con "Bloquear registros que superen un límite" se rechazan.

## Extensiones

| Módulo | Qué aporta |
|---|---|
| **Panel** | Horas y costo del mes, solicitudes por aprobar, mis límites (hoy/semana/mes), tendencia de 6 meses, costo por departamento frente a su presupuesto, ranking de empleados, actividad reciente |
| **Departamentos** | Supervisor que aprueba, centro de costo y presupuesto mensual de horas extra |
| **Nómina** | Períodos con vista previa de lo que se pagará; el cierre marca las horas como pagadas y bloquea esas fechas; impresión de la nómina; el administrador puede reabrir con motivo |
| **Feriados** | Calendario editable que determina el recargo |
| **Configuración** | Datos de la empresa, recargos, horario nocturno, día de descanso, límites, retroactividad, flujo de 1 o 2 niveles |
| **Auditoría** | Cada alta, cambio (campo: antes → después), aprobación, cierre y acceso, con el usuario que lo hizo |

## Reportes

Filtros por rango (con atajos: este mes, mes anterior, 3 meses, año), período de nómina, departamento, empleado, estado
y tipo de día. Agrupación por **empleado, departamento (con presupuesto), mes, tipo de día o estado**, con detalle
opcional de cada registro. Cada usuario solo ve los datos de su alcance.

- **CSV resumen / CSV detalle**: UTF-8 con BOM, se abre directamente en Excel.
- **Imprimir / PDF**: hoja con encabezado de la empresa, totales, tablas y líneas de firma ("Guardar como PDF").

## API (todas requieren `Authorization: Bearer <token>` salvo el login)

| Método | Ruta | Nivel | Descripción |
|---|---|---|---|
| POST | `/api/auth/login` | — | `{ usuario, password }` → `{ token, usuario }` |
| GET · POST | `/api/auth/yo` · `/api/auth/password` · `/api/auth/logout` | 1 | Perfil, cambio de contraseña, cierre de sesión |
| GET | `/api/horas-extra?desde&hasta&empleadoId&departamentoId&estado&q&alcance=mias` | 1 | Listado según alcance |
| GET | `/api/horas-extra/{id}` | 1 | Detalle + historial + acciones permitidas |
| POST | `/api/horas-extra/calcular` | 1 | Vista previa del cálculo sin guardar |
| POST · PUT | `/api/horas-extra[/{id}]` | 1 | Registrar / corregir y reenviar |
| POST | `/api/horas-extra/{id}/aprobar` · `/rechazar` · `/anular` | 2 · 2 · 1 | `{ comentario }` |
| GET · POST | `/api/horas-extra/por-aprobar` · `/aprobar-lote` · `/rechazar-lote` | 2 | Bandeja y acciones en lote `{ ids, comentario }` |
| GET | `/api/reportes/resumen` | 1 | Indicadores del panel |
| GET | `/api/reportes/horas?…&agrupar=EMPLEADO&detalle=true` | 1 | Reporte agrupado |
| GET | `/api/reportes/horas.csv?…&contenido=resumen\|detalle` | 1 | Exportación CSV |
| GET · POST · PUT · DELETE | `/api/empleados[/{id}]` | 2 lectura · 3 escritura | |
| GET · POST · PUT · DELETE | `/api/departamentos[/{id}]` | 1 lectura · 3 escritura | |
| GET · POST · DELETE | `/api/feriados[/{id}]?anio=` | 1 lectura · 3 escritura | |
| GET · PUT | `/api/configuracion` | 1 lectura · 4 escritura | |
| GET · POST · PUT · DELETE | `/api/periodos[/{id}]`, `/{id}/resumen`, `/{id}/cerrar` | 3 | Nómina |
| POST | `/api/periodos/{id}/reabrir` | 4 | `{ comentario }` obligatorio |
| GET · POST · PUT | `/api/usuarios[/{id}]`, `/{id}/restablecer-password`, `/{id}/desbloquear` | 3 | |
| GET | `/api/auditoria?modulo=` | 3 | Últimos 300 movimientos |

Errores: `400` validación (`{ mensaje, errores: { campo } }`), `401` sin sesión, `403` sin permiso, `404` no existe,
`409` regla de negocio (solape, límite, período cerrado…).

## Nota técnica: SQLite e IDs
El dialecto SQLite de Hibernate 7.4 genera la columna `id` sin tipo y SQLite la dejaba en `NULL`.
`SQLiteDialectCorregido` + `@Column(columnDefinition = "integer")` en los IDs lo resuelven (la columna pasa a ser
alias de `rowid`, autoincremental).

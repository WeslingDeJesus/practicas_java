# Sistema de gestión clínica — Spring Boot + React

Gestión de servicios de una clínica: **pacientes**, **expediente / historial clínico**, **médicos**,
**agenda de citas**, **consultas**, **recetas imprimibles**, **panel de indicadores** y **auditoría**.

Backend: **Spring Boot 4 + JPA + SQLite**. Frontend: **React + Vite + Axios** (sin librerías de UI).

```
clinica-backend/    API REST en http://localhost:8081/api
  model/        Paciente, Medico, Cita, Consulta, Receta (+ MedicamentoRecetado), Auditoria
  dto/          Peticiones (CitaRequest, ConsultaRequest, RecetaRequest…) y respuestas (HistorialPaciente, ResumenReporte)
  service/      Reglas de negocio (horarios, estados de cita, integridad del historial, auditoría)
  repository/   Spring Data JPA
  controller/   Endpoints REST
  exception/    Manejo global de errores (400 / 404 / 409)
  config/       CORS, datos de la clínica, datos de ejemplo (DataSeeder)

clinica-frontend/   App web (Vite)
  src/api/clinicaService.js   Cliente Axios de todos los recursos
  src/pages/                  Panel, Agenda, Pacientes, Expediente, Consultas, Recetas, Médicos, Auditoría, Receta impresa
  src/components/             Formularios, modales, agenda, gráficos, selectores
  src/utils/                  Formato de fechas/textos y hooks (useDatos, useFormulario…)
```

## Requisitos
- **JDK 17 o superior** (probado con JDK 25)
- Node.js 20+

> ⚠️ **`JAVA_HOME` debe apuntar a un JDK 17+.** En este equipo `JAVA_HOME` apunta a
> `Documents\java\java-1.8.0` (Java 8), y con eso Maven no compila (records, `switch` y text blocks
> requieren Java 16+). Opciones:
> - Cambiar la variable de entorno `JAVA_HOME` a `C:\Program Files\Eclipse Adoptium\jdk-25.0.5.8-hotspot`, o
> - Solo para esa terminal (PowerShell): `$env:JAVA_HOME = "C:\Program Files\Eclipse Adoptium\jdk-25.0.5.8-hotspot"`

## Ejecutar

**1. Backend** (crea `clinica.db` la primera vez, con médicos, pacientes y ~6 meses de actividad de ejemplo):
```bash
cd clinica-backend
./mvnw spring-boot:run        # en Windows: mvnw.cmd spring-boot:run
```
Para volver a los datos de ejemplo, detén el backend y borra `clinica-backend/clinica.db`.

**2. Frontend** (otra terminal):
```bash
cd clinica-frontend
npm install
npm run dev
```
Abre la URL que muestra Vite (http://localhost:5173, o el siguiente puerto libre si ese está ocupado).
Vite redirige `/api` al backend (ver `vite.config.js`).

## Funcionalidades

| Pantalla | Qué permite |
|---|---|
| **Panel** | Citas de hoy con acciones rápidas, indicadores del mes, consultas por mes, especialidades y diagnósticos más frecuentes, exportar pacientes a CSV |
| **Agenda** | Citas por día / 7 días / 30 días, filtros por médico y estado; confirmar, **atender**, reprogramar, cancelar, marcar inasistencia, reactivar |
| **Pacientes** | Registro con cédula, datos de contacto, seguro (ARS), tipo de sangre, **alergias** y antecedentes; búsqueda |
| **Expediente** | Ficha del paciente + historial clínico (consultas con signos vitales e IMC), recetas y citas |
| **Consultas** | Historial de toda la clínica; registrar consulta con o sin cita, corregirla, emitir receta |
| **Recetas** | Emitir con varios medicamentos (dosis, frecuencia, duración, cantidad), **imprimir** en formato carta, anular |
| **Médicos** | Especialidad, exequátur, consultorio, horario, activo/inactivo |
| **Auditoría** | Cada alta, cambio (campo: antes → después) y baja, filtrable por módulo |

**Flujo típico:** Agenda → *Atender* → registrar la consulta (la cita pasa a "Atendida") →
*Guardar y emitir receta* → *Imprimir receta* (abre una pestaña lista para imprimir o guardar como PDF).

### Reglas de negocio (backend)
- Cédula de paciente y exequátur de médico únicos.
- Una cita no puede agendarse en el pasado, con un médico inactivo, ni **solaparse** con otra cita del mismo médico o del mismo paciente.
- Una cita solo pasa a *Completada* al registrar su consulta; las citas atendidas no se modifican ni eliminan.
- Las consultas (historial clínico) **no se eliminan**: se corrigen, y cada corrección queda en la auditoría.
- No se puede eliminar un paciente con historial, ni un médico con actividad (se marca como inactivo).
- Las recetas no se editan: se anulan y se emite una nueva.

### Datos de la clínica en la receta impresa
Se configuran en `clinica-backend/src/main/resources/application.properties` (`clinica.nombre`, `clinica.direccion`,
`clinica.telefono`, `clinica.email`, `clinica.rnc`). Los `.properties` se leen como ISO-8859-1: escribe los acentos
como `\u00e9` (é), `\u00ed` (í), `\u00f1` (ñ), etc.

## API

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/pacientes?q=texto` | Lista / busca (nombre, cédula, teléfono, seguro) |
| GET | `/api/pacientes/{id}/historial` | Expediente: paciente + consultas + recetas + citas |
| POST · PUT · DELETE | `/api/pacientes[/{id}]` | Crear, actualizar, eliminar (solo sin historial) |
| GET | `/api/medicos?q=texto&activos=true` | Lista / busca médicos |
| POST · PUT · DELETE | `/api/medicos[/{id}]` | Crear, actualizar, eliminar (solo sin actividad) |
| GET | `/api/citas?desde=2026-11-05&hasta=2026-11-11&medicoId=&estado=` | Agenda (por defecto, hoy) |
| POST · PUT | `/api/citas[/{id}]` | Agendar / reprogramar (valida solapamientos) |
| PATCH | `/api/citas/{id}/estado` | `{ "estado": "CONFIRMADA" \| "CANCELADA" \| "NO_ASISTIO" \| "PROGRAMADA" }` |
| DELETE | `/api/citas/{id}` | Eliminar (no si ya fue atendida) |
| GET | `/api/consultas?q=texto` | Últimas 200 consultas / búsqueda |
| POST · PUT | `/api/consultas[/{id}]` | Registrar (con `citaId` opcional) / corregir |
| GET | `/api/recetas?q=texto` | Últimas 200 recetas / búsqueda por paciente o medicamento |
| POST · DELETE | `/api/recetas[/{id}]` | Emitir / anular |
| GET | `/api/reportes/resumen` | Indicadores del panel |
| GET | `/api/reportes/pacientes.csv` | Exporta los pacientes a CSV |
| GET | `/api/auditoria?modulo=PACIENTE\|MEDICO\|CITA\|CONSULTA\|RECETA` | Últimos 200 movimientos |
| GET | `/api/clinica` | Datos de la clínica (encabezado de la receta) |

Ejemplo — agendar una cita:
```json
POST /api/citas
{ "pacienteId": 1, "medicoId": 2, "fechaHora": "2026-11-06T11:00", "duracionMinutos": 30, "motivo": "Control" }
```
Ejemplo — emitir una receta:
```json
POST /api/recetas
{
  "pacienteId": 1, "medicoId": 1, "consultaId": 12, "indicaciones": "Reposo",
  "medicamentos": [{ "medicamento": "Amoxicilina", "dosis": "500 mg", "frecuencia": "Cada 8 horas", "duracion": "7 días", "cantidad": "21 cápsulas" }]
}
```
Errores: `400` con `{ mensaje, errores: { campo: "mensaje" } }` si la validación falla, `404` si no existe,
`409` con `{ mensaje }` si se viola una regla de negocio (horario ocupado, cédula duplicada…).

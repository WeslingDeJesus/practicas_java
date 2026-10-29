# Gestión de Clientes — Spring Boot + React

CRUD de clientes: **Spring Boot 4 + JPA + SQLite** (backend) y **React + Vite + Axios** (frontend).

```
gestion-clientes-backend/   API REST en http://localhost:8081/api/clientes
  controller/   ClienteController   → endpoints REST
  service/      ClienteService      → reglas de negocio (email único, etc.)
  repository/   ClienteRepository   → acceso a datos (Spring Data JPA)
  model/        Cliente             → entidad + validaciones
  exception/    manejo global de errores (400 / 404 / 409)
  config/       CORS + datos de ejemplo

gestion-clientes-frontend/  App web en http://localhost:5173
  src/api/clienteService.js   cliente Axios
  src/components/             Tabla, Formulario, Modal
```

## Requisitos
- **JDK 17 o superior** (el proyecto usa `java.version=17`)
- Node.js 20+

## Ejecutar

**1. Backend** (crea `clientes.db` la primera vez, con 3 clientes de ejemplo):
```bash
cd gestion-clientes-backend/gestion-clientes-backend
./mvnw spring-boot:run        # en Windows: mvnw.cmd spring-boot:run
```

**2. Frontend** (otra terminal):
```bash
cd gestion-clientes-frontend
npm install
npm run dev
```
Abre http://localhost:5173. Vite redirige `/api` al backend (ver `vite.config.js`).

> ⚠️ En Windows, el `&` del nombre de la carpeta `SpringBoot&React` rompe `npm run` y `mvnw.cmd`.
> Renombra la carpeta (por ejemplo a `SpringBoot-React`) o ejecuta Vite directamente:
> `node node_modules/vite/bin/vite.js`

## API

| Método | Ruta                    | Descripción                            |
|--------|-------------------------|----------------------------------------|
| GET    | `/api/clientes?q=texto` | Lista (búsqueda opcional por nombre, email o empresa) |
| GET    | `/api/clientes/{id}`    | Obtiene un cliente                     |
| POST   | `/api/clientes`         | Crea un cliente                        |
| PUT    | `/api/clientes/{id}`    | Actualiza un cliente                   |
| DELETE | `/api/clientes/{id}`    | Elimina un cliente                     |
| GET    | `/api/auditoria?accion=CREAR\|ACTUALIZAR\|ELIMINAR` | Últimos 200 movimientos (filtro opcional) |
| GET    | `/api/reportes/resumen` | Estadísticas: totales, registros por mes, empresas, actividad |
| GET    | `/api/reportes/clientes.csv` | Descarga todos los clientes en CSV |

Ejemplo de cuerpo:
```json
{ "nombre": "Ana", "apellido": "Martínez", "email": "ana@correo.com", "telefono": "809-555-0101", "empresa": "Tecnosur" }
```

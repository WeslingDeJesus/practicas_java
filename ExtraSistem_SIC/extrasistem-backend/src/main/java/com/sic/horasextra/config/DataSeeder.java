package com.sic.horasextra.config;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.YearMonth;
import java.time.format.TextStyle;
import java.time.temporal.ChronoUnit;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Random;
import java.util.Set;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.sic.horasextra.model.AccionAprobacion;
import com.sic.horasextra.model.AccionAuditoria;
import com.sic.horasextra.model.Aprobacion;
import com.sic.horasextra.model.Auditoria;
import com.sic.horasextra.model.Configuracion;
import com.sic.horasextra.model.Departamento;
import com.sic.horasextra.model.Empleado;
import com.sic.horasextra.model.EstadoHoraExtra;
import com.sic.horasextra.model.EstadoPeriodo;
import com.sic.horasextra.model.Feriado;
import com.sic.horasextra.model.HoraExtra;
import com.sic.horasextra.model.Modulo;
import com.sic.horasextra.model.PeriodoNomina;
import com.sic.horasextra.model.Rol;
import com.sic.horasextra.model.Usuario;
import com.sic.horasextra.repository.AprobacionRepository;
import com.sic.horasextra.repository.AuditoriaRepository;
import com.sic.horasextra.repository.DepartamentoRepository;
import com.sic.horasextra.repository.EmpleadoRepository;
import com.sic.horasextra.repository.FeriadoRepository;
import com.sic.horasextra.repository.HoraExtraRepository;
import com.sic.horasextra.repository.PeriodoNominaRepository;
import com.sic.horasextra.repository.UsuarioRepository;
import com.sic.horasextra.service.CalculadoraHoras;
import com.sic.horasextra.service.ConfiguracionService;

import lombok.RequiredArgsConstructor;

/**
 * Primer arranque (sin usuarios): crea la configuración y el usuario administrador. Con
 * app.datos-demo=true añade además una empresa de ejemplo con departamentos, empleados,
 * usuarios de cada nivel y unos 5 meses de horas extra con su flujo de aprobación.
 * Contraseña de todos los usuarios de ejemplo: demo1234
 */
@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private static final String PASSWORD_DEMO = "demo1234";
    private static final Locale ES = Locale.forLanguageTag("es-DO");

    private final ConfiguracionService configuracionService;
    private final DepartamentoRepository departamentoRepository;
    private final EmpleadoRepository empleadoRepository;
    private final UsuarioRepository usuarioRepository;
    private final FeriadoRepository feriadoRepository;
    private final HoraExtraRepository horaExtraRepository;
    private final AprobacionRepository aprobacionRepository;
    private final PeriodoNominaRepository periodoRepository;
    private final AuditoriaRepository auditoriaRepository;
    private final CalculadoraHoras calculadora;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.datos-demo:true}")
    private boolean datosDemo;

    /** Usuarios de ejemplo por nombre de usuario (para el historial de aprobaciones). */
    private final Map<String, Usuario> usuarios = new HashMap<>();

    @Override
    @Transactional
    public void run(String... args) {
        Configuracion c = configuracionService.obtener();
        if (usuarioRepository.count() > 0) {
            return;
        }
        Usuario admin = usuario("admin", "Administrador del sistema", Rol.ADMIN, null);
        // Sin datos de ejemplo, la contraseña inicial (admin1234) debe cambiarse al entrar
        admin.setDebeCambiarPassword(!datosDemo);
        usuarioRepository.save(admin);
        if (!datosDemo) {
            return;
        }
        LocalDate hoy = LocalDate.now();
        Random r = new Random(7);
        feriados();

        Map<String, Departamento> d = new HashMap<>();
        for (Departamento dep : departamentoRepository.saveAll(List.of(
                depto("OPE", "Operaciones", "CC-100", 120000),
                depto("ALM", "Almacén y Logística", "CC-500", 80000),
                depto("TEC", "Tecnología", "CC-200", 90000),
                depto("FIN", "Finanzas", "CC-300", 40000),
                depto("VEN", "Ventas", "CC-400", 60000),
                depto("RRH", "Recursos Humanos", "CC-600", 20000)))) {
            d.put(dep.getCodigo(), dep);
        }

        LocalDate ingreso = hoy.minusYears(2);
        List<Empleado> empleados = empleadoRepository.saveAll(List.of(
                empleado("E-1001", "001-0000001-1", "Miguel", "Pérez", "Gerente de Operaciones", d.get("OPE"), 95000, ingreso.minusYears(3)),
                empleado("E-1002", "001-0000002-2", "Juan", "Rodríguez", "Técnico de mantenimiento", d.get("OPE"), 38000, ingreso),
                empleado("E-1003", "001-0000003-3", "Rosa", "Almonte", "Operadora de producción", d.get("OPE"), 32000, ingreso),
                empleado("E-1004", "001-0000004-4", "Pedro", "Santana", "Operador de producción", d.get("OPE"), 30000, ingreso.plusMonths(8)),
                empleado("E-1005", "001-0000005-5", "Ramón", "Castillo", "Jefe de Almacén", d.get("ALM"), 65000, ingreso.minusYears(1)),
                empleado("E-1006", "001-0000006-6", "Luis", "Méndez", "Montacarguista", d.get("ALM"), 28000, ingreso),
                empleado("E-1007", "001-0000007-7", "Carlos", "Batista", "Despachador", d.get("ALM"), 27000, ingreso),
                empleado("E-1008", "001-0000008-8", "Laura", "García", "Gerente de Tecnología", d.get("TEC"), 120000, ingreso.minusYears(2)),
                empleado("E-1009", "001-0000009-9", "Ana", "Martínez", "Desarrolladora", d.get("TEC"), 75000, ingreso),
                empleado("E-1010", "001-0000010-0", "Kevin", "Reyes", "Soporte técnico", d.get("TEC"), 42000, ingreso),
                empleado("E-1011", "001-0000011-1", "Patricia", "Gómez", "Contadora senior", d.get("FIN"), 85000, ingreso.minusYears(1)),
                empleado("E-1012", "001-0000012-2", "José", "Núñez", "Auxiliar contable", d.get("FIN"), 35000, ingreso),
                empleado("E-1013", "001-0000013-3", "Sofía", "Herrera", "Gerente de Ventas", d.get("VEN"), 90000, ingreso.minusYears(1)),
                empleado("E-1014", "001-0000014-4", "Daniel", "Cruz", "Ejecutivo de ventas", d.get("VEN"), 40000, ingreso),
                empleado("E-1015", "001-0000015-5", "María", "Fernández", "Ejecutiva de ventas", d.get("VEN"), 40000, ingreso),
                empleado("E-1016", "001-0000016-6", "Carmen", "Vargas", "Gerente de Recursos Humanos", d.get("RRH"), 100000, ingreso.minusYears(4)),
                empleado("E-1017", "001-0000017-7", "Elena", "Polanco", "Analista de nómina", d.get("RRH"), 45000, ingreso),
                empleado("E-1018", "001-0000018-8", "Andrés", "Rosario", "Mensajero", d.get("ALM"), 25000, hoy.minusDays(20))));
        Map<String, Empleado> e = new HashMap<>();
        empleados.forEach(x -> e.put(x.getCodigo(), x));

        // Supervisores de cada departamento
        Map<String, String> supervisorDe = Map.of("OPE", "E-1001", "ALM", "E-1005", "TEC", "E-1008", "FIN", "E-1011",
                "VEN", "E-1013", "RRH", "E-1016");
        supervisorDe.forEach((depto, emp) -> d.get(depto).setSupervisor(e.get(emp)));
        departamentoRepository.saveAll(d.values());

        // Usuarios de cada nivel (contraseña demo1234)
        Map<Long, String> usuarioDeEmpleado = new HashMap<>();
        for (Usuario u : usuarioRepository.saveAll(List.of(
                usuario("cvargas", "Carmen Vargas", Rol.RRHH, e.get("E-1016")),
                usuario("epolanco", "Elena Polanco", Rol.RRHH, e.get("E-1017")),
                usuario("mperez", "Miguel Pérez", Rol.SUPERVISOR, e.get("E-1001")),
                usuario("rcastillo", "Ramón Castillo", Rol.SUPERVISOR, e.get("E-1005")),
                usuario("lgarcia", "Laura García", Rol.SUPERVISOR, e.get("E-1008")),
                usuario("pgomez", "Patricia Gómez", Rol.SUPERVISOR, e.get("E-1011")),
                usuario("sherrera", "Sofía Herrera", Rol.SUPERVISOR, e.get("E-1013")),
                usuario("jrodriguez", "Juan Rodríguez", Rol.EMPLEADO, e.get("E-1002")),
                usuario("amartinez", "Ana Martínez", Rol.EMPLEADO, e.get("E-1009")),
                usuario("lmendez", "Luis Méndez", Rol.EMPLEADO, e.get("E-1006")),
                usuario("dcruz", "Daniel Cruz", Rol.EMPLEADO, e.get("E-1014"))))) {
            usuarioDeEmpleado.put(u.getEmpleado().getId(), u.getUsuario());
        }

        // Períodos de nómina mensuales: los 3 más antiguos cerrados, el anterior y el actual abiertos
        YearMonth actual = YearMonth.from(hoy);
        Map<YearMonth, PeriodoNomina> periodos = new HashMap<>();
        for (int i = 4; i >= 0; i--) {
            YearMonth m = actual.minusMonths(i);
            periodos.put(m, periodoRepository.save(PeriodoNomina.builder()
                    .nombre("Nómina " + nombreMes(m)).fechaInicio(m.atDay(1)).fechaFin(m.atEndOfMonth())
                    .estado(EstadoPeriodo.ABIERTO).build()));
        }

        generarHoras(c, r, hoy, empleados, d, e, supervisorDe, usuarioDeEmpleado, periodos);

        // Cierra los períodos antiguos con sus totales
        List<Auditoria> auditorias = new ArrayList<>();
        for (int i = 4; i >= 2; i--) {
            PeriodoNomina p = periodos.get(actual.minusMonths(i));
            List<HoraExtra> pagadas = horaExtraRepository.findByPeriodoId(p.getId());
            p.setEstado(EstadoPeriodo.CERRADO);
            p.setFechaCierre(p.getFechaFin().plusDays(3).atTime(10, 0));
            p.setCerradoPor("cvargas");
            p.setCantidadRegistros(pagadas.size());
            p.setTotalHoras(CalculadoraHoras.redondear(pagadas.stream().mapToDouble(HoraExtra::getHorasTotales).sum()));
            p.setTotalMonto(pagadas.stream().map(HoraExtra::getMonto).reduce(BigDecimal.ZERO, BigDecimal::add));
            periodoRepository.save(p);
            auditorias.add(auditoria("cvargas", AccionAuditoria.CERRAR, Modulo.PERIODO, p.getId(), p.getNombre(),
                    pagadas.size() + " registros · " + p.getTotalHoras() + " h · " + p.getTotalMonto().toPlainString(),
                    p.getFechaCierre()));
        }
        LocalDateTime alta = hoy.minusMonths(5).atTime(9, 0);
        d.values().forEach(x -> auditorias.add(auditoria("admin", AccionAuditoria.CREAR, Modulo.DEPARTAMENTO, x.getId(),
                x.getNombre(), "Supervisor: " + x.getSupervisor().getNombreCompleto(), alta)));
        empleados.forEach(x -> auditorias.add(auditoria("cvargas", AccionAuditoria.CREAR, Modulo.EMPLEADO, x.getId(),
                x.getNombreCompleto(), x.getCargo() + " · " + x.getDepartamento().getNombre(), alta.plusMinutes(30))));
        auditoriaRepository.saveAll(auditorias);
    }

    private void generarHoras(Configuracion c, Random r, LocalDate hoy, List<Empleado> empleados,
            Map<String, Departamento> d, Map<String, Empleado> e, Map<String, String> supervisorDe,
            Map<Long, String> usuarioDeEmpleado, Map<YearMonth, PeriodoNomina> periodos) {
        YearMonth actual = YearMonth.from(hoy);
        LocalDate inicio = actual.minusMonths(4).atDay(1);
        Set<LocalDate> feriados = new HashSet<>();
        feriadoRepository.findAll().forEach(f -> feriados.add(f.getFecha()));
        Set<String> ocupados = new HashSet<>();

        for (Empleado emp : empleados) {
            String codDepto = emp.getDepartamento().getCodigo();
            boolean turnoNoche = codDepto.equals("OPE") || codDepto.equals("ALM");
            double probabilidad = switch (codDepto) {
                case "OPE", "ALM" -> 0.62;
                case "TEC" -> 0.5;
                case "VEN", "FIN" -> 0.35;
                default -> 0.18;
            };
            for (LocalDate lunes = inicio.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY)); !lunes.isAfter(hoy);
                    lunes = lunes.plusWeeks(1)) {
                if (r.nextDouble() > probabilidad) {
                    continue;
                }
                double x = r.nextDouble();
                LocalDate fecha;
                LocalTime horaInicio;
                int minutos;
                if (x < 0.62) {
                    fecha = lunes.plusDays(r.nextInt(5));
                    horaInicio = LocalTime.of(17 + r.nextInt(2), r.nextBoolean() ? 0 : 30);
                    minutos = 90 + 30 * r.nextInt(6);
                } else if (x < 0.78 && turnoNoche) {
                    fecha = lunes.plusDays(r.nextInt(5));
                    horaInicio = LocalTime.of(20, 0);
                    minutos = 180 + 30 * r.nextInt(3);
                } else if (x < 0.9) {
                    fecha = lunes.plusDays(5);
                    horaInicio = LocalTime.of(13 + r.nextInt(2), 0);
                    minutos = 120 + 60 * r.nextInt(3);
                } else {
                    fecha = lunes.plusDays(6);
                    horaInicio = LocalTime.of(8, 0);
                    minutos = 180 + 60 * r.nextInt(2);
                }
                // Si esa semana hay un feriado laborable, a veces se trabaja ese día
                for (int i = 0; i < 6; i++) {
                    if (feriados.contains(lunes.plusDays(i)) && r.nextDouble() < 0.5) {
                        fecha = lunes.plusDays(i);
                        horaInicio = LocalTime.of(8, 0);
                        minutos = 240;
                    }
                }
                crearRegistro(c, r, hoy, emp, fecha, horaInicio, minutos, motivo(codDepto, r), d, e, supervisorDe,
                        usuarioDeEmpleado, periodos, ocupados, inicio);
            }
        }
        // Un registro que supera el límite diario (queda marcado con aviso)
        LocalDate dia = hoy.minusDays(1);
        while (dia.getDayOfWeek() == DayOfWeek.SATURDAY || dia.getDayOfWeek() == DayOfWeek.SUNDAY) {
            dia = dia.minusDays(1);
        }
        crearRegistro(c, r, hoy, e.get("E-1002"), dia, LocalTime.of(17, 0), 330,
                "Reparación urgente de la línea de empaque 2", d, e, supervisorDe, usuarioDeEmpleado, periodos, ocupados,
                inicio);
    }

    private void crearRegistro(Configuracion c, Random r, LocalDate hoy, Empleado emp, LocalDate fecha,
            LocalTime horaInicio, int minutos, String motivo, Map<String, Departamento> d, Map<String, Empleado> e,
            Map<String, String> supervisorDe, Map<Long, String> usuarioDeEmpleado,
            Map<YearMonth, PeriodoNomina> periodos, Set<String> ocupados, LocalDate inicio) {
        if (fecha.isAfter(hoy) || fecha.isBefore(inicio) || fecha.isBefore(emp.getFechaIngreso())
                || !ocupados.add(emp.getId() + "|" + fecha)) {
            return;
        }
        LocalTime horaFin = horaInicio.plusMinutes(minutos);
        CalculadoraHoras.Resultado calc = calculadora.calcular(c, emp.getSalarioMensual(), fecha, horaInicio, horaFin);

        YearMonth actual = YearMonth.from(hoy);
        YearMonth mes = YearMonth.from(fecha);
        long dias = ChronoUnit.DAYS.between(fecha, hoy);
        String codDepto = emp.getDepartamento().getCodigo();
        Empleado supervisor = e.get(supervisorDe.get(codDepto));
        boolean esSupervisor = supervisor.getId().equals(emp.getId());
        String usuarioSupervisor = usuarioDeEmpleado.get(supervisor.getId());
        String registrante = usuarioDeEmpleado.getOrDefault(emp.getId(), usuarioSupervisor);

        double x = r.nextDouble();
        EstadoHoraExtra estado;
        if (mes.isBefore(actual.minusMonths(1))) {
            estado = x < 0.07 ? EstadoHoraExtra.RECHAZADA : x < 0.1 ? EstadoHoraExtra.ANULADA : EstadoHoraExtra.PAGADA;
        } else if (mes.equals(actual.minusMonths(1))) {
            estado = x < 0.08 ? EstadoHoraExtra.RECHAZADA : EstadoHoraExtra.APROBADA;
        } else if (dias <= 2) {
            estado = EstadoHoraExtra.PENDIENTE;
        } else if (dias <= 4) {
            estado = x < 0.5 ? EstadoHoraExtra.APROBADA_SUPERVISOR : EstadoHoraExtra.PENDIENTE;
        } else {
            estado = x < 0.15 ? EstadoHoraExtra.RECHAZADA : x < 0.45 ? EstadoHoraExtra.APROBADA_SUPERVISOR
                    : EstadoHoraExtra.APROBADA;
        }
        if (esSupervisor && estado == EstadoHoraExtra.APROBADA_SUPERVISOR) {
            estado = EstadoHoraExtra.PENDIENTE;
        }
        boolean excede = calc.horasTotales() > c.getMaxHorasDiarias();
        LocalDateTime registrada = minimo(fecha.atTime(horaInicio).plusMinutes(minutos + 20L));

        HoraExtra h = horaExtraRepository.save(HoraExtra.builder()
                .empleado(emp).fecha(fecha).horaInicio(horaInicio).horaFin(horaFin).motivo(motivo)
                .tipoDia(calc.tipoDia()).horasDiurnas(calc.horasDiurnas()).horasNocturnas(calc.horasNocturnas())
                .horasTotales(calc.horasTotales()).tarifaHora(calc.tarifaHora()).monto(calc.monto())
                .excedeLimite(excede)
                .avisoLimite(excede ? "Supera el límite diario de " + c.getMaxHorasDiarias().intValue() + " h (acumularía "
                        + calc.horasTotales() + " h)" : null)
                .estado(estado).registradoPor(registrante).fechaRegistro(registrada)
                .periodo(estado == EstadoHoraExtra.PAGADA ? periodos.get(mes) : null)
                .build());

        List<Aprobacion> pasos = new ArrayList<>();
        pasos.add(paso(h, AccionAprobacion.REGISTRAR, null, EstadoHoraExtra.PENDIENTE, registrante,
                registrante.equals(usuarioDeEmpleado.get(emp.getId())) ? null : "Registrada por el supervisor", registrada));
        if (estado == EstadoHoraExtra.ANULADA) {
            pasos.add(paso(h, AccionAprobacion.ANULAR, EstadoHoraExtra.PENDIENTE, estado, registrante,
                    "Registrada por error", registrada.plusHours(2)));
        } else if (estado != EstadoHoraExtra.PENDIENTE) {
            boolean rechazoSupervisor = estado == EstadoHoraExtra.RECHAZADA && r.nextBoolean() && !esSupervisor;
            if (esSupervisor) {
                if (estado == EstadoHoraExtra.RECHAZADA) {
                    pasos.add(paso(h, AccionAprobacion.RECHAZAR, EstadoHoraExtra.PENDIENTE, estado, "cvargas",
                            rechazo(r), registrada.plusDays(1)));
                } else {
                    pasos.add(paso(h, AccionAprobacion.VALIDAR, EstadoHoraExtra.PENDIENTE, EstadoHoraExtra.APROBADA,
                            "cvargas", "Aprobación directa de RRHH", registrada.plusDays(1)));
                }
            } else if (rechazoSupervisor) {
                pasos.add(paso(h, AccionAprobacion.RECHAZAR, EstadoHoraExtra.PENDIENTE, estado, usuarioSupervisor,
                        rechazo(r), registrada.plusDays(1)));
            } else {
                pasos.add(paso(h, AccionAprobacion.APROBAR, EstadoHoraExtra.PENDIENTE, EstadoHoraExtra.APROBADA_SUPERVISOR,
                        usuarioSupervisor, null, registrada.plusDays(1)));
                if (estado == EstadoHoraExtra.RECHAZADA) {
                    pasos.add(paso(h, AccionAprobacion.RECHAZAR, EstadoHoraExtra.APROBADA_SUPERVISOR, estado, "cvargas",
                            rechazo(r), registrada.plusDays(2)));
                } else if (estado != EstadoHoraExtra.APROBADA_SUPERVISOR) {
                    pasos.add(paso(h, AccionAprobacion.VALIDAR, EstadoHoraExtra.APROBADA_SUPERVISOR,
                            EstadoHoraExtra.APROBADA, "cvargas", null, registrada.plusDays(2)));
                }
            }
            if (estado == EstadoHoraExtra.PAGADA) {
                pasos.add(paso(h, AccionAprobacion.PAGAR, EstadoHoraExtra.APROBADA, estado, "cvargas",
                        "Incluida en " + periodos.get(mes).getNombre(), mes.atEndOfMonth().plusDays(3).atTime(10, 0)));
            }
        }
        aprobacionRepository.saveAll(pasos);
    }

    private Aprobacion paso(HoraExtra h, AccionAprobacion accion, EstadoHoraExtra anterior, EstadoHoraExtra nuevo,
            String usuario, String comentario, LocalDateTime fecha) {
        if (usuarios.isEmpty()) {
            usuarioRepository.findAll().forEach(x -> usuarios.put(x.getUsuario(), x));
        }
        Usuario u = usuarios.get(usuario);
        if (u == null) {
            throw new IllegalStateException("Usuario de ejemplo no encontrado: " + usuario + " en " + usuarios.keySet());
        }
        return Aprobacion.builder().horaExtra(h).accion(accion).estadoAnterior(anterior).estadoNuevo(nuevo)
                .usuario(u.getUsuario()).nombreUsuario(u.getNombre()).rol(u.getRol()).comentario(comentario)
                .fecha(minimo(fecha)).build();
    }

    private static LocalDateTime minimo(LocalDateTime fecha) {
        LocalDateTime ahora = LocalDateTime.now().minusMinutes(5);
        return fecha.isAfter(ahora) ? ahora : fecha;
    }

    private void feriados() {
        int anio = LocalDate.now().getYear();
        List<Feriado> lista = new ArrayList<>();
        for (int a = anio - 1; a <= anio + 1; a++) {
            lista.add(feriado(a, 1, 1, "Año Nuevo"));
            lista.add(feriado(a, 1, 6, "Día de los Santos Reyes"));
            lista.add(feriado(a, 1, 21, "Día de Nuestra Señora de la Altagracia"));
            lista.add(feriado(a, 1, 26, "Día de Duarte"));
            lista.add(feriado(a, 2, 27, "Día de la Independencia"));
            lista.add(feriado(a, 5, 1, "Día del Trabajo"));
            lista.add(feriado(a, 8, 16, "Día de la Restauración"));
            lista.add(feriado(a, 9, 24, "Día de Nuestra Señora de las Mercedes"));
            lista.add(feriado(a, 11, 6, "Día de la Constitución"));
            lista.add(feriado(a, 12, 25, "Navidad"));
        }
        feriadoRepository.saveAll(lista);
    }

    private static String motivo(String depto, Random r) {
        List<String> motivos = switch (depto) {
            case "OPE" -> List.of("Mantenimiento preventivo de la línea de producción", "Cubrir turno por ausencia",
                    "Producción adicional por pedido urgente", "Cambio de formato en la línea 1");
            case "ALM" -> List.of("Recepción de contenedor", "Inventario cíclico de fin de mes",
                    "Despacho de pedidos atrasados", "Reorganización de estanterías");
            case "TEC" -> List.of("Despliegue de nueva versión del sistema", "Ventana de mantenimiento de servidores",
                    "Atención de incidente en producción", "Migración de base de datos");
            case "FIN" -> List.of("Cierre contable mensual", "Conciliaciones bancarias", "Preparación de la declaración IT-1");
            case "VEN" -> List.of("Feria comercial", "Visita a cliente fuera de horario", "Cierre de cuota mensual");
            default -> List.of("Procesamiento de nómina", "Jornada de reclutamiento", "Capacitación del personal");
        };
        return motivos.get(r.nextInt(motivos.size()));
    }

    private static String rechazo(Random r) {
        List<String> motivos = List.of("No fue autorizada previamente por el supervisor",
                "Las horas no coinciden con el registro de asistencia", "La tarea corresponde a la jornada regular",
                "Duplicada con otro registro");
        return motivos.get(r.nextInt(motivos.size()));
    }

    private Usuario usuario(String usuario, String nombre, Rol rol, Empleado empleado) {
        return Usuario.builder().usuario(usuario).nombre(nombre).rol(rol).empleado(empleado)
                .email(empleado == null ? "admin@sic.com.do" : usuario + "@sic.com.do")
                .passwordHash(passwordEncoder.encode(rol == Rol.ADMIN && !datosDemo ? "admin1234" : PASSWORD_DEMO))
                .build();
    }

    private static Departamento depto(String codigo, String nombre, String centroCosto, int presupuesto) {
        return Departamento.builder().codigo(codigo).nombre(nombre).centroCosto(centroCosto)
                .presupuestoMensual(BigDecimal.valueOf(presupuesto)).build();
    }

    private static Empleado empleado(String codigo, String cedula, String nombre, String apellido, String cargo,
            Departamento d, int salario, LocalDate ingreso) {
        String usuario = (nombre.charAt(0) + apellido).toLowerCase()
                .replace('á', 'a').replace('é', 'e').replace('í', 'i').replace('ó', 'o').replace('ú', 'u').replace('ñ', 'n');
        return Empleado.builder().codigo(codigo).cedula(cedula).nombre(nombre).apellido(apellido).cargo(cargo)
                .departamento(d).salarioMensual(BigDecimal.valueOf(salario)).fechaIngreso(ingreso)
                .email(usuario + "@sic.com.do").telefono("809-555-" + codigo.substring(2)).build();
    }

    private static Feriado feriado(int anio, int mes, int dia, String descripcion) {
        return Feriado.builder().fecha(LocalDate.of(anio, mes, dia)).descripcion(descripcion).build();
    }

    private static String nombreMes(YearMonth m) {
        String nombre = m.getMonth().getDisplayName(TextStyle.FULL, ES);
        return nombre + " " + m.getYear();
    }

    private static Auditoria auditoria(String usuario, AccionAuditoria accion, Modulo modulo, Long id,
            String descripcion, String detalle, LocalDateTime fecha) {
        return Auditoria.builder().usuario(usuario).accion(accion).modulo(modulo).registroId(id)
                .descripcion(descripcion).detalle(detalle).fecha(fecha).build();
    }
}

package com.sic.horasextra.service;

import static com.sic.horasextra.service.CalculadoraHoras.redondear;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sic.horasextra.dto.DetalleHoraExtra;
import com.sic.horasextra.dto.HoraExtraRequest;
import com.sic.horasextra.dto.Permisos;
import com.sic.horasextra.dto.ResultadoLote;
import com.sic.horasextra.dto.VistaPrevia;
import com.sic.horasextra.exception.AccesoDenegadoException;
import com.sic.horasextra.exception.ConflictoException;
import com.sic.horasextra.exception.RecursoNoEncontradoException;
import com.sic.horasextra.model.AccionAprobacion;
import com.sic.horasextra.model.AccionAuditoria;
import com.sic.horasextra.model.Aprobacion;
import com.sic.horasextra.model.Configuracion;
import com.sic.horasextra.model.Empleado;
import com.sic.horasextra.model.EstadoHoraExtra;
import com.sic.horasextra.model.EstadoPeriodo;
import com.sic.horasextra.model.HoraExtra;
import com.sic.horasextra.model.Modulo;
import com.sic.horasextra.model.Rol;
import com.sic.horasextra.repository.AprobacionRepository;
import com.sic.horasextra.repository.EmpleadoRepository;
import com.sic.horasextra.repository.HoraExtraRepository;
import com.sic.horasextra.repository.PeriodoNominaRepository;
import com.sic.horasextra.seguridad.Contexto;
import com.sic.horasextra.seguridad.UsuarioActual;

import lombok.RequiredArgsConstructor;

/**
 * Registro de horas extra y flujo de aprobación:
 *
 * <pre>
 * PENDIENTE ──supervisor──▶ APROBADA_SUPERVISOR ──RRHH──▶ APROBADA ──cierre de nómina──▶ PAGADA
 *     │                            │                          │
 *     └──────────── rechazar / anular ────────────────────────┘
 * </pre>
 *
 * Si la configuración no pide validación de RRHH, la aprobación del supervisor deja la
 * solicitud directamente en APROBADA. RRHH puede aprobar una pendiente en un solo paso.
 * Nadie puede aprobar sus propias horas.
 */
@Service
@RequiredArgsConstructor
public class HoraExtraService {

    private static final Set<EstadoHoraExtra> EN_FLUJO = EnumSet.of(EstadoHoraExtra.PENDIENTE,
            EstadoHoraExtra.APROBADA_SUPERVISOR);
    private static final DateTimeFormatter FECHA = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final DateTimeFormatter HORA = DateTimeFormatter.ofPattern("h:mm a", Locale.US);

    private final HoraExtraRepository repository;
    private final AprobacionRepository aprobacionRepository;
    private final EmpleadoRepository empleadoRepository;
    private final PeriodoNominaRepository periodoRepository;
    private final ConfiguracionService configuracionService;
    private final CalculadoraHoras calculadora;
    private final AlcanceService alcance;
    private final AuditoriaService auditoria;

    /** Filtros del listado. alcance = "mias" limita a las horas del propio usuario. */
    public record Filtro(LocalDate desde, LocalDate hasta, Long empleadoId, Long departamentoId,
            EstadoHoraExtra estado, String q, String alcance) {
    }

    // ------------------------------------------------------------------ consultas

    @Transactional(readOnly = true)
    public List<HoraExtra> listar(Filtro f) {
        UsuarioActual u = Contexto.actual();
        LocalDate hasta = f.hasta() != null ? f.hasta() : LocalDate.now().plusDays(1);
        LocalDate desde = f.desde() != null ? f.desde() : hasta.minusDays(90);
        Set<Long> visibles = alcance.empleadosVisibles(u);
        boolean soloMias = "mias".equalsIgnoreCase(f.alcance());
        String q = f.q() == null || f.q().isBlank() ? null : f.q().trim().toLowerCase();

        return repository.buscar(desde, hasta, f.empleadoId(), f.departamentoId(), f.estado()).stream()
                .filter(h -> visibles == null || visibles.contains(h.getEmpleado().getId()))
                .filter(h -> !soloMias || h.getEmpleado().getId().equals(u.empleadoId()))
                .filter(h -> q == null || coincide(h, q))
                .toList();
    }

    /** Solicitudes en las que el usuario conectado puede actuar ahora (aprobar o validar). */
    @Transactional(readOnly = true)
    public List<HoraExtra> porAprobar() {
        UsuarioActual u = Contexto.actual();
        if (!u.es(Rol.SUPERVISOR)) {
            return List.of();
        }
        Configuracion c = configuracionService.obtener();
        return repository.findByEstadoInOrderByFechaAscHoraInicioAsc(EN_FLUJO).stream()
                .filter(h -> puedeAprobar(u, h, c))
                .toList();
    }

    @Transactional(readOnly = true)
    public DetalleHoraExtra detalle(Long id) {
        UsuarioActual u = Contexto.actual();
        HoraExtra h = obtenerVisible(id, u);
        Configuracion c = configuracionService.obtener();
        Permisos permisos = new Permisos(puedeEditar(u, h), puedeAprobar(u, h, c), puedeRechazar(u, h, c),
                puedeAnular(u, h));
        return new DetalleHoraExtra(h, aprobacionRepository.findByHoraExtraIdOrderByFechaAscIdAsc(id), permisos);
    }

    /** Calcula sin guardar: el formulario lo usa para mostrar horas, tipo de día, monto y avisos. */
    @Transactional(readOnly = true)
    public VistaPrevia vistaPrevia(HoraExtraRequest req, Long idExistente) {
        UsuarioActual u = Contexto.actual();
        Configuracion c = configuracionService.obtener();
        Empleado e = resolverEmpleado(req, u, idExistente);
        validarFechasYHoras(req, u, c, e);
        validarSolapamiento(e, req, idExistente);
        CalculadoraHoras.Resultado r = calculadora.calcular(c, e.getSalarioMensual(), req.fecha(),
                req.horaInicio(), req.horaFin());
        List<String> avisos = avisosLimite(c, e, req.fecha(), r.horasTotales(), idExistente);
        return new VistaPrevia(r.tipoDia(), r.descripcionDia(), r.horasDiurnas(), r.horasNocturnas(),
                r.horasTotales(), r.tarifaHora(), r.monto(), avisos, c.isBloquearExceso() && !avisos.isEmpty());
    }

    // ------------------------------------------------------------------ registro

    @Transactional
    public HoraExtra crear(HoraExtraRequest req) {
        UsuarioActual u = Contexto.actual();
        Configuracion c = configuracionService.obtener();
        Empleado e = resolverEmpleado(req, u, null);
        HoraExtra h = HoraExtra.builder().empleado(e).registradoPor(u.usuario()).estado(EstadoHoraExtra.PENDIENTE)
                .build();
        aplicar(h, req, c, null);
        HoraExtra guardada = repository.save(h);

        String comentario = e.getId().equals(u.empleadoId()) ? null : "Registrada por " + u.nombre();
        paso(guardada, AccionAprobacion.REGISTRAR, null, EstadoHoraExtra.PENDIENTE, u, comentario);
        auditoria.registrar(AccionAuditoria.CREAR, Modulo.HORA_EXTRA, guardada.getId(), descripcion(guardada),
                resumen(guardada));
        return guardada;
    }

    /** Corrige una solicitud pendiente o rechazada; vuelve a quedar pendiente. */
    @Transactional
    public HoraExtra actualizar(Long id, HoraExtraRequest req) {
        UsuarioActual u = Contexto.actual();
        HoraExtra h = obtenerVisible(id, u);
        if (!puedeEditar(u, h)) {
            throw new ConflictoException(h.getEstado() == EstadoHoraExtra.PENDIENTE
                    || h.getEstado() == EstadoHoraExtra.RECHAZADA
                            ? "No tienes permiso para corregir esta solicitud"
                            : "Solo se pueden corregir solicitudes pendientes o rechazadas");
        }
        if (req.empleadoId() != null && !req.empleadoId().equals(h.getEmpleado().getId())) {
            throw new ConflictoException("No se puede cambiar el empleado de una solicitud: anúlala y registra una nueva");
        }
        Configuracion c = configuracionService.obtener();
        Cambios cambios = new Cambios()
                .campo("Fecha", h.getFecha(), req.fecha())
                .campo("Inicio", h.getHoraInicio(), req.horaInicio())
                .campo("Fin", h.getHoraFin(), req.horaFin())
                .campo("Motivo", h.getMotivo(), req.motivo());
        EstadoHoraExtra anterior = h.getEstado();
        java.math.BigDecimal montoAnterior = h.getMonto();
        aplicar(h, req, c, id);
        cambios.campo("Monto", montoAnterior, h.getMonto());
        h.setEstado(EstadoHoraExtra.PENDIENTE);
        HoraExtra guardada = repository.save(h);

        paso(guardada, AccionAprobacion.CORREGIR, anterior, EstadoHoraExtra.PENDIENTE, u,
                cambios.vacio() ? "Reenviada sin cambios" : cambios.texto());
        auditoria.registrar(AccionAuditoria.ACTUALIZAR, Modulo.HORA_EXTRA, id, descripcion(guardada),
                cambios.vacio() ? "Reenviada para aprobación" : cambios.texto());
        return guardada;
    }

    // ------------------------------------------------------------------ flujo de aprobación

    @Transactional
    public HoraExtra aprobar(Long id, String comentario) {
        return aprobarInterno(Contexto.actual(), id, comentario);
    }

    @Transactional
    public HoraExtra rechazar(Long id, String comentario) {
        return rechazarInterno(Contexto.actual(), id, comentario);
    }

    @Transactional
    public HoraExtra anular(Long id, String comentario) {
        UsuarioActual u = Contexto.actual();
        HoraExtra h = obtenerVisible(id, u);
        if (!puedeAnular(u, h)) {
            throw h.getEstado() == EstadoHoraExtra.PAGADA || h.getEstado() == EstadoHoraExtra.ANULADA
                    ? new ConflictoException("Una solicitud " + etiqueta(h.getEstado()) + " no se puede anular")
                    : new AccesoDenegadoException("No tienes permiso para anular esta solicitud");
        }
        return cambiarEstado(h, EstadoHoraExtra.ANULADA, AccionAprobacion.ANULAR, u, Cambios.limpio(comentario),
                AccionAuditoria.ELIMINAR);
    }

    @Transactional
    public ResultadoLote aprobarLote(List<Long> ids, String comentario) {
        UsuarioActual u = Contexto.actual();
        return lote(ids, id -> aprobarInterno(u, id, comentario));
    }

    @Transactional
    public ResultadoLote rechazarLote(List<Long> ids, String comentario) {
        UsuarioActual u = Contexto.actual();
        return lote(ids, id -> rechazarInterno(u, id, comentario));
    }

    private ResultadoLote lote(List<Long> ids, java.util.function.LongConsumer accion) {
        int ok = 0;
        List<String> errores = new ArrayList<>();
        for (Long id : ids.stream().distinct().toList()) {
            try {
                accion.accept(id);
                ok++;
            } catch (ConflictoException | AccesoDenegadoException | RecursoNoEncontradoException ex) {
                errores.add("#" + id + ": " + ex.getMessage());
            }
        }
        return new ResultadoLote(ok, errores);
    }

    private HoraExtra aprobarInterno(UsuarioActual u, Long id, String comentario) {
        HoraExtra h = obtenerVisible(id, u);
        Configuracion c = configuracionService.obtener();
        validarNoPropia(u, h, "aprobar");
        if (!EN_FLUJO.contains(h.getEstado())) {
            throw new ConflictoException("La solicitud ya está " + etiqueta(h.getEstado()));
        }
        if (!puedeAprobar(u, h, c)) {
            throw new AccesoDenegadoException(h.getEstado() == EstadoHoraExtra.APROBADA_SUPERVISOR
                    ? "La validación final corresponde a Recursos Humanos"
                    : "Solo el supervisor del departamento o RRHH pueden aprobar esta solicitud");
        }
        String nota = Cambios.limpio(comentario);
        if (u.es(Rol.RRHH)) {
            if (h.getEstado() == EstadoHoraExtra.PENDIENTE && c.isRequiereValidacionRrhh()) {
                nota = nota == null ? "Aprobación directa de RRHH" : "Aprobación directa de RRHH. " + nota;
            }
            return cambiarEstado(h, EstadoHoraExtra.APROBADA, AccionAprobacion.VALIDAR, u, nota,
                    AccionAuditoria.APROBAR);
        }
        EstadoHoraExtra nuevo = c.isRequiereValidacionRrhh() ? EstadoHoraExtra.APROBADA_SUPERVISOR
                : EstadoHoraExtra.APROBADA;
        return cambiarEstado(h, nuevo, AccionAprobacion.APROBAR, u, nota, AccionAuditoria.APROBAR);
    }

    private HoraExtra rechazarInterno(UsuarioActual u, Long id, String comentario) {
        HoraExtra h = obtenerVisible(id, u);
        Configuracion c = configuracionService.obtener();
        String motivo = Cambios.limpio(comentario);
        if (motivo == null) {
            throw new ConflictoException("Indica el motivo del rechazo");
        }
        validarNoPropia(u, h, "rechazar");
        if (!puedeRechazar(u, h, c)) {
            throw h.getEstado() == EstadoHoraExtra.PENDIENTE || h.getEstado() == EstadoHoraExtra.APROBADA_SUPERVISOR
                    || h.getEstado() == EstadoHoraExtra.APROBADA
                            ? new AccesoDenegadoException("No tienes permiso para rechazar esta solicitud")
                            : new ConflictoException("Una solicitud " + etiqueta(h.getEstado()) + " no se puede rechazar");
        }
        return cambiarEstado(h, EstadoHoraExtra.RECHAZADA, AccionAprobacion.RECHAZAR, u, motivo,
                AccionAuditoria.RECHAZAR);
    }

    private HoraExtra cambiarEstado(HoraExtra h, EstadoHoraExtra nuevo, AccionAprobacion accion, UsuarioActual u,
            String comentario, AccionAuditoria accionAuditoria) {
        EstadoHoraExtra anterior = h.getEstado();
        h.setEstado(nuevo);
        HoraExtra guardada = repository.save(h);
        paso(guardada, accion, anterior, nuevo, u, comentario);
        auditoria.registrar(accionAuditoria, Modulo.HORA_EXTRA, h.getId(), descripcion(h),
                "Estado: " + etiqueta(anterior) + " → " + etiqueta(nuevo)
                        + (comentario == null ? "" : "\nComentario: " + comentario));
        return guardada;
    }

    // ------------------------------------------------------------------ permisos

    private boolean puedeEditar(UsuarioActual u, HoraExtra h) {
        if (h.getEstado() != EstadoHoraExtra.PENDIENTE && h.getEstado() != EstadoHoraExtra.RECHAZADA) {
            return false;
        }
        return esDuenio(u, h) || u.es(Rol.RRHH) || alcance.supervisa(u, h.getEmpleado());
    }

    private boolean puedeAprobar(UsuarioActual u, HoraExtra h, Configuracion c) {
        if (esPropia(u, h)) {
            return false;
        }
        return switch (h.getEstado()) {
            case PENDIENTE -> u.es(Rol.RRHH) || alcance.supervisa(u, h.getEmpleado());
            case APROBADA_SUPERVISOR -> u.es(Rol.RRHH);
            default -> false;
        };
    }

    private boolean puedeRechazar(UsuarioActual u, HoraExtra h, Configuracion c) {
        if (esPropia(u, h)) {
            return false;
        }
        return switch (h.getEstado()) {
            case PENDIENTE -> u.es(Rol.RRHH) || alcance.supervisa(u, h.getEmpleado());
            case APROBADA_SUPERVISOR, APROBADA -> u.es(Rol.RRHH);
            default -> false;
        };
    }

    private boolean puedeAnular(UsuarioActual u, HoraExtra h) {
        return switch (h.getEstado()) {
            case PENDIENTE, APROBADA_SUPERVISOR, RECHAZADA -> esDuenio(u, h) || u.es(Rol.RRHH);
            case APROBADA -> u.es(Rol.RRHH);
            default -> false;
        };
    }

    /** Las horas son del propio usuario. */
    private static boolean esPropia(UsuarioActual u, HoraExtra h) {
        return h.getEmpleado().getId().equals(u.empleadoId());
    }

    /** Las horas son suyas o las registró él. */
    private static boolean esDuenio(UsuarioActual u, HoraExtra h) {
        return esPropia(u, h) || h.getRegistradoPor().equalsIgnoreCase(u.usuario());
    }

    private static void validarNoPropia(UsuarioActual u, HoraExtra h, String accion) {
        if (esPropia(u, h)) {
            throw new AccesoDenegadoException("No puedes " + accion + " tus propias horas extra");
        }
    }

    // ------------------------------------------------------------------ validaciones y cálculo

    private void aplicar(HoraExtra h, HoraExtraRequest req, Configuracion c, Long idExistente) {
        UsuarioActual u = Contexto.actual();
        Empleado e = h.getEmpleado();
        validarFechasYHoras(req, u, c, e);
        validarSolapamiento(e, req, idExistente);
        CalculadoraHoras.Resultado r = calculadora.calcular(c, e.getSalarioMensual(), req.fecha(),
                req.horaInicio(), req.horaFin());
        List<String> avisos = avisosLimite(c, e, req.fecha(), r.horasTotales(), idExistente);
        if (c.isBloquearExceso() && !avisos.isEmpty()) {
            throw new ConflictoException(String.join(". ", avisos));
        }
        h.setFecha(req.fecha());
        h.setHoraInicio(req.horaInicio().withSecond(0).withNano(0));
        h.setHoraFin(req.horaFin().withSecond(0).withNano(0));
        h.setMotivo(req.motivo().trim());
        h.setTipoDia(r.tipoDia());
        h.setHorasDiurnas(r.horasDiurnas());
        h.setHorasNocturnas(r.horasNocturnas());
        h.setHorasTotales(r.horasTotales());
        h.setTarifaHora(r.tarifaHora());
        h.setMonto(r.monto());
        h.setExcedeLimite(!avisos.isEmpty());
        h.setAvisoLimite(avisos.isEmpty() ? null : String.join(". ", avisos));
    }

    private Empleado resolverEmpleado(HoraExtraRequest req, UsuarioActual u, Long idExistente) {
        Long empleadoId = req.empleadoId();
        if (idExistente != null) {
            empleadoId = repository.findById(idExistente)
                    .orElseThrow(() -> new RecursoNoEncontradoException("No existe la solicitud #" + idExistente))
                    .getEmpleado().getId();
        }
        if (empleadoId == null) {
            empleadoId = u.empleadoId();
        }
        if (empleadoId == null) {
            throw new ConflictoException("Tu usuario no está vinculado a un empleado: selecciona el empleado");
        }
        Long buscado = empleadoId;
        Empleado e = empleadoRepository.findById(buscado)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe el empleado con id " + buscado));
        if (!alcance.puedeRegistrarPara(u, e)) {
            throw new AccesoDenegadoException("Solo puedes registrar horas tuyas o de los departamentos que supervisas");
        }
        if (!e.isActivo()) {
            throw new ConflictoException(e.getNombreCompleto() + " está inactivo");
        }
        return e;
    }

    private void validarFechasYHoras(HoraExtraRequest req, UsuarioActual u, Configuracion c, Empleado e) {
        LocalDate hoy = LocalDate.now();
        if (req.fecha().isAfter(hoy)) {
            throw new ConflictoException("No se pueden registrar horas extra en fechas futuras");
        }
        if (!u.es(Rol.RRHH) && req.fecha().isBefore(hoy.minusDays(c.getDiasRetroactivos()))) {
            throw new ConflictoException("Solo se pueden registrar horas de los últimos " + c.getDiasRetroactivos()
                    + " días. Para fechas anteriores contacta a RRHH");
        }
        if (e.getFechaIngreso() != null && req.fecha().isBefore(e.getFechaIngreso())) {
            throw new ConflictoException("La fecha es anterior al ingreso del empleado (" + FECHA.format(e.getFechaIngreso()) + ")");
        }
        if (periodoRepository.existsByEstadoAndFechaInicioLessThanEqualAndFechaFinGreaterThanEqual(
                EstadoPeriodo.CERRADO, req.fecha(), req.fecha())) {
            throw new ConflictoException("El " + FECHA.format(req.fecha()) + " pertenece a un período de nómina cerrado");
        }
        LocalTime inicio = req.horaInicio();
        LocalTime fin = req.horaFin();
        if (inicio.equals(fin)) {
            throw new ConflictoException("La hora de fin debe ser distinta de la hora de inicio");
        }
        long minutos = ChronoUnit.MINUTES.between(req.fecha().atTime(inicio),
                fin.isAfter(inicio) ? req.fecha().atTime(fin) : req.fecha().plusDays(1).atTime(fin));
        if (minutos > CalculadoraHoras.MAX_HORAS_REGISTRO * 60) {
            throw new ConflictoException("Un registro no puede pasar de " + (int) CalculadoraHoras.MAX_HORAS_REGISTRO
                    + " horas continuas");
        }
        if (minutos < 15) {
            throw new ConflictoException("El mínimo por registro es de 15 minutos");
        }
    }

    private void validarSolapamiento(Empleado e, HoraExtraRequest req, Long idExistente) {
        HoraExtra nueva = HoraExtra.builder().fecha(req.fecha()).horaInicio(req.horaInicio()).horaFin(req.horaFin())
                .build();
        repository.findByEmpleadoIdAndFechaBetween(e.getId(), req.fecha().minusDays(1), req.fecha().plusDays(1))
                .stream()
                .filter(h -> h.getEstado().vigente() && !h.getId().equals(idExistente))
                .filter(h -> h.inicio().isBefore(nueva.fin()) && nueva.inicio().isBefore(h.fin()))
                .findFirst()
                .ifPresent(h -> {
                    throw new ConflictoException("Se solapa con horas ya registradas el " + FECHA.format(h.getFecha())
                            + " de " + HORA.format(h.getHoraInicio()) + " a " + HORA.format(h.getHoraFin())
                            + " (#" + h.getId() + ")");
                });
    }

    /** Avisos si con estas horas se superan los límites diario, semanal (lun-dom) o mensual. */
    private List<String> avisosLimite(Configuracion c, Empleado e, LocalDate fecha, double horas, Long idExistente) {
        LocalDate lunes = fecha.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        YearMonth mes = YearMonth.from(fecha);
        LocalDate desde = lunes.isBefore(mes.atDay(1)) ? lunes : mes.atDay(1);
        LocalDate hasta = lunes.plusDays(6).isAfter(mes.atEndOfMonth()) ? lunes.plusDays(6) : mes.atEndOfMonth();

        double dia = horas;
        double semana = horas;
        double enMes = horas;
        for (HoraExtra h : repository.findByEmpleadoIdAndFechaBetween(e.getId(), desde, hasta)) {
            if (!h.getEstado().vigente() || h.getId().equals(idExistente)) {
                continue;
            }
            if (h.getFecha().equals(fecha)) {
                dia += h.getHorasTotales();
            }
            if (!h.getFecha().isBefore(lunes) && !h.getFecha().isAfter(lunes.plusDays(6))) {
                semana += h.getHorasTotales();
            }
            if (YearMonth.from(h.getFecha()).equals(mes)) {
                enMes += h.getHorasTotales();
            }
        }
        List<String> avisos = new ArrayList<>();
        limite(avisos, "diario", dia, c.getMaxHorasDiarias());
        limite(avisos, "semanal", semana, c.getMaxHorasSemanales());
        limite(avisos, "mensual", enMes, c.getMaxHorasMensuales());
        return avisos;
    }

    private static void limite(List<String> avisos, String nombre, double horas, double maximo) {
        if (horas > maximo + 0.001) {
            avisos.add("Supera el límite " + nombre + " de " + numero(maximo) + " h (acumularía " + numero(redondear(horas)) + " h)");
        }
    }

    // ------------------------------------------------------------------ utilidades

    HoraExtra obtenerVisible(Long id, UsuarioActual u) {
        HoraExtra h = repository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe la solicitud #" + id));
        if (!alcance.puedeVer(u, h.getEmpleado())) {
            throw new AccesoDenegadoException("No tienes acceso a esta solicitud");
        }
        return h;
    }

    void paso(HoraExtra h, AccionAprobacion accion, EstadoHoraExtra anterior, EstadoHoraExtra nuevo,
            UsuarioActual u, String comentario) {
        aprobacionRepository.save(Aprobacion.builder().horaExtra(h).accion(accion).estadoAnterior(anterior)
                .estadoNuevo(nuevo).usuario(u.usuario()).nombreUsuario(u.nombre()).rol(u.rol())
                .comentario(comentario).build());
    }

    private static boolean coincide(HoraExtra h, String q) {
        Empleado e = h.getEmpleado();
        return (e.getNombreCompleto() + " " + e.getCodigo() + " " + h.getMotivo() + " #" + h.getId())
                .toLowerCase().contains(q);
    }

    static String descripcion(HoraExtra h) {
        return "Horas de " + h.getEmpleado().getNombreCompleto() + " del " + FECHA.format(h.getFecha());
    }

    private static String resumen(HoraExtra h) {
        return HORA.format(h.getHoraInicio()) + " a " + HORA.format(h.getHoraFin()) + " · " + numero(h.getHorasTotales())
                + " h · " + h.getMonto().toPlainString() + "\nMotivo: " + h.getMotivo()
                + (h.isExcedeLimite() ? "\nAviso: " + h.getAvisoLimite() : "");
    }

    static String numero(double valor) {
        return valor == Math.rint(valor) ? String.valueOf((long) valor) : String.valueOf(valor);
    }

    static String etiqueta(EstadoHoraExtra estado) {
        return switch (estado) {
            case PENDIENTE -> "pendiente";
            case APROBADA_SUPERVISOR -> "aprobada por supervisor";
            case APROBADA -> "aprobada";
            case PAGADA -> "pagada";
            case RECHAZADA -> "rechazada";
            case ANULADA -> "anulada";
        };
    }
}

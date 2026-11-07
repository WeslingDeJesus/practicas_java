package com.sic.horasextra.service;

import static com.sic.horasextra.service.CalculadoraHoras.redondear;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.time.format.TextStyle;
import java.time.temporal.ChronoUnit;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sic.horasextra.dto.FilaReporte;
import com.sic.horasextra.dto.GrupoReporte;
import com.sic.horasextra.dto.ReporteHoras;
import com.sic.horasextra.dto.ResumenPanel;
import com.sic.horasextra.dto.ResumenPanel.Consumo;
import com.sic.horasextra.dto.ResumenPanel.Serie;
import com.sic.horasextra.exception.ConflictoException;
import com.sic.horasextra.exception.RecursoNoEncontradoException;
import com.sic.horasextra.model.Configuracion;
import com.sic.horasextra.model.Departamento;
import com.sic.horasextra.model.Empleado;
import com.sic.horasextra.model.EstadoHoraExtra;
import com.sic.horasextra.model.HoraExtra;
import com.sic.horasextra.model.PeriodoNomina;
import com.sic.horasextra.model.Rol;
import com.sic.horasextra.model.TipoDia;
import com.sic.horasextra.repository.DepartamentoRepository;
import com.sic.horasextra.repository.EmpleadoRepository;
import com.sic.horasextra.repository.HoraExtraRepository;
import com.sic.horasextra.repository.PeriodoNominaRepository;
import com.sic.horasextra.seguridad.Contexto;
import com.sic.horasextra.seguridad.UsuarioActual;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ReporteService {

    private static final Locale ES = Locale.forLanguageTag("es-DO");
    private static final DateTimeFormatter FECHA = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final Set<EstadoHoraExtra> PAGABLES = EnumSet.of(EstadoHoraExtra.APROBADA, EstadoHoraExtra.PAGADA);

    private final HoraExtraRepository horaExtraRepository;
    private final DepartamentoRepository departamentoRepository;
    private final EmpleadoRepository empleadoRepository;
    private final PeriodoNominaRepository periodoRepository;
    private final ConfiguracionService configuracionService;
    private final HoraExtraService horaExtraService;
    private final AlcanceService alcance;

    /**
     * Filtros de reporte. estado: VIGENTES (todo salvo rechazadas y anuladas, por defecto),
     * PAGABLES (aprobadas + pagadas) o el nombre de un estado. agrupar: EMPLEADO, DEPARTAMENTO,
     * MES, TIPO o ESTADO.
     */
    public record FiltroReporte(LocalDate desde, LocalDate hasta, Long departamentoId, Long empleadoId,
            String estado, TipoDia tipoDia, Long periodoId, String agrupar, boolean detalle) {
    }

    // ------------------------------------------------------------------ panel

    @Transactional(readOnly = true)
    public ResumenPanel resumen() {
        UsuarioActual u = Contexto.actual();
        Configuracion c = configuracionService.obtener();
        Set<Long> visibles = alcance.empleadosVisibles(u);
        LocalDate hoy = LocalDate.now();
        YearMonth mes = YearMonth.from(hoy);
        YearMonth inicioSerie = mes.minusMonths(5);

        List<HoraExtra> seisMeses = horaExtraRepository.buscar(inicioSerie.atDay(1), mes.atEndOfMonth(), null, null, null)
                .stream()
                .filter(h -> visibles == null || visibles.contains(h.getEmpleado().getId()))
                .toList();
        List<HoraExtra> delMesTodas = seisMeses.stream().filter(h -> YearMonth.from(h.getFecha()).equals(mes)).toList();
        List<HoraExtra> vigentes6 = seisMeses.stream().filter(h -> h.getEstado().vigente()).toList();
        List<HoraExtra> delMes = delMesTodas.stream().filter(h -> h.getEstado().vigente()).toList();

        List<Serie> porMes = new ArrayList<>();
        for (int i = 0; i < 6; i++) {
            YearMonth m = inicioSerie.plusMonths(i);
            List<HoraExtra> registros = vigentes6.stream().filter(h -> YearMonth.from(h.getFecha()).equals(m)).toList();
            porMes.add(new Serie(m.toString(), m.toString(), horas(registros), monto(registros), null));
        }

        List<Serie> porDepartamento = departamentosVisibles(u).stream()
                .map(d -> {
                    List<HoraExtra> r = delMes.stream()
                            .filter(h -> h.getEmpleado().getDepartamento().getId().equals(d.getId())).toList();
                    return new Serie(String.valueOf(d.getId()), d.getNombre(), horas(r), monto(r), d.getPresupuestoMensual());
                })
                .filter(s -> s.total() > 0 || s.presupuesto() != null)
                .sorted(Comparator.comparing(Serie::monto).reversed())
                .toList();

        List<Serie> topEmpleados = delMes.stream()
                .collect(Collectors.groupingBy(h -> h.getEmpleado(), LinkedHashMap::new, Collectors.toList()))
                .entrySet().stream()
                .map(e -> new Serie(String.valueOf(e.getKey().getId()), e.getKey().getNombreCompleto(),
                        horas(e.getValue()), monto(e.getValue()), null))
                .sorted(Comparator.comparingDouble(Serie::total).reversed())
                .limit(5)
                .toList();

        List<Serie> porEstado = new ArrayList<>();
        for (EstadoHoraExtra estado : EstadoHoraExtra.values()) {
            List<HoraExtra> r = delMesTodas.stream().filter(h -> h.getEstado() == estado).toList();
            porEstado.add(new Serie(estado.name(), estado.name(), r.size(), monto(r), null));
        }

        double diurnas = delMes.stream().filter(h -> h.getTipoDia() == TipoDia.NORMAL).mapToDouble(HoraExtra::getHorasDiurnas).sum();
        double nocturnas = delMes.stream().filter(h -> h.getTipoDia() == TipoDia.NORMAL).mapToDouble(HoraExtra::getHorasNocturnas).sum();
        List<Serie> distribucion = List.of(
                new Serie("DIURNAS", "Diurnas", redondear(diurnas), null, null),
                new Serie("NOCTURNAS", "Nocturnas", redondear(nocturnas), null, null),
                new Serie("DESCANSO", "Día de descanso", horasTipo(delMes, TipoDia.DESCANSO), null, null),
                new Serie("FERIADO", "Feriado", horasTipo(delMes, TipoDia.FERIADO), null, null));

        Consumo consumo = null;
        if (u.empleadoId() != null) {
            LocalDate lunes = hoy.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
            List<HoraExtra> mias = horaExtraRepository
                    .findByEmpleadoIdAndFechaBetween(u.empleadoId(), lunes.isBefore(mes.atDay(1)) ? lunes : mes.atDay(1), hoy)
                    .stream().filter(h -> h.getEstado().vigente()).toList();
            List<HoraExtra> miMes = mias.stream().filter(h -> YearMonth.from(h.getFecha()).equals(mes)).toList();
            consumo = new Consumo(
                    horas(mias.stream().filter(h -> h.getFecha().equals(hoy)).toList()), c.getMaxHorasDiarias(),
                    horas(mias.stream().filter(h -> !h.getFecha().isBefore(lunes)).toList()), c.getMaxHorasSemanales(),
                    horas(miMes), c.getMaxHorasMensuales(), monto(miMes));
        }

        long misPendientes = u.empleadoId() == null ? 0 : seisMeses.stream()
                .filter(h -> h.getEmpleado().getId().equals(u.empleadoId()))
                .filter(h -> h.getEstado() == EstadoHoraExtra.PENDIENTE || h.getEstado() == EstadoHoraExtra.APROBADA_SUPERVISOR)
                .count();

        List<HoraExtra> recientes = seisMeses.stream()
                .sorted(Comparator.comparing(HoraExtra::getFechaRegistro).reversed())
                .limit(6)
                .toList();

        String textoAlcance = u.es(Rol.RRHH) ? "Toda la empresa" : u.es(Rol.SUPERVISOR) ? "Tú y tu equipo" : "Tus horas extra";
        return new ResumenPanel(textoAlcance, horas(delMes), monto(delMes), delMes.size(),
                delMes.stream().map(h -> h.getEmpleado().getId()).distinct().count(),
                horaExtraService.porAprobar().size(), misPendientes,
                porMes, porDepartamento, topEmpleados, porEstado, distribucion, consumo, recientes);
    }

    // ------------------------------------------------------------------ reportes

    @Transactional(readOnly = true)
    public ReporteHoras reporte(FiltroReporte f) {
        UsuarioActual u = Contexto.actual();
        Configuracion c = configuracionService.obtener();
        LocalDate desde = f.desde();
        LocalDate hasta = f.hasta();
        PeriodoNomina periodo = null;
        if (f.periodoId() != null) {
            periodo = periodoRepository.findById(f.periodoId())
                    .orElseThrow(() -> new RecursoNoEncontradoException("No existe el período con id " + f.periodoId()));
            desde = periodo.getFechaInicio();
            hasta = periodo.getFechaFin();
        }
        if (desde == null) {
            desde = YearMonth.now().atDay(1);
        }
        if (hasta == null) {
            hasta = LocalDate.now();
        }
        if (hasta.isBefore(desde)) {
            throw new ConflictoException("La fecha final no puede ser anterior a la inicial");
        }
        if (ChronoUnit.DAYS.between(desde, hasta) > 366 * 2) {
            throw new ConflictoException("El rango máximo de un reporte es de 2 años");
        }

        List<HoraExtra> registros = registros(u, desde, hasta, f);
        String agrupacion = f.agrupar() == null || f.agrupar().isBlank() ? "EMPLEADO" : f.agrupar().toUpperCase();
        List<GrupoReporte> grupos = agrupar(registros, agrupacion, mesesEntre(desde, hasta));
        List<FilaReporte> detalle = f.detalle() ? registros.stream()
                .sorted(Comparator.comparing(HoraExtra::getFecha).thenComparing(h -> h.getEmpleado().getApellido())
                        .thenComparing(HoraExtra::getHoraInicio))
                .map(fila())
                .toList() : List.of();

        List<String> filtros = new ArrayList<>();
        if (periodo != null) {
            filtros.add("Período: " + periodo.getNombre());
        }
        filtros.add("Estado: " + etiquetaFiltroEstado(f.estado()));
        if (f.departamentoId() != null) {
            departamentoRepository.findById(f.departamentoId()).ifPresent(d -> filtros.add("Departamento: " + d.getNombre()));
        }
        if (f.empleadoId() != null) {
            empleadoRepository.findById(f.empleadoId()).ifPresent(e -> filtros.add("Empleado: " + e.getNombreCompleto()));
        }
        if (f.tipoDia() != null) {
            filtros.add("Tipo de día: " + etiqueta(f.tipoDia()));
        }
        if (!u.es(Rol.RRHH)) {
            filtros.add(u.es(Rol.SUPERVISOR) ? "Alcance: tu equipo" : "Alcance: tus horas");
        }

        return new ReporteHoras(c.getNombreEmpresa(), c.getRnc(), c.getMoneda(), desde, hasta, agrupacion,
                String.join(" · ", filtros), LocalDateTime.now(), u.nombre(), grupos,
                grupo("TOTAL", "Total", null, registros, null), detalle);
    }

    /** CSV (UTF-8 con BOM para que Excel respete los acentos). contenido = resumen | detalle. */
    @Transactional(readOnly = true)
    public byte[] csv(FiltroReporte f, String contenido) {
        ReporteHoras r = reporte(new FiltroReporte(f.desde(), f.hasta(), f.departamentoId(), f.empleadoId(), f.estado(),
                f.tipoDia(), f.periodoId(), f.agrupar(), true));
        StringBuilder sb = new StringBuilder("﻿");
        if ("detalle".equalsIgnoreCase(contenido)) {
            linea(sb, "ID", "Fecha", "Código", "Empleado", "Departamento", "Inicio", "Fin", "Tipo de día",
                    "Horas diurnas", "Horas nocturnas", "Horas totales", "Tarifa/hora", "Monto", "Estado", "Motivo");
            for (FilaReporte x : r.detalle()) {
                linea(sb, x.id(), FECHA.format(x.fecha()), x.codigoEmpleado(), x.empleado(), x.departamento(),
                        x.horaInicio(), x.horaFin(), etiqueta(x.tipoDia()), x.horasDiurnas(), x.horasNocturnas(),
                        x.horasTotales(), x.tarifaHora(), x.monto(), etiqueta(x.estado()), x.motivo());
            }
            GrupoReporte t = r.totales();
            linea(sb, "", "", "", "TOTAL", "", "", "", "", t.horasDiurnas(), t.horasNocturnas(), t.horasTotales(), "",
                    t.monto(), "", "");
        } else {
            linea(sb, columnaAgrupacion(r.agrupacion()), "Detalle", "Registros", "Horas diurnas", "Horas nocturnas",
                    "Horas totales", "Monto (" + r.moneda() + ")", "Presupuesto");
            for (GrupoReporte g : r.grupos()) {
                linea(sb, g.etiqueta(), g.detalle(), g.registros(), g.horasDiurnas(), g.horasNocturnas(), g.horasTotales(),
                        g.monto(), g.presupuesto());
            }
            GrupoReporte t = r.totales();
            linea(sb, "TOTAL", "", t.registros(), t.horasDiurnas(), t.horasNocturnas(), t.horasTotales(), t.monto(), "");
        }
        return sb.toString().getBytes(StandardCharsets.UTF_8);
    }

    /** Agrupa por empleado los registros pagables de un período (vista previa y cierre de nómina). */
    List<GrupoReporte> porEmpleado(List<HoraExtra> registros) {
        return agrupar(registros, "EMPLEADO", 1);
    }

    GrupoReporte totales(List<HoraExtra> registros) {
        return grupo("TOTAL", "Total", null, registros, null);
    }

    // ------------------------------------------------------------------ internos

    private List<HoraExtra> registros(UsuarioActual u, LocalDate desde, LocalDate hasta, FiltroReporte f) {
        Set<Long> visibles = alcance.empleadosVisibles(u);
        String estado = f.estado() == null || f.estado().isBlank() ? "VIGENTES" : f.estado().toUpperCase();
        EstadoHoraExtra exacto = switch (estado) {
            case "VIGENTES", "PAGABLES" -> null;
            default -> {
                try {
                    yield EstadoHoraExtra.valueOf(estado);
                } catch (IllegalArgumentException ex) {
                    throw new ConflictoException("Estado no válido: " + f.estado());
                }
            }
        };
        return horaExtraRepository.buscar(desde, hasta, f.empleadoId(), f.departamentoId(), exacto).stream()
                .filter(h -> visibles == null || visibles.contains(h.getEmpleado().getId()))
                .filter(h -> !estado.equals("VIGENTES") || h.getEstado().vigente())
                .filter(h -> !estado.equals("PAGABLES") || PAGABLES.contains(h.getEstado()))
                .filter(h -> f.tipoDia() == null || h.getTipoDia() == f.tipoDia())
                .toList();
    }

    private List<GrupoReporte> agrupar(List<HoraExtra> registros, String agrupacion, long meses) {
        return switch (agrupacion) {
            case "DEPARTAMENTO" -> agruparPor(registros, h -> h.getEmpleado().getDepartamento()).entrySet().stream()
                    .map(e -> grupo(String.valueOf(e.getKey().getId()), e.getKey().getNombre(),
                            e.getKey().getCentroCosto() == null ? null : "Centro de costo " + e.getKey().getCentroCosto(),
                            e.getValue(),
                            e.getKey().getPresupuestoMensual() == null ? null
                                    : e.getKey().getPresupuestoMensual().multiply(BigDecimal.valueOf(meses))))
                    .sorted(Comparator.comparing(GrupoReporte::monto).reversed())
                    .toList();
            case "MES" -> agruparPor(registros, h -> YearMonth.from(h.getFecha())).entrySet().stream()
                    .sorted(Map.Entry.comparingByKey())
                    .map(e -> grupo(e.getKey().toString(), nombreMes(e.getKey()), null, e.getValue(), null))
                    .toList();
            case "TIPO" -> agruparPor(registros, HoraExtra::getTipoDia).entrySet().stream()
                    .sorted(Map.Entry.comparingByKey())
                    .map(e -> grupo(e.getKey().name(), etiqueta(e.getKey()), null, e.getValue(), null))
                    .toList();
            case "ESTADO" -> agruparPor(registros, HoraExtra::getEstado).entrySet().stream()
                    .sorted(Map.Entry.comparingByKey())
                    .map(e -> grupo(e.getKey().name(), etiqueta(e.getKey()), null, e.getValue(), null))
                    .toList();
            case "EMPLEADO" -> agruparPor(registros, HoraExtra::getEmpleado).entrySet().stream()
                    .map(e -> grupo(String.valueOf(e.getKey().getId()), e.getKey().getNombreCompleto(),
                            e.getKey().getCodigo() + " · " + e.getKey().getDepartamento().getNombre(), e.getValue(), null))
                    .sorted(Comparator.comparing(GrupoReporte::monto).reversed())
                    .toList();
            default -> throw new ConflictoException("Agrupación no válida: " + agrupacion);
        };
    }

    private static <K> Map<K, List<HoraExtra>> agruparPor(List<HoraExtra> registros, Function<HoraExtra, K> clave) {
        return registros.stream().collect(Collectors.groupingBy(clave, LinkedHashMap::new, Collectors.toList()));
    }

    private static GrupoReporte grupo(String clave, String etiqueta, String detalle, List<HoraExtra> r,
            BigDecimal presupuesto) {
        return new GrupoReporte(clave, etiqueta, detalle, r.size(),
                redondear(r.stream().mapToDouble(HoraExtra::getHorasDiurnas).sum()),
                redondear(r.stream().mapToDouble(HoraExtra::getHorasNocturnas).sum()),
                horas(r), monto(r), presupuesto);
    }

    private static Function<HoraExtra, FilaReporte> fila() {
        return h -> {
            Empleado e = h.getEmpleado();
            return new FilaReporte(h.getId(), h.getFecha(), e.getCodigo(), e.getNombreCompleto(),
                    e.getDepartamento().getNombre(), h.getHoraInicio(), h.getHoraFin(), h.getTipoDia(),
                    h.getHorasDiurnas(), h.getHorasNocturnas(), h.getHorasTotales(), h.getTarifaHora(), h.getMonto(),
                    h.getEstado(), h.getMotivo());
        };
    }

    private List<Departamento> departamentosVisibles(UsuarioActual u) {
        if (u.es(Rol.RRHH)) {
            return departamentoRepository.findAllByOrderByNombreAsc();
        }
        Set<Long> ids = alcance.departamentosSupervisados(u);
        return departamentoRepository.findAllByOrderByNombreAsc().stream().filter(d -> ids.contains(d.getId())).toList();
    }

    private static long mesesEntre(LocalDate desde, LocalDate hasta) {
        return ChronoUnit.MONTHS.between(YearMonth.from(desde), YearMonth.from(hasta)) + 1;
    }

    private static double horas(List<HoraExtra> r) {
        return redondear(r.stream().mapToDouble(HoraExtra::getHorasTotales).sum());
    }

    private static double horasTipo(List<HoraExtra> r, TipoDia tipo) {
        return horas(r.stream().filter(h -> h.getTipoDia() == tipo).toList());
    }

    private static BigDecimal monto(List<HoraExtra> r) {
        return r.stream().map(HoraExtra::getMonto).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private static String nombreMes(YearMonth m) {
        String nombre = m.getMonth().getDisplayName(TextStyle.FULL, ES);
        return Character.toUpperCase(nombre.charAt(0)) + nombre.substring(1) + " " + m.getYear();
    }

    private static String columnaAgrupacion(String agrupacion) {
        return switch (agrupacion) {
            case "DEPARTAMENTO" -> "Departamento";
            case "MES" -> "Mes";
            case "TIPO" -> "Tipo de día";
            case "ESTADO" -> "Estado";
            default -> "Empleado";
        };
    }

    private static String etiquetaFiltroEstado(String estado) {
        if (estado == null || estado.isBlank() || estado.equalsIgnoreCase("VIGENTES")) {
            return "todas salvo rechazadas y anuladas";
        }
        if (estado.equalsIgnoreCase("PAGABLES")) {
            return "aprobadas y pagadas";
        }
        return etiqueta(EstadoHoraExtra.valueOf(estado.toUpperCase())).toLowerCase();
    }

    static String etiqueta(TipoDia tipo) {
        return switch (tipo) {
            case NORMAL -> "Laborable";
            case DESCANSO -> "Descanso";
            case FERIADO -> "Feriado";
        };
    }

    static String etiqueta(EstadoHoraExtra estado) {
        return switch (estado) {
            case PENDIENTE -> "Pendiente";
            case APROBADA_SUPERVISOR -> "Aprobada supervisor";
            case APROBADA -> "Aprobada";
            case PAGADA -> "Pagada";
            case RECHAZADA -> "Rechazada";
            case ANULADA -> "Anulada";
        };
    }

    private static void linea(StringBuilder sb, Object... valores) {
        for (int i = 0; i < valores.length; i++) {
            if (i > 0) {
                sb.append(',');
            }
            Object v = valores[i];
            String texto = v == null ? "" : v instanceof BigDecimal b ? b.toPlainString() : v.toString();
            // Evita que Excel interprete como fórmula un texto escrito por el usuario
            if (v instanceof String && !texto.isEmpty() && "=+-@".indexOf(texto.charAt(0)) >= 0) {
                texto = "'" + texto;
            }
            if (texto.contains(",") || texto.contains("\"") || texto.contains("\n")) {
                texto = "\"" + texto.replace("\"", "\"\"") + "\"";
            }
            sb.append(texto);
        }
        sb.append("\r\n");
    }
}

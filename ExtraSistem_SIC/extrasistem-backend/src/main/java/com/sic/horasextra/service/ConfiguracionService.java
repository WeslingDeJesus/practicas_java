package com.sic.horasextra.service;

import static com.sic.horasextra.service.Cambios.limpio;
import static com.sic.horasextra.service.Cambios.siNo;

import java.time.DayOfWeek;
import java.time.LocalTime;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sic.horasextra.model.AccionAuditoria;
import com.sic.horasextra.model.Configuracion;
import com.sic.horasextra.model.Modulo;
import com.sic.horasextra.repository.ConfiguracionRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ConfiguracionService {

    private final ConfiguracionRepository repository;
    private final AuditoriaService auditoria;

    /** Devuelve la configuración; si no existe la crea con los valores por defecto. */
    @Transactional
    public Configuracion obtener() {
        return repository.findById(Configuracion.ID).orElseGet(() -> repository.save(porDefecto()));
    }

    @Transactional
    public Configuracion actualizar(Configuracion datos) {
        Configuracion c = obtener();
        Cambios cambios = new Cambios()
                .campo("Empresa", c.getNombreEmpresa(), datos.getNombreEmpresa())
                .campo("RNC", c.getRnc(), datos.getRnc())
                .campo("Dirección", c.getDireccion(), datos.getDireccion())
                .campo("Teléfono", c.getTelefono(), datos.getTelefono())
                .campo("Moneda", c.getMoneda(), datos.getMoneda())
                .campo("Días laborables/mes", c.getDiasLaborablesMes(), datos.getDiasLaborablesMes())
                .campo("Horas de jornada", c.getHorasJornadaDiaria(), datos.getHorasJornadaDiaria())
                .campo("Recargo diurno %", c.getRecargoDiurno(), datos.getRecargoDiurno())
                .campo("Recargo nocturno %", c.getRecargoNocturno(), datos.getRecargoNocturno())
                .campo("Recargo descanso %", c.getRecargoDescanso(), datos.getRecargoDescanso())
                .campo("Recargo feriado %", c.getRecargoFeriado(), datos.getRecargoFeriado())
                .campo("Inicio horario nocturno", c.getInicioNocturno(), datos.getInicioNocturno())
                .campo("Fin horario nocturno", c.getFinNocturno(), datos.getFinNocturno())
                .campo("Día de descanso", c.getDiaDescanso(), datos.getDiaDescanso())
                .campo("Máx. horas diarias", c.getMaxHorasDiarias(), datos.getMaxHorasDiarias())
                .campo("Máx. horas semanales", c.getMaxHorasSemanales(), datos.getMaxHorasSemanales())
                .campo("Máx. horas mensuales", c.getMaxHorasMensuales(), datos.getMaxHorasMensuales())
                .campo("Bloquear exceso", siNo(c.isBloquearExceso()), siNo(datos.isBloquearExceso()))
                .campo("Días retroactivos", c.getDiasRetroactivos(), datos.getDiasRetroactivos())
                .campo("Validación de RRHH", siNo(c.isRequiereValidacionRrhh()), siNo(datos.isRequiereValidacionRrhh()));

        datos.setId(Configuracion.ID);
        datos.setNombreEmpresa(limpio(datos.getNombreEmpresa()));
        datos.setRnc(limpio(datos.getRnc()));
        datos.setDireccion(limpio(datos.getDireccion()));
        datos.setTelefono(limpio(datos.getTelefono()));
        datos.setMoneda(limpio(datos.getMoneda()));
        Configuracion guardada = repository.save(datos);
        if (!cambios.vacio()) {
            auditoria.registrar(AccionAuditoria.ACTUALIZAR, Modulo.CONFIGURACION, Configuracion.ID,
                    "Reglas y datos de la empresa", cambios.texto());
        }
        return guardada;
    }

    public static Configuracion porDefecto() {
        return Configuracion.builder()
                .id(Configuracion.ID)
                .nombreEmpresa("Super Camionero")
                .rnc("1-01-00000-1")
                .direccion("Av. Winston Churchill #100, Santo Domingo, R.D.")
                .telefono("809-555-2000")
                .moneda("RD$")
                .diasLaborablesMes(23.83)
                .horasJornadaDiaria(8.0)
                .recargoDiurno(35.0)
                .recargoNocturno(50.0)
                .recargoDescanso(100.0)
                .recargoFeriado(100.0)
                .inicioNocturno(LocalTime.of(21, 0))
                .finNocturno(LocalTime.of(7, 0))
                .diaDescanso(DayOfWeek.SUNDAY)
                .maxHorasDiarias(4.0)
                .maxHorasSemanales(24.0)
                .maxHorasMensuales(80.0)
                .bloquearExceso(false)
                .diasRetroactivos(30)
                .requiereValidacionRrhh(true)
                .build();
    }
}

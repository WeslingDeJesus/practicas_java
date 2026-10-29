package com.gestion.clientes.config;

import java.time.LocalDate;
import java.util.List;

import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import com.gestion.clientes.model.AccionAuditoria;
import com.gestion.clientes.model.Auditoria;
import com.gestion.clientes.model.Cliente;
import com.gestion.clientes.repository.AuditoriaRepository;
import com.gestion.clientes.repository.ClienteRepository;

import lombok.RequiredArgsConstructor;

/**
 * Inserta clientes de ejemplo (repartidos en los últimos meses, para que los
 * reportes tengan datos) la primera vez que arranca la app.
 */
@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private final ClienteRepository clienteRepository;
    private final AuditoriaRepository auditoriaRepository;

    @Override
    public void run(String... args) {
        if (clienteRepository.count() > 0) {
            return;
        }
        LocalDate hoy = LocalDate.now();
        List<Cliente> clientes = clienteRepository.saveAll(List.of(
                cliente("Ana", "Martínez", "ana.martinez@correo.com", "809-555-0101", "Tecnosur", hoy.minusMonths(5)),
                cliente("Carlos", "Pérez", "carlos.perez@correo.com", "829-555-0202", "Grupo Caribe", hoy.minusMonths(5)),
                cliente("Lucía", "Gómez", "lucia.gomez@correo.com", "849-555-0303", null, hoy.minusMonths(4)),
                cliente("Miguel", "Santos", "miguel.santos@correo.com", "809-555-0404", "Tecnosur", hoy.minusMonths(3)),
                cliente("Sofía", "Reyes", "sofia.reyes@correo.com", "829-555-0505", "Banco Atlántico", hoy.minusMonths(3)),
                cliente("Javier", "Núñez", "javier.nunez@correo.com", null, "Grupo Caribe", hoy.minusMonths(2)),
                cliente("Valeria", "Castillo", "valeria.castillo@correo.com", "849-555-0707", "Tecnosur", hoy.minusMonths(1)),
                cliente("Andrés", "Rosario", "andres.rosario@correo.com", "809-555-0808", "Farmacia Central", hoy.minusMonths(1)),
                cliente("Camila", "Herrera", "camila.herrera@correo.com", "829-555-0909", "Banco Atlántico", hoy),
                cliente("Diego", "Almonte", "diego.almonte@correo.com", "849-555-1010", null, hoy)));

        auditoriaRepository.saveAll(clientes.stream()
                .map(c -> Auditoria.builder()
                        .accion(AccionAuditoria.CREAR)
                        .clienteId(c.getId())
                        .clienteNombre(c.getNombre() + " " + c.getApellido())
                        .detalle("Email: " + c.getEmail())
                        .fecha(c.getFechaRegistro().atTime(9, 0))
                        .build())
                .toList());
    }

    private static Cliente cliente(String nombre, String apellido, String email, String telefono,
            String empresa, LocalDate fecha) {
        return Cliente.builder().nombre(nombre).apellido(apellido).email(email)
                .telefono(telefono).empresa(empresa).fechaRegistro(fecha).build();
    }
}

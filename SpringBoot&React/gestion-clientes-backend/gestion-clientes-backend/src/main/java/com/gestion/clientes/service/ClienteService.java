package com.gestion.clientes.service;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.gestion.clientes.exception.ConflictoException;
import com.gestion.clientes.exception.RecursoNoEncontradoException;
import com.gestion.clientes.model.AccionAuditoria;
import com.gestion.clientes.model.Cliente;
import com.gestion.clientes.repository.ClienteRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ClienteService {

    private final ClienteRepository repository;
    private final AuditoriaService auditoria;

    @Transactional(readOnly = true)
    public List<Cliente> listar(String q) {
        if (q == null || q.isBlank()) {
            return repository.findAllByOrderByIdDesc();
        }
        return repository.buscar(q.trim());
    }

    @Transactional(readOnly = true)
    public Cliente obtener(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe el cliente con id " + id));
    }

    @Transactional
    public Cliente crear(Cliente cliente) {
        if (repository.existsByEmailIgnoreCase(cliente.getEmail())) {
            throw new ConflictoException("Ya existe un cliente con el email " + cliente.getEmail());
        }
        cliente.setId(null);
        cliente.setFechaRegistro(null);
        Cliente creado = repository.save(cliente);
        auditoria.registrar(AccionAuditoria.CREAR, creado, "Email: " + creado.getEmail());
        return creado;
    }

    @Transactional
    public Cliente actualizar(Long id, Cliente datos) {
        Cliente cliente = obtener(id);
        if (repository.existsByEmailIgnoreCaseAndIdNot(datos.getEmail(), id)) {
            throw new ConflictoException("Ya existe otro cliente con el email " + datos.getEmail());
        }
        List<String> cambios = new ArrayList<>();
        comparar(cambios, "Nombre", cliente.getNombre(), datos.getNombre());
        comparar(cambios, "Apellido", cliente.getApellido(), datos.getApellido());
        comparar(cambios, "Email", cliente.getEmail(), datos.getEmail());
        comparar(cambios, "Teléfono", cliente.getTelefono(), datos.getTelefono());
        comparar(cambios, "Empresa", cliente.getEmpresa(), datos.getEmpresa());

        cliente.setNombre(datos.getNombre());
        cliente.setApellido(datos.getApellido());
        cliente.setEmail(datos.getEmail());
        cliente.setTelefono(datos.getTelefono());
        cliente.setEmpresa(datos.getEmpresa());
        Cliente actualizado = repository.save(cliente);

        if (!cambios.isEmpty()) {
            auditoria.registrar(AccionAuditoria.ACTUALIZAR, actualizado, String.join("\n", cambios));
        }
        return actualizado;
    }

    @Transactional
    public void eliminar(Long id) {
        Cliente cliente = obtener(id);
        repository.delete(cliente);
        auditoria.registrar(AccionAuditoria.ELIMINAR, cliente, "Email: " + cliente.getEmail());
    }

    private static void comparar(List<String> cambios, String campo, String antes, String despues) {
        String a = vacioANulo(antes);
        String d = vacioANulo(despues);
        if (!Objects.equals(a, d)) {
            cambios.add(campo + ": " + (a == null ? "—" : a) + " → " + (d == null ? "—" : d));
        }
    }

    private static String vacioANulo(String valor) {
        return valor == null || valor.isBlank() ? null : valor.trim();
    }
}

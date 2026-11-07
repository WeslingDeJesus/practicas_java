package com.sic.horasextra.controller;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.sic.horasextra.dto.CambioPasswordRequest;
import com.sic.horasextra.dto.LoginRequest;
import com.sic.horasextra.dto.LoginResponse;
import com.sic.horasextra.dto.PerfilUsuario;
import com.sic.horasextra.service.AuthService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService service;

    /** Única ruta pública de la API. */
    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest req) {
        return service.login(req);
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(@RequestHeader("Authorization") String cabecera) {
        service.logout(cabecera.substring(7).trim());
    }

    @GetMapping("/yo")
    public PerfilUsuario yo() {
        return service.yo();
    }

    @PostMapping("/password")
    public PerfilUsuario cambiarPassword(@Valid @RequestBody CambioPasswordRequest req) {
        return service.cambiarPassword(req);
    }
}

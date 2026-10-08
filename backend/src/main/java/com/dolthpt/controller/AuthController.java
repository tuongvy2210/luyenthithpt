package com.dolthpt.controller;

import com.dolthpt.dto.AuthResponse;
import com.dolthpt.dto.LoginRequest;
import com.dolthpt.dto.MessageResponse;
import com.dolthpt.dto.RegisterRequest;
import com.dolthpt.dto.UserResponse;
import com.dolthpt.security.AuthUser;
import com.dolthpt.service.AuthService;
import com.dolthpt.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final UserService userService;

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@Valid @RequestBody RegisterRequest req) {
        return authService.register(req);
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest req) {
        return authService.login(req);
    }

    @PostMapping("/logout")
    public MessageResponse logout(@AuthenticationPrincipal AuthUser authUser) {
        authService.logout(authUser);
        return new MessageResponse("Đăng xuất thành công");
    }

    @GetMapping("/me")
    public UserResponse me(@AuthenticationPrincipal AuthUser authUser) {
        return userService.getProfile(authUser.id());
    }
}

package com.dolthpt.service;

import com.dolthpt.dto.AuthResponse;
import com.dolthpt.dto.LoginRequest;
import com.dolthpt.dto.RegisterRequest;
import com.dolthpt.dto.UserResponse;
import com.dolthpt.entity.RevokedToken;
import com.dolthpt.entity.User;
import com.dolthpt.exception.AppException;
import com.dolthpt.repository.RevokedTokenRepository;
import com.dolthpt.repository.UserRepository;
import com.dolthpt.security.AuthUser;
import com.dolthpt.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.Instant;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final RevokedTokenRepository revokedTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        String email = req.email().trim().toLowerCase();
        String phone = StringUtils.hasText(req.phone()) ? req.phone().trim() : null;

        if (userRepository.existsByEmail(email)) {
            throw new AppException(HttpStatus.CONFLICT, "Email đã được sử dụng");
        }
        if (phone != null && userRepository.existsByPhone(phone)) {
            throw new AppException(HttpStatus.CONFLICT, "Số điện thoại đã được sử dụng");
        }

        User user = User.builder()
                .email(email)
                .phone(phone)
                .fullName(req.fullName().trim())
                .password(passwordEncoder.encode(req.password()))
                .grade(req.grade())
                .build();
        userRepository.save(user);

        return buildAuthResponse(user);
    }

    public AuthResponse login(LoginRequest req) {
        String identifier = req.identifier().trim();
        User user = (identifier.contains("@")
                ? userRepository.findByEmail(identifier.toLowerCase())
                : userRepository.findByPhone(identifier))
                .filter(u -> passwordEncoder.matches(req.password(), u.getPassword()))
                .orElseThrow(() -> new AppException(HttpStatus.UNAUTHORIZED,
                        "Tài khoản hoặc mật khẩu không chính xác"));

        return buildAuthResponse(user);
    }

    /** Dua jti cua token hien tai vao blacklist cho den khi token het han. */
    public void logout(AuthUser authUser) {
        revokedTokenRepository.save(new RevokedToken(authUser.jti(), authUser.expiresAt()));
    }

    /** Moi gio don cac token da het han khoi blacklist. */
    @Scheduled(fixedRate = 3_600_000)
    public void purgeExpiredTokens() {
        revokedTokenRepository.deleteExpired(Instant.now());
    }

    private AuthResponse buildAuthResponse(User user) {
        String token = jwtService.generateToken(user);
        return AuthResponse.bearer(token, jwtService.getExpirationMs(), UserResponse.from(user));
    }
}

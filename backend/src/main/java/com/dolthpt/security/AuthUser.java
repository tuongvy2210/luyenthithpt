package com.dolthpt.security;

import java.time.Instant;

/** Principal duoc dat vao SecurityContext sau khi xac thuc JWT. */
public record AuthUser(Long id, String email, String role, String jti, Instant expiresAt) {
}

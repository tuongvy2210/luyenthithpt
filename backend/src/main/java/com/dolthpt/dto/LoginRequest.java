package com.dolthpt.dto;

import jakarta.validation.constraints.NotBlank;

/** identifier: email hoac so dien thoai */
public record LoginRequest(
        @NotBlank(message = "Vui lòng nhập email hoặc số điện thoại")
        String identifier,

        @NotBlank(message = "Vui lòng nhập mật khẩu")
        String password
) {
}

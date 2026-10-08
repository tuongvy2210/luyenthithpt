package com.dolthpt.dto;

import jakarta.validation.constraints.*;

public record RegisterRequest(
        @NotBlank(message = "Vui lòng nhập họ tên")
        @Size(max = 100, message = "Họ tên tối đa 100 ký tự")
        String fullName,

        @NotBlank(message = "Vui lòng nhập email")
        @Email(message = "Email không hợp lệ")
        String email,

        @Pattern(regexp = "^(0[35789][0-9]{8})?$", message = "Số điện thoại không hợp lệ")
        String phone,

        @NotBlank(message = "Vui lòng nhập mật khẩu")
        @Size(min = 6, max = 64, message = "Mật khẩu phải từ 6 đến 64 ký tự")
        String password,

        @Min(value = 10, message = "Lớp phải từ 10 đến 12")
        @Max(value = 12, message = "Lớp phải từ 10 đến 12")
        Integer grade
) {
}

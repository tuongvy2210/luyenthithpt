package com.dolthpt.dto;

import com.dolthpt.entity.Gender;
import jakarta.validation.constraints.*;

import java.time.LocalDate;

public record UpdateProfileRequest(
        @NotBlank(message = "Vui lòng nhập họ tên")
        @Size(max = 100, message = "Họ tên tối đa 100 ký tự")
        String fullName,

        @Pattern(regexp = "^(0[35789][0-9]{8})?$", message = "Số điện thoại không hợp lệ")
        String phone,

        @Past(message = "Ngày sinh không hợp lệ")
        LocalDate birthDate,

        Gender gender,

        @Min(value = 10, message = "Lớp phải từ 10 đến 12")
        @Max(value = 12, message = "Lớp phải từ 10 đến 12")
        Integer grade,

        @Size(max = 150, message = "Tên trường tối đa 150 ký tự")
        String school,

        @Size(max = 100)
        String province,

        @Pattern(regexp = "^(THPT|DGNL_HCM|DGNL_HN|DGTD_BK)?$", message = "Mục tiêu thi không hợp lệ")
        String targetExam
) {
}

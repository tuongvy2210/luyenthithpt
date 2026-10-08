package com.dolthpt.dto;

import com.dolthpt.entity.Gender;
import com.dolthpt.entity.Role;
import com.dolthpt.entity.User;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record UserResponse(
        Long id,
        String email,
        String phone,
        String fullName,
        String avatarUrl,
        LocalDate birthDate,
        Gender gender,
        Integer grade,
        String school,
        String province,
        String targetExam,
        Role role,
        LocalDateTime createdAt
) {
    public static UserResponse from(User u) {
        return new UserResponse(
                u.getId(), u.getEmail(), u.getPhone(), u.getFullName(), u.getAvatarUrl(),
                u.getBirthDate(), u.getGender(), u.getGrade(), u.getSchool(), u.getProvince(),
                u.getTargetExam(), u.getRole(), u.getCreatedAt());
    }
}

package com.dolthpt.service;

import com.dolthpt.dto.ChangePasswordRequest;
import com.dolthpt.dto.UpdateProfileRequest;
import com.dolthpt.dto.UserResponse;
import com.dolthpt.entity.User;
import com.dolthpt.exception.AppException;
import com.dolthpt.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final FileStorageService fileStorageService;

    public UserResponse getProfile(Long userId) {
        return UserResponse.from(findUser(userId));
    }

    @Transactional
    public UserResponse updateProfile(Long userId, UpdateProfileRequest req) {
        User user = findUser(userId);

        String phone = blankToNull(req.phone());
        if (phone != null && userRepository.existsByPhoneAndIdNot(phone, userId)) {
            throw new AppException(HttpStatus.CONFLICT, "Số điện thoại đã được sử dụng");
        }

        user.setFullName(req.fullName().trim());
        user.setPhone(phone);
        user.setBirthDate(req.birthDate());
        user.setGender(req.gender());
        user.setGrade(req.grade());
        user.setSchool(blankToNull(req.school()));
        user.setProvince(blankToNull(req.province()));
        user.setTargetExam(blankToNull(req.targetExam()));

        return UserResponse.from(userRepository.save(user));
    }

    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest req) {
        User user = findUser(userId);
        if (!passwordEncoder.matches(req.currentPassword(), user.getPassword())) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Mật khẩu hiện tại không chính xác");
        }
        if (req.currentPassword().equals(req.newPassword())) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Mật khẩu mới phải khác mật khẩu hiện tại");
        }
        user.setPassword(passwordEncoder.encode(req.newPassword()));
        userRepository.save(user);
    }

    @Transactional
    public UserResponse updateAvatar(Long userId, MultipartFile file) {
        User user = findUser(userId);
        String oldAvatar = user.getAvatarUrl();
        user.setAvatarUrl(fileStorageService.storeAvatar(file));
        userRepository.save(user);
        fileStorageService.delete(oldAvatar);
        return UserResponse.from(user);
    }

    private User findUser(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy người dùng"));
    }

    private static String blankToNull(String s) {
        return StringUtils.hasText(s) ? s.trim() : null;
    }
}

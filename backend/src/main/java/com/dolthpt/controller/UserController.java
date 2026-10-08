package com.dolthpt.controller;

import com.dolthpt.dto.ChangePasswordRequest;
import com.dolthpt.dto.MessageResponse;
import com.dolthpt.dto.UpdateProfileRequest;
import com.dolthpt.dto.UserResponse;
import com.dolthpt.security.AuthUser;
import com.dolthpt.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/users/me")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @GetMapping
    public UserResponse getProfile(@AuthenticationPrincipal AuthUser authUser) {
        return userService.getProfile(authUser.id());
    }

    @PutMapping
    public UserResponse updateProfile(@AuthenticationPrincipal AuthUser authUser,
                                      @Valid @RequestBody UpdateProfileRequest req) {
        return userService.updateProfile(authUser.id(), req);
    }

    @PutMapping("/password")
    public MessageResponse changePassword(@AuthenticationPrincipal AuthUser authUser,
                                          @Valid @RequestBody ChangePasswordRequest req) {
        userService.changePassword(authUser.id(), req);
        return new MessageResponse("Đổi mật khẩu thành công");
    }

    @PostMapping(value = "/avatar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public UserResponse uploadAvatar(@AuthenticationPrincipal AuthUser authUser,
                                     @RequestParam("file") MultipartFile file) {
        return userService.updateAvatar(authUser.id(), file);
    }
}

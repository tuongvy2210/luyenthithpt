package com.dolthpt;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class AuthFlowTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper objectMapper;

    private String register(String email, String phone) throws Exception {
        String body = """
                {"fullName":"Nguyễn Văn A","email":"%s","phone":"%s","password":"123456","grade":12}
                """.formatted(email, phone);
        String res = mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.email").value(email))
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(res).get("accessToken").asText();
    }

    @Test
    void fullFlow_registerLoginProfileLogout() throws Exception {
        register("a@gmail.com", "0912345678");

        // Dang nhap bang so dien thoai
        String res = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identifier\":\"0912345678\",\"password\":\"123456\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        JsonNode json = objectMapper.readTree(res);
        String bearer = "Bearer " + json.get("accessToken").asText();

        mvc.perform(get("/api/auth/me").header("Authorization", bearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Nguyễn Văn A"));

        mvc.perform(put("/api/users/me").header("Authorization", bearer).contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"fullName":"Trần Thị B","school":"THPT Lê Quý Đôn","grade":11,
                                 "gender":"FEMALE","birthDate":"2008-05-20","targetExam":"DGNL_HCM"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Trần Thị B"))
                .andExpect(jsonPath("$.targetExam").value("DGNL_HCM"));

        mvc.perform(multipart("/api/users/me/avatar")
                        .file(new MockMultipartFile("file", "a.png", "image/png", new byte[]{1, 2, 3}))
                        .header("Authorization", bearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.avatarUrl").isNotEmpty());

        mvc.perform(put("/api/users/me/password").header("Authorization", bearer).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"sai\",\"newPassword\":\"abcdef\"}"))
                .andExpect(status().isBadRequest());

        mvc.perform(post("/api/auth/logout").header("Authorization", bearer))
                .andExpect(status().isOk());

        // Token da dang xuat khong dung duoc nua
        mvc.perform(get("/api/auth/me").header("Authorization", bearer))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void register_duplicateEmail_returns409() throws Exception {
        register("dup@gmail.com", "0987654321");
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"X\",\"email\":\"DUP@gmail.com\",\"password\":\"123456\"}"))
                .andExpect(status().isConflict());
    }

    @Test
    void register_invalidData_returnsFieldErrors() throws Exception {
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"\",\"email\":\"abc\",\"password\":\"1\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.email").exists())
                .andExpect(jsonPath("$.errors.password").exists());
    }

    @Test
    void login_wrongPassword_returns401() throws Exception {
        register("c@gmail.com", "0901234567");
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identifier\":\"c@gmail.com\",\"password\":\"wrong\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void protectedEndpoint_withoutToken_returns401() throws Exception {
        mvc.perform(get("/api/users/me")).andExpect(status().isUnauthorized());
    }
}

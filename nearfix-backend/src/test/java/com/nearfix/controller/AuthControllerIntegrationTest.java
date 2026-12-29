package com.nearfix.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void signupRejectsInvalidPhoneWithFieldErrors() throws Exception {
        String payload = """
                {
                  "name": "Test User",
                  "phone": "123",
                  "email": "bad-email",
                  "password": "123"
                }
                """;

        mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.phone").exists())
                .andExpect(jsonPath("$.fieldErrors.email").exists())
                .andExpect(jsonPath("$.fieldErrors.password").exists());
    }

    @Test
    void fullAuthFlowSignupOtpLoginAndUserProfileWorks() throws Exception {
        String signupPayload = """
                {
                  "name": "Riya Kapoor",
                  "phone": "9811122233",
                  "email": "riya@nearfix.test",
                  "password": "Password1"
                }
                """;

        mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(signupPayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.otpSent").value(true));

        String wrongOtpPayload = """
                {
                  "phone": "9811122233",
                  "otp": "999999"
                }
                """;

        mockMvc.perform(post("/api/auth/verify-otp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(wrongOtpPayload))
                .andExpect(status().isBadRequest());

        String validOtpPayload = """
                {
                  "phone": "9811122233",
                  "otp": "123456"
                }
                """;

        MvcResult verifyResult = mockMvc.perform(post("/api/auth/verify-otp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validOtpPayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.phone").value("9811122233"))
                .andExpect(jsonPath("$.user.phoneVerified").value(true))
                .andExpect(jsonPath("$.user.passwordHash").doesNotExist())
                .andReturn();

        JsonNode verifyJson = objectMapper.readTree(verifyResult.getResponse().getContentAsString());
        String token = verifyJson.get("token").asText();
        assertThat(token).isNotBlank();

        mockMvc.perform(get("/api/users/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Riya Kapoor"))
                .andExpect(jsonPath("$.email").value("riya@nearfix.test"));

        String updateProfilePayload = """
                {
                  "name": "Riya Sharma",
                  "avatarColor": "#0D9488"
                }
                """;

        mockMvc.perform(put("/api/users/me")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(updateProfilePayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Riya Sharma"))
                .andExpect(jsonPath("$.avatarColor").value("#0D9488"));

        String changePwdPayload = """
                {
                  "currentPassword": "Password1",
                  "newPassword": "NewPassword2"
                }
                """;

        mockMvc.perform(put("/api/users/me/password")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(changePwdPayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").exists());

        String loginPayload = """
                {
                  "identifier": "riya@nearfix.test",
                  "password": "NewPassword2"
                }
                """;

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginPayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.name").value("Riya Sharma"));
    }
}

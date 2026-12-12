package com.truckconnect.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class AuthDtos {
    private AuthDtos() {}

    public record LoginRequest(
        @NotBlank(message = "Enter your email or mobile number") String identifier,
        @NotBlank(message = "Enter your password") String password) {}

    public record RegisterRequest(
        @Pattern(regexp = "customer|driver|owner", message = "Choose customer, driver or owner") String role,
        @NotBlank @Size(min = 2, max = 120, message = "Enter your full name") String fullName,
        @Pattern(regexp = "^[6-9]\\d{9}$", message = "Enter a valid 10-digit mobile number") String mobile,
        @NotBlank @Email(message = "Enter a valid email address") String email,
        @NotBlank(message = "Select your city") String city,
        @NotBlank(message = "This field is required") String extra,
        @Size(min = 8, max = 72, message = "Use at least 8 characters")
        @Pattern(regexp = "^(?=.*[A-Z])(?=.*\\d).*$", message = "Include an uppercase letter and a number") String password) {}

    public record UserDto(Long id, String name, String email, String mobile, String role, String city) {}

    public record AuthResponse(String token, UserDto user) {}
}

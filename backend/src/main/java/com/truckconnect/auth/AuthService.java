package com.truckconnect.auth;

import com.truckconnect.auth.AuthDtos.*;
import com.truckconnect.common.ApiException;
import com.truckconnect.geo.CityDirectory;
import com.truckconnect.kyc.KycService;
import com.truckconnect.security.AuthUser;
import com.truckconnect.security.JwtService;
import com.truckconnect.user.Role;
import com.truckconnect.user.User;
import com.truckconnect.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {
    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final KycService kyc;

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest req) {
        String id = req.identifier().trim();
        User user = (id.contains("@") ? users.findByEmailIgnoreCase(id) : users.findByMobile(id))
            .filter(u -> encoder.matches(req.password(), u.getPasswordHash()))
            .orElseThrow(() -> ApiException.unauthorized("Email or password is incorrect."));
        return new AuthResponse(jwt.issue(user), toDto(user));
    }

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        if (!CityDirectory.exists(req.city())) throw ApiException.badRequest("We don’t serve that city yet.");
        if (users.existsByEmailIgnoreCase(req.email())) throw ApiException.conflict("An account with this email already exists.");
        if (users.existsByMobile(req.mobile())) throw ApiException.conflict("An account with this mobile number already exists.");

        Role role = Role.valueOf(req.role().toUpperCase());
        User u = new User();
        u.setFullName(req.fullName().trim());
        u.setEmail(req.email().trim().toLowerCase());
        u.setMobile(req.mobile());
        u.setPasswordHash(encoder.encode(req.password()));
        u.setRole(role);
        u.setCity(req.city());
        switch (role) {
            case CUSTOMER -> u.setPreferredGoods(req.extra());
            case DRIVER -> u.setDriverTruckCategory(req.extra());
            case OWNER -> u.setCompanyName(req.extra());
            default -> throw ApiException.badRequest("Unsupported role.");
        }
        users.save(u);
        if (role == Role.DRIVER) kyc.createEmptyChecklist(u);
        return new AuthResponse(jwt.issue(u), toDto(u));
    }

    @Transactional(readOnly = true)
    public UserDto me(AuthUser caller) {
        return users.findById(caller.id()).map(this::toDto)
            .orElseThrow(() -> ApiException.unauthorized("Your session is no longer valid."));
    }

    private UserDto toDto(User u) {
        return new UserDto(u.getId(), u.getFullName(), u.getEmail(), u.getMobile(), u.getRole().name().toLowerCase(), u.getCity());
    }
}

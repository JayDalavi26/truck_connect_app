package com.truckconnect.user;

import lombok.RequiredArgsConstructor;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Seed rows ship with {noop} passwords; replace them with BCrypt hashes on first startup. */
@Component
@RequiredArgsConstructor
public class DemoPasswordUpgrader implements ApplicationRunner {
    private static final String NOOP = "{noop}";
    private final UserRepository users;
    private final PasswordEncoder encoder;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        users.findAll().stream()
            .filter(u -> u.getPasswordHash().startsWith(NOOP))
            .forEach(u -> u.setPasswordHash(encoder.encode(u.getPasswordHash().substring(NOOP.length()))));
    }
}

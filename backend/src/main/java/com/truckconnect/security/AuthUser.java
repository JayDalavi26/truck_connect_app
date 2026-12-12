package com.truckconnect.security;

import com.truckconnect.user.Role;

/** The authenticated caller, taken from the verified JWT. */
public record AuthUser(Long id, String email, Role role) {}

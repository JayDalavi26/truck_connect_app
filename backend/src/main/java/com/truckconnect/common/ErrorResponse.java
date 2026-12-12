package com.truckconnect.common;

import java.util.Map;

public record ErrorResponse(String message, Map<String, String> fieldErrors) {}

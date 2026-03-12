package com.ollmark.ollmarktemplatemicroservice.dto;

import java.util.Map;

public record EvaluateResponse(
        Map<String, Object> results,
        Map<String, String> errors
) {}

package com.ollmark.ollmarktemplatemicroservice.dto;

import java.util.List;
import java.util.Map;

public record EvaluateRequest(
        List<String> expressions,
        Map<String, Object> context
) {}

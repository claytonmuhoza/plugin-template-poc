package com.ollmark.ollmarktemplatemicroservice.dto;

public record SearchResultDto(
        String id,
        String label,
        Object payload
) {}
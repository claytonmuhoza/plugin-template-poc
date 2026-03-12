package com.ollmark.ollmarktemplatemicroservice.controller;

import com.ollmark.ollmarktemplatemicroservice.dto.SearchResultDto;
import com.ollmark.ollmarktemplatemicroservice.service.OllcaMockService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/ollca")
public class OllcaController {
    private final OllcaMockService service;

    public OllcaController(OllcaMockService service) {
        this.service = service;
    }

    @GetMapping("/{type}/search")
    public List<SearchResultDto> search(@PathVariable String type, @RequestParam(required = false) String query) {
        return service.search(type, query);
    }
}

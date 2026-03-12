package com.ollmark.ollmarktemplatemicroservice.service;

import com.ollmark.ollmarktemplatemicroservice.dto.SearchResultDto;
import org.springframework.stereotype.Service;

import java.util.*;
@Service
public class OllcaMockService {
    private  String label = "label";
    private final Map<String, List<SearchResultDto>> db = Map.of(

            "marketplace", List.of(
                    new SearchResultDto("mkt_1", "Marketplace Alpha", Map.of("id", "mkt_1", label, "Marketplace Alpha", "country", "FR")),
                    new SearchResultDto("mkt_2", "Marketplace Beta", Map.of("id", "mkt_2", label, "Marketplace Beta", "country", "BE"))
            ),
            "boutique", List.of(
                    new SearchResultDto("shop_1", "Boutique Rouen Centre", Map.of("id", "shop_1", label, "Boutique Rouen Centre", "city", "Rouen")),
                    new SearchResultDto("shop_2", "Boutique Paris Opéra", Map.of("id", "shop_2", label, "Boutique Paris Opéra", "city", "Paris"))
            ),
            "produit", List.of(
                    new SearchResultDto("prd_1", "Sandwich au thon", Map.of("id", "prd_1", label, "Sandwich au thon E", "name", "Sandwich au thon", "price", 3.3)),
                    new SearchResultDto("prd_2", "Compote de pommes", Map.of("id", "prd_2", label, "Compote de pommes sucre allégé", "name", "Compote de pommes", "price", 0.6))
            )
    );

    public List<SearchResultDto> search(String type, String query) {
        var list = db.getOrDefault(type, List.of());
        var q = query == null ? "" : query.toLowerCase(Locale.ROOT);

        return list.stream()
                .filter(r -> r.label().toLowerCase(Locale.ROOT).contains(q))
                .limit(20)
                .toList();
    }

    public Optional<SearchResultDto> getById(String type, String id) {
        return db.getOrDefault(type, List.of()).stream()
                .filter(x -> Objects.equals(x.id(), id))
                .findFirst();
    }
}

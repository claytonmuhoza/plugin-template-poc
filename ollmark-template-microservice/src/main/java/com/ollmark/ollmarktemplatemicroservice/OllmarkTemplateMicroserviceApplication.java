package com.ollmark.ollmarktemplatemicroservice;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@SpringBootApplication
public class OllmarkTemplateMicroserviceApplication {

    public static void main(String[] args) {
        SpringApplication.run(OllmarkTemplateMicroserviceApplication.class, args);
    }
    @Bean
    public WebMvcConfigurer corsConfigurer() {
        return new WebMvcConfigurer() {
            @Override
            public void addCorsMappings(CorsRegistry registry) {
                registry.addMapping("/**") // Applique à toutes les routes
                        .allowedOrigins("http://localhost:4200", "http://localhost:9001") // Autorise Angular
                        .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS") // Autorise ces méthodes
                        .allowedHeaders("*") // Autorise tous les headers
                        .allowCredentials(true); // Autorise l'envoi de cookies/tokens si besoin
            }
        };
    }
}

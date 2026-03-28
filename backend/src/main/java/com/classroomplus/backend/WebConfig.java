package com.classroomplus.backend;

import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.Resource;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.resource.PathResourceResolver;
import java.io.IOException;

/**
 * Configuration to support Single Page Application (SPA) routing.
 * This ensures that if a user refreshes the page on a React route (like /dashboard),
 * Spring Boot serves the frontend's index.html instead of a 404 error.
 */
@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/**")
                .addResourceLocations("classpath:/static/")
                .resourceChain(true)
                .addResolver(new PathResourceResolver() {
                    @Override
                    protected Resource getResource(String resourcePath, Resource location) throws IOException {
                        Resource requestedResource = location.createRelative(resourcePath);

                        // If the resource exists (it's a real file like .js, .css, or an image), return it.
                        // Otherwise, return index.html to let React Router handle the route.
                        return (requestedResource.exists() && requestedResource.isReadable()) ? requestedResource
                                : location.createRelative("index.html");
                    }
                });
    }
}

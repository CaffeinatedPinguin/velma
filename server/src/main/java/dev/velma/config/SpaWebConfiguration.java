package dev.velma.config;

import java.io.IOException;
import org.jspecify.annotations.Nullable;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.Resource;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.resource.PathResourceResolver;

/**
 * Serves the built frontend from {@code classpath:/static/} and falls back to {@code index.html}
 * for client-side routes. API paths keep their own mappings, and a path that escapes the static
 * directory is never resolved. Management endpoints are handled before this handler, so
 * {@code /healthz} keeps its JSON answer and the remaining management paths fall through to the
 * SPA like any other client route.
 */
@Configuration(proxyBeanMethods = false)
class SpaWebConfiguration implements WebMvcConfigurer {

    private static final String STATIC_LOCATION = "classpath:/static/";
    private static final String INDEX = "index.html";
    private static final String API_PREFIX = "api/";
    private static final String PARENT_SEGMENT = "..";

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/**")
                .addResourceLocations(STATIC_LOCATION)
                // The application keeps no resource cache; static assets belong to the web server.
                .resourceChain(false)
                .addResolver(new SpaResourceResolver());
    }

    private static final class SpaResourceResolver extends PathResourceResolver {

        @Override
        protected @Nullable Resource getResource(String resourcePath, Resource location) throws IOException {
            if (isSpaRoute(resourcePath)) {
                Resource resource = super.getResource(resourcePath, location);
                return resource != null ? resource : location.createRelative(INDEX);
            }
            return super.getResource(resourcePath, location);
        }

        private static boolean isSpaRoute(String resourcePath) {
            return !resourcePath.startsWith(API_PREFIX) && !resourcePath.contains(PARENT_SEGMENT);
        }
    }
}

package dev.velma.identity.web;

import dev.velma.identity.profile.Language;
import dev.velma.web.RequestLanguage;
import dev.velma.web.RequestLanguageResolver;
import java.util.List;
import org.jspecify.annotations.Nullable;
import org.springframework.core.MethodParameter;
import org.springframework.stereotype.Component;
import org.springframework.web.bind.support.WebDataBinderFactory;
import org.springframework.web.context.request.NativeWebRequest;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.method.support.ModelAndViewContainer;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Resolves the request language as a method argument, so no controller reads the
 * {@code Accept-Language} header itself. The argument type is a product enum, never part of the
 * wire contract, and the controller parameter is hidden from the generated operation.
 */
@Component
final class LanguageArgumentResolver implements HandlerMethodArgumentResolver, WebMvcConfigurer {

    @Override
    public boolean supportsParameter(MethodParameter parameter) {
        return parameter.getParameterType() == Language.class;
    }

    @Override
    public @Nullable Language resolveArgument(
            MethodParameter parameter,
            @Nullable ModelAndViewContainer mavContainer,
            NativeWebRequest request,
            @Nullable WebDataBinderFactory binderFactory) {
        RequestLanguage requestLanguage = RequestLanguageResolver.of(request);
        return Language.fromAcceptLanguage(requestLanguage.header());
    }

    @Override
    public void addArgumentResolvers(List<HandlerMethodArgumentResolver> resolvers) {
        resolvers.add(this);
    }
}

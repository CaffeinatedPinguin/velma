package dev.velma.web;

import java.security.Principal;
import java.util.UUID;
import java.util.regex.Pattern;
import org.jspecify.annotations.Nullable;
import org.springframework.core.MethodParameter;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;
import org.springframework.web.bind.support.WebDataBinderFactory;
import org.springframework.web.context.request.NativeWebRequest;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.method.support.ModelAndViewContainer;

/** Resolves the authenticated caller argument from the session principal name. */
@Component
final class WebActors implements HandlerMethodArgumentResolver {

    private static final Pattern PERSON_ID =
            Pattern.compile("[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}");

    @Override
    public boolean supportsParameter(MethodParameter parameter) {
        return parameter.getParameterType() == CurrentUser.class;
    }

    @Override
    public @Nullable Object resolveArgument(
            MethodParameter parameter,
            @Nullable ModelAndViewContainer mavContainer,
            NativeWebRequest request,
            @Nullable WebDataBinderFactory binderFactory) {
        UUID personId = personIdOf(request.getUserPrincipal());
        if (personId == null) {
            throw new ApiException(CommonError.UNAUTHENTICATED);
        }

        return new CurrentUser(personId);
    }

    /** The person id is the authentication name; anonymous, absent or non-UUID names are rejected. */
    private static @Nullable UUID personIdOf(@Nullable Principal principal) {
        if (principal instanceof Authentication authentication && isPersonId(authentication)) {
            return UUID.fromString(authentication.getName());
        }

        return null;
    }

    private static boolean isPersonId(Authentication authentication) {
        boolean anonymous = authentication instanceof AnonymousAuthenticationToken;
        return !anonymous && PERSON_ID.matcher(authentication.getName()).matches();
    }
}

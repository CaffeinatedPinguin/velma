package dev.velma.identity.web;

import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.identity.profile.Language;
import java.lang.reflect.Method;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.core.MethodParameter;
import org.springframework.http.HttpHeaders;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletWebRequest;

class LanguageArgumentResolverTest {

    private final LanguageArgumentResolver resolver = new LanguageArgumentResolver();

    @AfterEach
    void clearRequest() {
        RequestContextHolder.resetRequestAttributes();
    }

    @Test
    void resolvesTheSupportedLanguageOfTheRequestBeingServed() throws Exception {
        // given
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader(HttpHeaders.ACCEPT_LANGUAGE, "en-US,en;q=0.9");
        ServletWebRequest webRequest = new ServletWebRequest(request);
        RequestContextHolder.setRequestAttributes(webRequest);
        MethodParameter parameter = parameter(Language.class);

        // when
        boolean supports = resolver.supportsParameter(parameter);
        Language resolved = resolver.resolveArgument(parameter, null, webRequest, null);

        // then
        assertThat(supports).isTrue();
        assertThat(resolved).isEqualTo(Language.EN);
    }

    @Test
    void resolvesNoLanguageForARequestWithoutTheHeader() throws Exception {
        // given
        ServletWebRequest webRequest = new ServletWebRequest(new MockHttpServletRequest());

        // when
        Language resolved = resolver.resolveArgument(parameter(Language.class), null, webRequest, null);

        // then
        assertThat(resolved).isNull();
    }

    @Test
    void supportsOnlyTheLanguageArgument() throws Exception {
        // when
        boolean supported = resolver.supportsParameter(parameter(Language.class));
        boolean other = resolver.supportsParameter(parameter(String.class));

        // then
        assertThat(supported).isTrue();
        assertThat(other).isFalse();
    }

    private static MethodParameter parameter(Class<?> type) throws NoSuchMethodException {
        Method method = LanguageArgumentResolverTest.class.getDeclaredMethod("takes", type);
        return new MethodParameter(method, 0);
    }

    @SuppressWarnings("unused")
    private static void takes(Language language) {}

    @SuppressWarnings("unused")
    private static void takes(String value) {}
}

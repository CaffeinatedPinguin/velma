package dev.velma.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowable;

import java.lang.reflect.Method;
import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.Test;
import org.springframework.core.MethodParameter;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.web.context.request.ServletWebRequest;

class WebActorsTest {

    private final WebActors actors = new WebActors();

    @Test
    void aRequestWithoutAuthenticationIsUnauthenticated() throws Exception {
        // when
        Throwable failure = catchThrowable(() -> resolve(new MockHttpServletRequest()));

        // then
        assertUnauthenticated(failure);
    }

    @Test
    void anAnonymousAuthenticationIsUnauthenticated() throws Exception {
        // given
        MockHttpServletRequest request = new MockHttpServletRequest();
        Authentication anonymous = new AnonymousAuthenticationToken(
                "key", "anonymousUser", List.of(new SimpleGrantedAuthority("ROLE_ANONYMOUS")));

        request.setUserPrincipal(anonymous);

        // when
        Throwable failure = catchThrowable(() -> resolve(request));

        // then
        assertUnauthenticated(failure);
    }

    @Test
    void aNameThatIsNotAUuidIsUnauthenticated() throws Exception {
        // given
        MockHttpServletRequest request = requestWithName("not-a-uuid");

        // when
        Throwable failure = catchThrowable(() -> resolve(request));

        // then
        assertUnauthenticated(failure);
    }

    @Test
    void aUuidNameResolvesTheCurrentUser() throws Exception {
        // given
        UUID personId = UUID.randomUUID();
        MockHttpServletRequest request = requestWithName(personId.toString());

        // when
        @Nullable Object resolved = resolve(request);

        // then
        assertThat(resolved).isEqualTo(new CurrentUser(personId));
    }

    private @Nullable Object resolve(MockHttpServletRequest request) throws Exception {
        ServletWebRequest webRequest = new ServletWebRequest(request);
        return actors.resolveArgument(parameter(), null, webRequest, null);
    }

    private static void assertUnauthenticated(Throwable failure) {
        assertThat(failure)
                .isInstanceOfSatisfying(
                        ApiException.class,
                        exception -> assertThat(exception.getErrorCode()).isEqualTo(CommonError.UNAUTHENTICATED));
    }

    private static MockHttpServletRequest requestWithName(String name) {
        MockHttpServletRequest request = new MockHttpServletRequest();
        UsernamePasswordAuthenticationToken principal =
                UsernamePasswordAuthenticationToken.authenticated(name, "n/a", List.of());

        request.setUserPrincipal(principal);
        return request;
    }

    private static MethodParameter parameter() throws NoSuchMethodException {
        Method method = WebActorsTest.class.getDeclaredMethod("takesCurrentUser", CurrentUser.class);
        return new MethodParameter(method, 0);
    }

    @SuppressWarnings("unused")
    private static void takesCurrentUser(CurrentUser user) {}
}

package dev.velma.web;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletWebRequest;

class RequestLanguageResolverTest {

    @AfterEach
    void clearRequest() {
        RequestContextHolder.resetRequestAttributes();
    }

    @Test
    void readsTheHeaderOfTheGivenRequest() {
        // given
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader(HttpHeaders.ACCEPT_LANGUAGE, "en-US,en;q=0.9");

        // when
        RequestLanguage language = RequestLanguageResolver.of(new ServletWebRequest(request));

        // then
        assertThat(language).isEqualTo(new RequestLanguage("en-US,en;q=0.9"));
    }

    @Test
    void readsTheHeaderOfTheRequestBeingServed() {
        // given
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader(HttpHeaders.ACCEPT_LANGUAGE, "pl");
        RequestContextHolder.setRequestAttributes(new ServletWebRequest(request));

        // when
        RequestLanguage language = RequestLanguageResolver.current();

        // then
        assertThat(language).isEqualTo(new RequestLanguage("pl"));
    }

    @Test
    void readsNoHeaderOutsideARequest() {
        // when
        RequestLanguage language = RequestLanguageResolver.current();

        // then
        RequestLanguage expected = new RequestLanguage(null);
        assertThat(language).isEqualTo(expected);
    }
}

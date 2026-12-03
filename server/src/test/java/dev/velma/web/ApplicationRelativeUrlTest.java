package dev.velma.web;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.stream.Stream;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;

class ApplicationRelativeUrlTest {

    @ParameterizedTest(name = "[{index}] isSafe(\"{0}\") == {1}")
    @MethodSource("cases")
    void appliesTheSingleApplicationRelativeUrlRule(String value, boolean safe) {
        assertThat(ApplicationRelativeUrl.isSafe(value)).isEqualTo(safe);
    }

    private static Stream<Arguments> cases() {
        return Stream.of(
                Arguments.of("", false),
                Arguments.of("notes", false),
                Arguments.of(" /notes", false),
                Arguments.of("//evil.example", false),
                Arguments.of("///evil.example", false),
                Arguments.of("/\\evil.example", false),
                Arguments.of("\\\\evil.example", false),
                Arguments.of("https://evil.example", false),
                Arguments.of("javascript:alert(1)", false),
                Arguments.of("/\t/evil.example", false),
                Arguments.of("/notes\r\nx", false),
                Arguments.of("/", true),
                Arguments.of("/notes", true),
                Arguments.of("/notes?x=1", true),
                Arguments.of("/notes#details", true),
                Arguments.of("/a//b", true),
                Arguments.of("/%2F%2Fevil.example", true),
                Arguments.of("/search?q=za%C5%BC", true));
    }
}

package dev.velma.web;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class LikePatternTest {

    @Test
    void wrapsPlainTextWithPercentSigns() {
        // when
        String pattern = LikePattern.contains("abc");

        // then
        assertThat(pattern).isEqualTo("%abc%");
    }

    @Test
    void escapesBackslashPercentAndUnderscore() {
        // when
        String pattern = LikePattern.contains("a%b_c\\d'e");

        // then
        assertThat(pattern).isEqualTo("%a\\%b\\_c\\\\d'e%");
    }
}

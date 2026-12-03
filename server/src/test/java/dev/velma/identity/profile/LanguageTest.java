package dev.velma.identity.profile;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class LanguageTest {

    @Test
    void theHighestWeightedSupportedLanguageOfTheHeaderWins() {
        // when
        Language weighted = Language.fromAcceptLanguage("de;q=0.9, en-GB;q=0.8, pl;q=0.5");
        Language ordered = Language.fromAcceptLanguage("pl-PL,pl;q=0.9,en;q=0.8");

        // then
        assertThat(weighted).isEqualTo(Language.EN);
        assertThat(ordered).isEqualTo(Language.PL);
    }

    @Test
    void aMissingMalformedOrUnsupportedHeaderHasNoLanguage() {
        // when
        Language missing = Language.fromAcceptLanguage(null);
        Language blank = Language.fromAcceptLanguage(" ");
        Language unsupported = Language.fromAcceptLanguage("de, fr;q=0.5");
        Language malformed = Language.fromAcceptLanguage("en;q=high");

        // then
        assertThat(missing).isNull();
        assertThat(blank).isNull();
        assertThat(unsupported).isNull();
        assertThat(malformed).isNull();
    }
}

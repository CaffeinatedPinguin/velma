package dev.velma.payments.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class ReminderOverrideTest {

    @Test
    void customCarriesDaysWithinTheRangeIncludingZero() {
        // given
        var zero = new ReminderOverride(ReminderMode.CUSTOM, 0);
        var max = new ReminderOverride(ReminderMode.CUSTOM, ReminderOverride.MAX_DAYS);

        // when
        boolean zeroConsistent = zero.isConsistent();
        boolean maxConsistent = max.isConsistent();

        // then
        assertThat(zeroConsistent).isTrue();
        assertThat(maxConsistent).isTrue();
    }

    @Test
    void customOutsideTheRangeOrWithoutDaysCannotBeBuilt() {
        // given
        int over = ReminderOverride.MAX_DAYS + 1;

        // when
        var tooMany = assertThatThrownBy(() -> new ReminderOverride(ReminderMode.CUSTOM, over));
        var negative = assertThatThrownBy(() -> new ReminderOverride(ReminderMode.CUSTOM, -1));
        var missing = assertThatThrownBy(() -> new ReminderOverride(ReminderMode.CUSTOM, null));

        // then
        tooMany.isInstanceOf(IllegalArgumentException.class);
        negative.isInstanceOf(IllegalArgumentException.class);
        missing.isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void inheritAndOffKeepNoDays() {
        // given
        var inherit = ReminderOverride.INHERIT;
        var off = ReminderOverride.OFF;
        var inheritWithDays = new ReminderOverride(ReminderMode.INHERIT, 3);
        var offWithDays = new ReminderOverride(ReminderMode.OFF, 0);

        // when
        boolean inheritConsistent = inherit.isConsistent();
        boolean offConsistent = off.isConsistent();
        boolean inheritWithDaysConsistent = inheritWithDays.isConsistent();
        boolean offWithDaysConsistent = offWithDays.isConsistent();

        // then
        assertThat(inheritConsistent).isTrue();
        assertThat(offConsistent).isTrue();
        assertThat(inheritWithDaysConsistent).isFalse();
        assertThat(offWithDaysConsistent).isFalse();
    }
}

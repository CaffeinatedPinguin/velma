package dev.velma.payments.domain;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import org.junit.jupiter.api.Test;

class ServiceStatePolicyTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 3, 10);

    @Test
    void aServiceWithoutAnEndDateIsActive() {
        // given
        LocalDate noEnd = null;
        // when
        ServiceState state = ServiceStatePolicy.state(noEnd, TODAY);
        // then
        assertThat(state).isEqualTo(ServiceState.ACTIVE);
    }

    @Test
    void anEndDateInThePastEndsTheService() {
        // given
        LocalDate yesterday = TODAY.minusDays(1);
        // when
        ServiceState state = ServiceStatePolicy.state(yesterday, TODAY);
        // then
        assertThat(state).isEqualTo(ServiceState.ENDED);
    }

    @Test
    void aServiceStaysActiveThroughItsEndDate() {
        // given
        LocalDate tomorrow = TODAY.plusDays(1);
        // when
        ServiceState onTheDay = ServiceStatePolicy.state(TODAY, TODAY);
        // then
        assertThat(onTheDay).isEqualTo(ServiceState.ACTIVE);
        assertThat(ServiceStatePolicy.state(tomorrow, TODAY)).isEqualTo(ServiceState.ACTIVE);
    }

    @Test
    void cancellingTheRenewalNeedsTheEndOfAccess() {
        // given
        LocalDate endOfAccess = LocalDate.of(2026, 9, 1);
        // when
        boolean withDate = ServiceStatePolicy.canCancelRenewal(endOfAccess);
        // then
        assertThat(withDate).isTrue();
        assertThat(ServiceStatePolicy.canCancelRenewal(null)).isFalse();
    }

    @Test
    void theOldServiceEndsOnTheAnchorOfTheNewOne() {
        // given
        LocalDate newAnchor = LocalDate.of(2026, 7, 1);
        // when
        LocalDate cut = ServiceStatePolicy.renewalCut(newAnchor);
        // then
        assertThat(cut).isEqualTo(newAnchor);
        assertThat(ServiceStatePolicy.state(cut, newAnchor)).isEqualTo(ServiceState.ACTIVE);
        LocalDate dayAfter = newAnchor.plusDays(1);
        assertThat(ServiceStatePolicy.state(cut, dayAfter)).isEqualTo(ServiceState.ENDED);
    }

    @Test
    void aRenewedServiceGeneratesUpToTheDayBeforeTheCutBecauseTheCutDayBelongsToTheRenewal() {
        // given
        LocalDate end = LocalDate.of(2026, 3, 10);

        // when
        LocalDate renewed = ServiceStatePolicy.generationEnd(end, true);
        LocalDate notRenewed = ServiceStatePolicy.generationEnd(end, false);

        // then
        assertThat(renewed).isEqualTo(LocalDate.of(2026, 3, 9));
        assertThat(notRenewed).isEqualTo(end);
        assertThat(ServiceStatePolicy.generationEnd(null, true)).isNull();
    }
}

package dev.velma.payments.domain;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.Test;

class SettlePolicyTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 3, 10);

    private static Optional<SettleViolation> paid(@Nullable String amount, @Nullable String requested) {
        BigDecimal value = amount == null ? null : new BigDecimal(amount);
        ManualPayment payment = new ManualPayment(value, requested, null, null);
        return SettlePolicy.check(OccurrenceStatus.EXPECTED, OccurrenceStatus.PAID_MANUAL, payment);
    }

    @Test
    void aManualPaymentNeedsAnAmount() {
        // given
        Optional<SettleViolation> missing = paid(null, "PLN");
        // when
        Optional<SettleViolation> noPayment =
                SettlePolicy.check(OccurrenceStatus.EXPECTED, OccurrenceStatus.PAID_MANUAL, null);
        // then
        assertThat(missing).contains(SettleViolation.AMOUNT_REQUIRED);
        assertThat(noPayment).contains(SettleViolation.AMOUNT_REQUIRED);
    }

    @Test
    void zeroIsAValidAmountAndNegativeIsNot() {
        // given
        Optional<SettleViolation> zero = paid("0", "PLN");
        // when
        Optional<SettleViolation> negative = paid("-0.01", "PLN");
        // then
        assertThat(zero).isEmpty();
        assertThat(paid("0.00", "PLN")).isEmpty();
        assertThat(negative).contains(SettleViolation.AMOUNT_INVALID);
    }

    @Test
    void anAmountMustFitDecimal12x2() {
        // given
        Optional<SettleViolation> threeDecimals = paid("1.234", "PLN");
        // when
        Optional<SettleViolation> trailingZeros = paid("1.500", "PLN");
        // then
        assertThat(threeDecimals).contains(SettleViolation.AMOUNT_INVALID);
        assertThat(trailingZeros).isEmpty();
        assertThat(paid("9999999999.99", "PLN")).isEmpty();
        assertThat(paid("10000000000", "PLN")).contains(SettleViolation.AMOUNT_INVALID);
    }

    @Test
    void theCurrencyIsRequiredFromTheRequestTheOccurrenceOrTheService() {
        // given
        BigDecimal amount = new BigDecimal("10.00");
        // when
        Optional<SettleViolation> none = SettlePolicy.check(
                OccurrenceStatus.EXPECTED, OccurrenceStatus.PAID_MANUAL, new ManualPayment(amount, null, null, null));
        // then
        assertThat(none).contains(SettleViolation.CURRENCY_REQUIRED);
        assertThat(SettlePolicy.check(
                        OccurrenceStatus.EXPECTED,
                        OccurrenceStatus.PAID_MANUAL,
                        new ManualPayment(amount, null, "EUR", null)))
                .isEmpty();
        assertThat(SettlePolicy.check(
                        OccurrenceStatus.EXPECTED,
                        OccurrenceStatus.PAID_MANUAL,
                        new ManualPayment(amount, null, null, "USD")))
                .isEmpty();
        assertThat(paid("1", "pln")).contains(SettleViolation.CURRENCY_REQUIRED);
    }

    @Test
    void theRequestCurrencyWinsOverTheOccurrenceAndTheService() {
        // given
        ManualPayment payment = new ManualPayment(BigDecimal.ONE, "CHF", "EUR", "USD");
        // when
        String currency = payment.resolvedCurrency();
        // then
        assertThat(currency).isEqualTo("CHF");
        assertThat(new ManualPayment(null, null, "EUR", "USD").resolvedCurrency())
                .isEqualTo("EUR");
    }

    @Test
    void skippingNeedsNoMoneyAndAutoSettledIsNeverATarget() {
        // given
        Optional<SettleViolation> skip = SettlePolicy.check(OccurrenceStatus.EXPECTED, OccurrenceStatus.SKIPPED, null);
        // when
        Optional<SettleViolation> auto =
                SettlePolicy.check(OccurrenceStatus.EXPECTED, OccurrenceStatus.AUTO_SETTLED, null);
        // then
        assertThat(skip).isEmpty();
        assertThat(auto).contains(SettleViolation.TARGET_NOT_ALLOWED);
        assertThat(SettlePolicy.check(OccurrenceStatus.EXPECTED, OccurrenceStatus.EXPECTED, null))
                .contains(SettleViolation.TARGET_NOT_ALLOWED);
    }

    @Test
    void anAlreadySettledOccurrenceIsAConflictAfterTheRequestIsValid() {
        // given
        ManualPayment valid = new ManualPayment(BigDecimal.TEN, "PLN", null, null);
        // when
        Optional<SettleViolation> paidAlready =
                SettlePolicy.check(OccurrenceStatus.AUTO_SETTLED, OccurrenceStatus.PAID_MANUAL, valid);
        // then
        assertThat(paidAlready).contains(SettleViolation.ALREADY_SETTLED);
        assertThat(SettlePolicy.check(OccurrenceStatus.PAID_MANUAL, OccurrenceStatus.SKIPPED, null))
                .contains(SettleViolation.ALREADY_SETTLED);
        assertThat(SettlePolicy.check(OccurrenceStatus.SKIPPED, OccurrenceStatus.SKIPPED, null))
                .contains(SettleViolation.ALREADY_SETTLED);
        assertThat(SettlePolicy.check(OccurrenceStatus.AUTO_SETTLED, OccurrenceStatus.PAID_MANUAL, null))
                .contains(SettleViolation.AMOUNT_REQUIRED);
    }

    @Test
    void anOccurrenceAwaitingAnInvoiceCanBeSettled() {
        // given
        ManualPayment valid = new ManualPayment(BigDecimal.TEN, "PLN", null, null);
        // when
        Optional<SettleViolation> result =
                SettlePolicy.check(OccurrenceStatus.AWAITING_INVOICE, OccurrenceStatus.PAID_MANUAL, valid);
        // then
        assertThat(result).isEmpty();
    }

    @Test
    void autoSettlingNeedsExpectedADueDateUpToTodayAndAnAutoService() {
        // given
        LocalDate yesterday = TODAY.minusDays(1);
        // when
        boolean onTheDay = SettlePolicy.canAutoSettle(OccurrenceStatus.EXPECTED, TODAY, true, TODAY);
        // then
        assertThat(onTheDay).isTrue();
        assertThat(SettlePolicy.canAutoSettle(OccurrenceStatus.EXPECTED, yesterday, true, TODAY))
                .isTrue();
        LocalDate tomorrow = TODAY.plusDays(1);
        assertThat(SettlePolicy.canAutoSettle(OccurrenceStatus.EXPECTED, tomorrow, true, TODAY))
                .isFalse();
        assertThat(SettlePolicy.canAutoSettle(OccurrenceStatus.EXPECTED, null, true, TODAY))
                .isFalse();
        assertThat(SettlePolicy.canAutoSettle(OccurrenceStatus.EXPECTED, TODAY, false, TODAY))
                .isFalse();
        assertThat(SettlePolicy.canAutoSettle(OccurrenceStatus.AWAITING_INVOICE, TODAY, true, TODAY))
                .isFalse();
        assertThat(SettlePolicy.canAutoSettle(OccurrenceStatus.PAID_MANUAL, TODAY, true, TODAY))
                .isFalse();
        assertThat(SettlePolicy.canAutoSettle(OccurrenceStatus.SKIPPED, TODAY, true, TODAY))
                .isFalse();
    }

    @Test
    void currencyCodesAreThreeCapitalLetters() {
        // given
        String valid = "PLN";
        // when
        boolean ok = PaymentAmounts.isCurrencyCode(valid);
        // then
        assertThat(ok).isTrue();
        assertThat(PaymentAmounts.isCurrencyCode("PL")).isFalse();
        assertThat(PaymentAmounts.isCurrencyCode("PLNN")).isFalse();
        assertThat(PaymentAmounts.isCurrencyCode("Pln")).isFalse();
        assertThat(PaymentAmounts.isCurrencyCode("P1N")).isFalse();
        assertThat(PaymentAmounts.isCurrencyCode("ŁÓD")).isFalse();
    }

    @Test
    void amountsNormalizeToTwoPlacesWithoutRounding() {
        // given
        BigDecimal amount = new BigDecimal("12.5");
        // when
        BigDecimal normalized = PaymentAmounts.normalize(amount);
        // then
        assertThat(normalized).hasToString("12.50");
        assertThat(PaymentAmounts.round(new BigDecimal("0.125"))).hasToString("0.13");
    }
}

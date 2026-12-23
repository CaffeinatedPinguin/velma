package dev.velma.payments;

import dev.velma.identity.PersonId;
import dev.velma.payments.internal.PaymentSettingsStore;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/** The public payment reminder settings of one person. */
@Slf4j
@Service
@RequiredArgsConstructor
public class PaymentSettingsService {

    private final PaymentSettingsStore store;

    /** The person's settings, or the defaults (everything off) when none were ever saved; never writes. */
    public PaymentSettings get(PersonId person) {
        return store.find(person).orElseGet(PaymentSettings::defaults);
    }

    /** Stores the whole set of settings at once; the first call creates the person's row. */
    public PaymentSettings save(PersonId person, PaymentSettings settings) {
        PaymentSettings saved = store.save(person, settings);
        log.info("Saved the payment reminder settings of person {}.", person.value());

        return saved;
    }
}

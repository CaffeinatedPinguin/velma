package dev.velma.payments;

import dev.velma.identity.PersonId;
import dev.velma.payments.domain.ReminderMode;
import dev.velma.payments.domain.ReminderOverride;
import dev.velma.payments.internal.PaymentMethodStore;
import dev.velma.web.ApiException;
import dev.velma.web.PageQuery;
import dev.velma.web.PageResponse;
import java.util.Optional;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Service;

/** The public payment methods of one person: CRUD with the rules of each kind. */
@Service
@RequiredArgsConstructor
public class PaymentMethodService {

    private static final String NAME_POINTER = "/name";

    private static final String SINGLE_USE_POINTER = "/singleUse";

    private static final String LAST_FOUR_POINTER = "/lastFour";

    private static final String EXPIRY_POINTER = "/expiryMonth";

    private static final String BANK_NAME_POINTER = "/bankName";

    private static final String PAYPAL_EMAIL_POINTER = "/paypalEmail";

    private static final String REMINDER_MODE_POINTER = "/expiryReminderMode";

    private static final String REMINDER_DAYS_POINTER = "/expiryReminderDays";

    private final PaymentMethodStore store;

    /** One page of the person's active or retired methods, sorted case-insensitively by name. */
    public PageResponse<PaymentMethod> list(PersonId person, boolean retired, PageQuery query) {
        Page<PaymentMethod> page = store.page(person, retired, query);
        return new PageResponse<>(
                page.getContent(), page.getNumber(), page.getSize(), page.getTotalElements(), page.getTotalPages());
    }

    /** The method of the person; empty for a missing or another person's method. */
    public Optional<PaymentMethod> find(PersonId person, UUID id) {
        return store.find(person, id);
    }

    /** The method of the person or a not-found error. */
    public PaymentMethod get(PersonId person, UUID id) {
        return find(person, id).orElseThrow(PaymentError.PAYMENT_METHOD_NOT_FOUND::exception);
    }

    public PaymentMethod create(PersonId person, PaymentMethodDraft draft) {
        requireValid(draft);
        return store.create(person, draft);
    }

    /** Replaces the fields of the method; a missing or another person's method is not found. */
    public PaymentMethod update(PersonId person, UUID id, PaymentMethodDraft draft) {
        requireValid(draft);
        return store.update(person, id, draft).orElseThrow(PaymentError.PAYMENT_METHOD_NOT_FOUND::exception);
    }

    /** Removes the method; a missing or another person's method is not found. */
    public void delete(PersonId person, UUID id) {
        if (!store.delete(person, id)) {
            throw PaymentError.PAYMENT_METHOD_NOT_FOUND.exception();
        }
    }

    private static void requireValid(PaymentMethodDraft draft) {
        if (!PaymentLimits.isValidName(draft.name())) {
            throw ApiException.atField(PaymentError.PAYMENT_METHOD_NAME_INVALID, NAME_POINTER);
        }
        PaymentMethodType type = draft.type();
        boolean card = type == PaymentMethodType.CARD;
        rejectUnless(card, draft.singleUse(), SINGLE_USE_POINTER);
        rejectUnless(card, draft.lastFour() != null, LAST_FOUR_POINTER);
        rejectUnless(card, draft.expiry() != null, EXPIRY_POINTER);
        rejectUnless(card, draft.expiryReminder() != null, REMINDER_MODE_POINTER);
        rejectUnless(type == PaymentMethodType.BANK_ACCOUNT, draft.bankName() != null, BANK_NAME_POINTER);
        rejectUnless(type == PaymentMethodType.PAYPAL, draft.paypalEmail() != null, PAYPAL_EMAIL_POINTER);
        ReminderOverride reminder = draft.expiryReminder();
        if (reminder == null) {
            return;
        }
        if (!reminder.isConsistent()) {
            throw ApiException.atField(PaymentError.PAYMENT_REMINDER_OVERRIDE_INVALID, REMINDER_DAYS_POINTER);
        }
        rejectUnless(!draft.singleUse(), reminder.mode() != ReminderMode.INHERIT, REMINDER_MODE_POINTER);
    }

    /** Rejects a field that is present although its owner rule does not allow it. */
    private static void rejectUnless(boolean allowed, boolean present, String pointer) {
        if (present && !allowed) {
            throw ApiException.atField(PaymentError.PAYMENT_METHOD_FIELD_NOT_ALLOWED, pointer);
        }
    }
}

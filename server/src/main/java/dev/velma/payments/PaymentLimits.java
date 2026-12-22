package dev.velma.payments;

/** The limits of the payment methods and the payment reminder settings; part of the public contract. */
public final class PaymentLimits {

    public static final int NAME_MIN_LENGTH = 1;

    public static final int NAME_MAX_LENGTH = 120;

    public static final int BANK_NAME_MAX_LENGTH = 120;

    public static final int PAYPAL_EMAIL_MAX_LENGTH = 254;

    /** Exactly four ASCII digits: the only part of a card number the application keeps. */
    public static final String LAST_FOUR_PATTERN = "[0-9]{4}";

    public static final int LAST_FOUR_LENGTH = 4;

    public static final int EXPIRY_MONTH_MIN = 1;

    public static final int EXPIRY_MONTH_MAX = 12;

    public static final int EXPIRY_YEAR_MIN = 2000;

    public static final int EXPIRY_YEAR_MAX = 2999;

    /** The number of days of a reminder: 0 is a valid value and means the day itself. */
    public static final int REMINDER_DAYS_MIN = 0;

    public static final int REMINDER_DAYS_MAX = 365;

    private PaymentLimits() {}

    /** Whether the stored name holds 1-120 characters; one code point is one character. */
    public static boolean isValidName(String name) {
        int length = name.codePointCount(0, name.length());
        return length >= NAME_MIN_LENGTH && length <= NAME_MAX_LENGTH;
    }
}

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

    public static final int TITLE_MAX_LENGTH = 255;

    public static final int DESCRIPTION_MAX_LENGTH = 2000;

    /** The amount is {@code DECIMAL(12,2)}: ten digits before the point and two after it. */
    public static final int AMOUNT_INTEGER_DIGITS = 10;

    public static final int AMOUNT_FRACTION_DIGITS = 2;

    /** The precision of the stored amount column. */
    public static final int AMOUNT_PRECISION = AMOUNT_INTEGER_DIGITS + AMOUNT_FRACTION_DIGITS;

    /** Three capital letters; the ISO 4217 shape of a currency code. */
    public static final String CURRENCY_PATTERN = "[A-Z]{3}";

    public static final int CURRENCY_LENGTH = 3;

    public static final int PROVIDER_URL_MAX_LENGTH = 2048;

    public static final int PROVIDER_LOGIN_MAX_LENGTH = 255;

    public static final int CUSTOMER_NUMBER_MAX_LENGTH = 120;

    public static final int PROVIDER_PHONE_MAX_LENGTH = 50;

    public static final int RECIPIENT_MAX_LENGTH = 255;

    public static final int ACCOUNT_NUMBER_MAX_LENGTH = 64;

    public static final int TRANSFER_TITLE_MAX_LENGTH = 255;

    public static final int NOTE_MAX_LENGTH = 1000;

    public static final int SERVICE_TAGS_MAX = 100;

    /** The largest number of units between two periods; it keeps the period arithmetic far from overflow. */
    public static final int INTERVAL_MAX = 1000;

    /** The years a schedule date may have; a date outside is a typo, not a plan. */
    public static final int DATE_MIN_YEAR = 1900;

    public static final int DATE_MAX_YEAR = 2999;

    private PaymentLimits() {}

    /** Whether the stored title holds 1-255 characters; one code point is one character. */
    public static boolean isValidTitle(String title) {
        int length = title.codePointCount(0, title.length());
        return length >= 1 && length <= TITLE_MAX_LENGTH;
    }

    /** Whether the stored name holds 1-120 characters; one code point is one character. */
    public static boolean isValidName(String name) {
        int length = name.codePointCount(0, name.length());
        return length >= NAME_MIN_LENGTH && length <= NAME_MAX_LENGTH;
    }
}

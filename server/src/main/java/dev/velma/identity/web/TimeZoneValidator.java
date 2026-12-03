package dev.velma.identity.web;

import dev.velma.identity.profile.TimeZoneNames;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import org.jspecify.annotations.Nullable;

/** The validator behind {@link ValidTimeZone}; it is not a constraint on its own. */
final class TimeZoneValidator implements ConstraintValidator<ValidTimeZone, String> {

    @Override
    public boolean isValid(@Nullable String value, ConstraintValidatorContext context) {
        return value == null || TimeZoneNames.isValid(value);
    }
}

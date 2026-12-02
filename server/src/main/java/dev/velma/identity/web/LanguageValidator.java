package dev.velma.identity.web;

import dev.velma.identity.Language;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import org.jspecify.annotations.Nullable;

/** The validator behind {@link ValidLanguage}; it is not a constraint on its own. */
final class LanguageValidator implements ConstraintValidator<ValidLanguage, String> {

    @Override
    public boolean isValid(@Nullable String value, ConstraintValidatorContext context) {
        return value == null || Language.isValid(value);
    }
}

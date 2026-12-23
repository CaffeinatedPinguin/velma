package dev.velma.testsupport;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.classes;

import com.tngtech.archunit.base.DescribedPredicate;
import com.tngtech.archunit.core.domain.JavaAnnotation;
import com.tngtech.archunit.core.domain.JavaClass;
import com.tngtech.archunit.core.domain.JavaModifier;
import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchCondition;
import com.tngtech.archunit.lang.ArchRule;
import com.tngtech.archunit.lang.ConditionEvents;
import com.tngtech.archunit.lang.SimpleConditionEvent;
import java.util.Collection;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.Tag;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;

/**
 * Keeps the integration suite on the shared Spring context. Only the classes below may customise
 * the context, because they need a value or a bean that the whole run cannot share; any other test
 * with its own property source, import or dynamic property source must move its data to the shared
 * test profile.
 *
 * <p>This guard deliberately imports the test classes (no {@code DoNotIncludeTests}), because it
 * inspects the integration tests themselves.
 */
@Tag("guard")
@AnalyzeClasses(packages = "dev.velma")
class IntegrationContextGuardTest {

    /**
     * The contract test generates the docs with springdoc enabled, while the shared test profile
     * keeps them off (OpenApiDisabledTest). One documented exception keeps that need out of the
     * shared context without masking a second context elsewhere.
     */
    private static final Set<String> ALLOWED_CONTEXT_CLASSES = Set.of(
            "dev.velma.web.OpenApiContractTest",
            "dev.velma.security.OidcProviderIntegrationTest",
            "dev.velma.security.FailingAuditWriteIntegrationTest",
            "dev.velma.notifications.PushoverWithoutEncryptionIntegrationTest",
            "dev.velma.tags.TagUsageIntegrationTest",
            "dev.velma.tasks.TaskReminderTransactionIntegrationTest");

    private static final DescribedPredicate<JavaClass> GUARDED_CLASS = DescribedPredicate.describe(
            "is a concrete integration test or a class allowed to customise the context",
            IntegrationContextGuardTest::isGuarded);

    @ArchTest
    static final ArchRule integrationTestsShareOneSpringContextExceptForTheGlobalOnes =
            classes().that(GUARDED_CLASS).should(customiseTheContextOnlyWhenAllowed());

    private static ArchCondition<JavaClass> customiseTheContextOnlyWhenAllowed() {
        return new ArchCondition<>("customise the Spring context only when allowed") {
            @Override
            public void check(JavaClass javaClass, ConditionEvents events) {
                boolean allowed = ALLOWED_CONTEXT_CLASSES.contains(javaClass.getName());
                boolean integrationTest = isIntegrationTest(javaClass);
                boolean ownContext = hasOwnContext(javaClass);
                if (allowed && (!integrationTest || !ownContext)) {
                    String message = javaClass.getName() + " is allowed to customise the context but is not a concrete"
                            + " integration test with its own context; update ALLOWED_CONTEXT_CLASSES.";

                    events.add(SimpleConditionEvent.violated(javaClass, message));
                } else if (integrationTest && ownContext && !allowed) {
                    String message = javaClass.getName() + " customises the Spring context; move its data to the shared"
                            + " test profile or add it to ALLOWED_CONTEXT_CLASSES.";

                    events.add(SimpleConditionEvent.violated(javaClass, message));
                }
            }
        };
    }

    private static boolean isGuarded(JavaClass javaClass) {
        return isIntegrationTest(javaClass) || ALLOWED_CONTEXT_CLASSES.contains(javaClass.getName());
    }

    private static boolean isIntegrationTest(JavaClass javaClass) {
        return javaClass.isAssignableTo(PostgresIntegrationTest.class)
                && !javaClass.getModifiers().contains(JavaModifier.ABSTRACT);
    }

    private static boolean hasOwnContext(JavaClass javaClass) {
        return javaClass.isAnnotatedWith(TestPropertySource.class.getName())
                || javaClass.isAnnotatedWith(Import.class.getName())
                || javaClass.isAnnotatedWith(ActiveProfiles.class.getName())
                || hasSpringBootTestOverrides(javaClass)
                || replacesABean(javaClass)
                || hasNestedConfiguration(javaClass)
                || javaClass.getMethods().stream()
                        .anyMatch(method -> method.isAnnotatedWith(DynamicPropertySource.class.getName()));
    }

    /** A replaced bean changes the cache key of the context, so the class starts one of its own. */
    private static boolean replacesABean(JavaClass javaClass) {
        return javaClass.getFields().stream()
                .anyMatch(field -> field.isAnnotatedWith(MockitoBean.class.getName())
                        || field.isAnnotatedWith(MockitoSpyBean.class.getName()));
    }

    private static boolean hasNestedConfiguration(JavaClass javaClass) {
        String prefix = javaClass.getName() + "$";
        return javaClass.getPackage().getClasses().stream()
                .anyMatch(nested -> nested.getName().startsWith(prefix)
                        && nested.isAnnotatedWith(TestConfiguration.class.getName()));
    }

    private static boolean hasSpringBootTestOverrides(JavaClass javaClass) {
        Optional<JavaAnnotation<JavaClass>> annotation =
                javaClass.tryGetAnnotationOfType(SpringBootTest.class.getName());

        if (annotation.isEmpty()) {
            return false;
        }

        JavaAnnotation<JavaClass> springBootTest = annotation.get();
        return hasValues(springBootTest, "properties")
                || hasValues(springBootTest, "classes")
                || hasValues(springBootTest, "args");
    }

    private static boolean hasValues(JavaAnnotation<?> annotation, String property) {
        Optional<Object> value = annotation.get(property);
        if (value.isEmpty()) {
            return false;
        }

        Object raw = value.get();
        if (raw instanceof Object[] array) {
            return array.length > 0;
        }

        if (raw instanceof Collection<?> collection) {
            return !collection.isEmpty();
        }

        return !(raw instanceof String text) || !text.isEmpty();
    }
}

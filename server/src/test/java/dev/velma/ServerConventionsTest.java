package dev.velma;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.classes;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.methods;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;

import com.tngtech.archunit.base.DescribedPredicate;
import com.tngtech.archunit.core.domain.Dependency;
import com.tngtech.archunit.core.domain.JavaAnnotation;
import com.tngtech.archunit.core.domain.JavaClass;
import com.tngtech.archunit.core.domain.JavaConstructor;
import com.tngtech.archunit.core.domain.JavaField;
import com.tngtech.archunit.core.domain.JavaMember;
import com.tngtech.archunit.core.domain.JavaMethod;
import com.tngtech.archunit.core.domain.JavaMethodCall;
import com.tngtech.archunit.core.domain.JavaModifier;
import com.tngtech.archunit.core.domain.JavaParameter;
import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchCondition;
import com.tngtech.archunit.lang.ArchRule;
import com.tngtech.archunit.lang.ConditionEvents;
import com.tngtech.archunit.lang.SimpleConditionEvent;
import java.util.Collection;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.Tag;

/**
 * Server rules (ADR 0002, ADR 0003, ADR 0006): placement of controllers, operations without
 * headers, errors as codes, ports, data access, Spring beans, configuration properties, API DTOs
 * and the JPA entity boundary.
 */
@Tag("guard")
@AnalyzeClasses(packages = "dev.velma", importOptions = ImportOption.DoNotIncludeTests.class)
class ServerConventionsTest {

    /** The ports ADR 0002 allows with a single production implementation. */
    private static final Set<String> PORTS = Set.of(
            "dev.velma.notifications.NotificationChannel",
            "dev.velma.files.FileStorage",
            "dev.velma.background.BackgroundTask",
            "dev.velma.tags.TagUsage",
            "dev.velma.vault.EncryptedData",
            "dev.velma.security.RateLimiter",
            // Closed set of wire codes, implemented only by enums (ADR 0004).
            "dev.velma.web.ErrorCode");

    private static final String REST_CONTROLLER = "org.springframework.web.bind.annotation.RestController";

    private static final String REQUEST_HEADER = "org.springframework.web.bind.annotation.RequestHeader";

    private static final String HTTP_HEADERS = "org.springframework.http.HttpHeaders";

    private static final String COMPONENT = "org.springframework.stereotype.Component";

    private static final String LOMBOK_GENERATED = "lombok.Generated";

    private static final String REQUEST_MAPPING = "org.springframework.web.bind.annotation.RequestMapping";

    private static final String OPERATION_SUFFIX = "Operation";

    private static final Set<String> INJECTION_QUALIFIERS = Set.of(
            "org.springframework.beans.factory.annotation.Qualifier",
            "org.springframework.beans.factory.annotation.Value");

    private static final String SPRING_DATA_REPOSITORY = "org.springframework.data.repository.Repository";

    private static final String PAGE_QUERY = "dev.velma.web.PageQuery";

    private static final String PAGEABLE = "org.springframework.data.domain.Pageable";

    private static final String SORT = "org.springframework.data.domain.Sort";

    private static final String JAVA_LANG_CLASS = "java.lang.Class";

    private static final String GET_NAME = "getName";

    private static final String GET_SIMPLE_NAME = "getSimpleName";

    private static final String PACKAGE_INFO = "package-info";

    private static final String SPRING_BOOT_APPLICATION =
            "org.springframework.boot.autoconfigure.SpringBootApplication";

    private static final Set<String> TYPE_NAME_METHODS = Set.of(GET_NAME, GET_SIMPLE_NAME);

    /**
     * The wire code of a field error is deliberately the snake_case of the constraint annotation type
     * name (ADR 0004). This is the single place that reads a type name to build a value, not to pick
     * behaviour; every other class name lookup must use instanceof.
     */
    private static final Set<String> ALLOWED_TYPE_NAME_CALLS =
            Set.of("dev.velma.web.ApiFieldErrors#codeOf#" + GET_NAME);

    /**
     * Path classes hold compile-time constants that javac inlines, so their production callers leave
     * no bytecode dependency even though the controllers and the tests use them.
     */
    private static final Set<String> ALLOWED_UNUSED_PRODUCTION_CLASSES = Set.of(
            "dev.velma.web.ApiPaths",
            "dev.velma.identity.web.ProfilePaths",
            "dev.velma.notifications.web.NotificationSettingsPaths");

    private static final Set<String> SPRING_BEAN_ANNOTATIONS = Set.of(
            "org.springframework.stereotype.Component",
            "org.springframework.stereotype.Service",
            "org.springframework.context.annotation.Configuration",
            "org.springframework.web.bind.annotation.RestController",
            "org.springframework.web.bind.annotation.RestControllerAdvice",
            "org.springframework.boot.context.properties.ConfigurationProperties");

    private static final String VALID = "jakarta.validation.Valid";

    private static final String DEFAULT_VALUE = "org.springframework.boot.context.properties.bind.DefaultValue";

    private static final String ENTITY = "jakarta.persistence.Entity";

    private static final String ENTITY_MANAGER = "jakarta.persistence.EntityManager";

    private static final String QUERY_ANNOTATION = "org.springframework.data.jpa.repository.Query";

    private static final String NATIVE_QUERY_ANNOTATION = "org.hibernate.annotations.NativeQuery";

    private static final String JDBC_TEMPLATE = "org.springframework.jdbc.core.JdbcTemplate";

    private static final String NAMED_PARAMETER_JDBC_TEMPLATE =
            "org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate";

    private static final String JDBC_CLIENT = "org.springframework.jdbc.core.simple.JdbcClient";

    private static final DescribedPredicate<JavaClass> IS_ENTITY =
            DescribedPredicate.describe("an entity", type -> type.isAnnotatedWith(ENTITY));

    private static final DescribedPredicate<JavaClass> READS_REQUEST_HEADERS = DescribedPredicate.describe(
            "are a request header or the headers holder",
            type -> type.getName().equals(HTTP_HEADERS) || type.getName().equals(REQUEST_HEADER));

    private static final ArchCondition<JavaMethod> VALIDATE_PAGE_QUERY_PARAMETERS =
            new ArchCondition<>("mark a PageQuery parameter with @Valid") {
                @Override
                public void check(JavaMethod method, ConditionEvents events) {
                    for (JavaParameter parameter : method.getParameters()) {
                        String type = parameter.getRawType().getName();
                        boolean pageQuery = PAGE_QUERY.equals(type);
                        boolean validated = parameter.isAnnotatedWith(VALID);
                        if (pageQuery && !validated) {
                            String message = method.getFullName() + " takes a PageQuery without @Valid.";
                            events.add(SimpleConditionEvent.violated(parameter, message));
                        }
                    }
                }
            };

    private static final ArchCondition<JavaMethod> ANNOTATE_ENDPOINTS_WITH_AN_OPERATION =
            new ArchCondition<>("annotate every endpoint with an *Operation annotation") {
                @Override
                public void check(JavaMethod method, ConditionEvents events) {
                    if (!method.isMetaAnnotatedWith(REQUEST_MAPPING)) {
                        return;
                    }

                    boolean hasOperation = method.getAnnotations().stream()
                            .map(JavaAnnotation::getRawType)
                            .anyMatch(type -> type.getSimpleName().endsWith(OPERATION_SUFFIX));

                    if (!hasOperation) {
                        String message = method.getFullName() + " has no *Operation meta-annotation (ADR 0006).";
                        events.add(SimpleConditionEvent.violated(method, message));
                    }
                }
            };

    private static final ArchCondition<JavaClass> BE_A_PORT_OR_HAVE_TWO_IMPLEMENTATIONS =
            new ArchCondition<>("be a port from ADR 0002 or have at least two implementations") {
                @Override
                public void check(JavaClass javaClass, ConditionEvents events) {
                    boolean port = PORTS.contains(javaClass.getName());
                    boolean repository = javaClass.isAssignableTo(SPRING_DATA_REPOSITORY);
                    int implementations = javaClass.getSubclasses().size();
                    if (!port && !repository && implementations < 2) {
                        String message = javaClass.getName() + " is an interface with " + implementations
                                + " implementation(s); use the class directly or add it to the ports in ADR 0002.";

                        events.add(SimpleConditionEvent.violated(javaClass, message));
                    }
                }
            };

    private static final ArchCondition<JavaClass> GET_DEPENDENCIES_FROM_A_LOMBOK_CONSTRUCTOR =
            new ArchCondition<>("get dependencies from a @RequiredArgsConstructor") {
                @Override
                public void check(JavaClass javaClass, ConditionEvents events) {
                    for (JavaConstructor constructor : javaClass.getConstructors()) {
                        boolean handWritten = !constructor.getParameters().isEmpty()
                                && !constructor.isAnnotatedWith(LOMBOK_GENERATED)
                                && !hasQualifiedParameter(constructor);

                        if (handWritten) {
                            String message = constructor.getFullName()
                                    + " is hand-written; use @RequiredArgsConstructor (or a @Qualifier/@Value parameter).";

                            events.add(SimpleConditionEvent.violated(javaClass, message));
                        }
                    }
                }
            };

    private static final ArchCondition<JavaClass> KEEP_ENTITIES_OUT_OF_PUBLIC_SIGNATURES =
            new ArchCondition<>("keep entities out of public method and field signatures") {
                @Override
                public void check(JavaClass javaClass, ConditionEvents events) {
                    if (javaClass.isAssignableTo(SPRING_DATA_REPOSITORY)) {
                        return;
                    }

                    for (JavaField field : javaClass.getFields()) {
                        if (isPublic(field) && involvesAnEntity(field)) {
                            String message = field.getFullName() + " exposes an entity from internal (ADR 0003).";
                            events.add(SimpleConditionEvent.violated(javaClass, message));
                        }
                    }

                    for (JavaMethod method : javaClass.getMethods()) {
                        if (isPublic(method) && involvesAnEntity(method)) {
                            String message = method.getFullName() + " exposes an entity from internal (ADR 0003).";
                            events.add(SimpleConditionEvent.violated(javaClass, message));
                        }
                    }
                }
            };

    private static final ArchCondition<JavaClass> DO_NOT_USE_NATIVE_SQL = new ArchCondition<>("not use native SQL") {
        @Override
        public void check(JavaClass javaClass, ConditionEvents events) {
            for (JavaMethod method : javaClass.getMethods()) {
                if (isNativeQuery(method)) {
                    String message = method.getFullName()
                            + " uses @Query(nativeQuery = true); use JPQL or a derived query (ADR 0003).";

                    events.add(SimpleConditionEvent.violated(javaClass, message));
                }
            }

            for (JavaMethodCall call : javaClass.getMethodCallsFromSelf()) {
                boolean createsNativeQuery =
                        call.getTarget().getOwner().getName().equals(ENTITY_MANAGER)
                                && call.getTarget().getName().equals("createNativeQuery");

                if (createsNativeQuery) {
                    String message =
                            javaClass.getName() + " calls EntityManager.createNativeQuery; use JPQL (ADR 0003).";

                    events.add(SimpleConditionEvent.violated(javaClass, message));
                }
            }
        }
    };

    private static final ArchCondition<JavaMethod> TAKE_NO_PAGEABLE_OR_SORT =
            new ArchCondition<>("take no Pageable or Sort") {
                @Override
                public void check(JavaMethod method, ConditionEvents events) {
                    for (JavaParameter parameter : method.getParameters()) {
                        String type = parameter.getRawType().getName();
                        if (PAGEABLE.equals(type) || SORT.equals(type)) {
                            String message = method.getFullName() + " takes " + type
                                    + "; paging and sorting enter through PageQuery and its whitelist (ADR 0004).";

                            events.add(SimpleConditionEvent.violated(parameter, message));
                        }
                    }
                }
            };

    private static final ArchCondition<JavaClass> USE_INSTANCEOF_INSTEAD_OF_CLASS_NAMES =
            new ArchCondition<>("use instanceof instead of a class name") {
                @Override
                public void check(JavaClass javaClass, ConditionEvents events) {
                    for (JavaMethodCall call : javaClass.getMethodCallsFromSelf()) {
                        String targetName = call.getTarget().getName();
                        boolean readsTypeName =
                                call.getTarget().getOwner().getName().equals(JAVA_LANG_CLASS)
                                        && TYPE_NAME_METHODS.contains(targetName);

                        String origin =
                                javaClass.getName() + "#" + call.getOrigin().getName() + "#" + targetName;

                        if (readsTypeName && !ALLOWED_TYPE_NAME_CALLS.contains(origin)) {
                            String message = javaClass.getName() + " calls Class." + targetName
                                    + "; decide by instanceof instead of a class name.";

                            events.add(SimpleConditionEvent.violated(call, message));
                        }
                    }
                }
            };

    private static final ArchCondition<JavaClass> HAVE_A_CURRENT_USE = new ArchCondition<>("have a current use") {
        @Override
        public void check(JavaClass javaClass, ConditionEvents events) {
            if (!isExemptFromTheCurrentUseRule(javaClass) && !hasProductionUser(javaClass)) {
                String message = javaClass.getName()
                        + " has no current use; kod bez bieżącego użycia nie wchodzi do repo (YAGNI).";

                events.add(SimpleConditionEvent.violated(javaClass, message));
            }
        }
    };

    private static final ArchCondition<JavaClass> HAVE_A_UNIQUE_SIMPLE_NAME =
            new ArchCondition<>("have a simple name no other API type has") {

                private final Map<String, Integer> uses = new HashMap<>();

                @Override
                public void init(Collection<JavaClass> all) {
                    uses.clear();
                    all.forEach(type -> uses.merge(type.getSimpleName(), 1, Integer::sum));
                }

                @Override
                public void check(JavaClass javaClass, ConditionEvents events) {
                    boolean unique = uses.getOrDefault(javaClass.getSimpleName(), 0) == 1;
                    String message = javaClass.getName() + " shares its simple name with another API type";
                    events.add(new SimpleConditionEvent(javaClass, unique, message));
                }
            };

    /**
     * The API schema of a type is named by its simple name, so two types that share it end up as one schema
     * and a client reads the values of the wrong one.
     */
    @ArchTest
    static final ArchRule apiTypesHaveUniqueSimpleNames = classes()
            .that()
            .areEnums()
            .or()
            .resideInAPackage("..web..")
            .and()
            .areRecords()
            .should(HAVE_A_UNIQUE_SIMPLE_NAME)
            .because("the OpenAPI schema is named by the simple name (ADR 0004)");

    @ArchTest
    static final ArchRule controllersLiveInAWebSubpackage = classes()
            .that()
            .areAnnotatedWith(REST_CONTROLLER)
            .should()
            .resideInAPackage("dev.velma.*.web")
            .because("a module keeps its HTTP adapter in a private web subpackage (ADR 0002)")
            .allowEmptyShould(true);

    @ArchTest
    static final ArchRule operationsDoNotReadHeaders = noClasses()
            .that()
            .areAnnotatedWith(REST_CONTROLLER)
            .should()
            .dependOnClassesThat(READS_REQUEST_HEADERS)
            .allowEmptyShould(true);

    @ArchTest
    static final ArchRule endpointMethodsCarryAnOperationAnnotation = methods()
            .that()
            .areDeclaredInClassesThat()
            .areAnnotatedWith(REST_CONTROLLER)
            .should(ANNOTATE_ENDPOINTS_WITH_AN_OPERATION)
            .allowEmptyShould(true);

    @ArchTest
    static final ArchRule exceptionsLiveInWeb = classes()
            .that()
            .resideInAPackage("dev.velma..")
            .and()
            .areAssignableTo(Throwable.class)
            .should()
            .resideInAPackage("dev.velma.web..")
            .because("a module throws ApiException with its ErrorCode enum instead of its own exception classes")
            .allowEmptyShould(true);

    @ArchTest
    static final ArchRule errorCodesAreEnums = classes()
            .that()
            .implement("dev.velma.web.ErrorCode")
            .should()
            .beEnums()
            .allowEmptyShould(true);

    @ArchTest
    static final ArchRule interfacesArePorts = classes()
            .that()
            .resideInAPackage("dev.velma..")
            .and()
            .areInterfaces()
            .and()
            .areNotAnnotations()
            .and()
            .doNotHaveSimpleName("package-info")
            .should(BE_A_PORT_OR_HAVE_TWO_IMPLEMENTATIONS)
            .allowEmptyShould(true);

    @ArchTest
    static final ArchRule beansUseLombokConstructors = classes()
            .that()
            .resideInAPackage("dev.velma..")
            .and()
            .areMetaAnnotatedWith(COMPONENT)
            .should(GET_DEPENDENCIES_FROM_A_LOMBOK_CONSTRUCTOR);

    @ArchTest
    static final ArchRule configurationPropertiesAreNotHttp = noClasses()
            .that()
            .areAnnotatedWith("org.springframework.boot.context.properties.ConfigurationProperties")
            .should()
            .dependOnClassesThat()
            .resideInAnyPackage("org.springframework.http..", "org.springframework.web..", "dev.velma.web..")
            .because("configuration holds values; validation errors of a request belong to the web layer")
            .allowEmptyShould(true);

    @ArchTest
    static final ArchRule apiSchemasOnlyOnWebDtos = noClasses()
            .that()
            .resideOutsideOfPackages("dev.velma.web..", "dev.velma.*.web..")
            .should()
            .dependOnClassesThat()
            .resideInAPackage("io.swagger.v3.oas.annotations..")
            .because("API DTOs are separate records in the web layer (ADR 0006)");

    @ArchTest
    static final ArchRule pageQueryParametersAreValidated = methods()
            .that()
            .areDeclaredInClassesThat()
            .areAnnotatedWith(REST_CONTROLLER)
            .should(VALIDATE_PAGE_QUERY_PARAMETERS)
            .allowEmptyShould(true);

    @ArchTest
    static final ArchRule controllersTakeNoPageableOrSort = methods()
            .that()
            .areDeclaredInClassesThat()
            .areAnnotatedWith(REST_CONTROLLER)
            .should(TAKE_NO_PAGEABLE_OR_SORT)
            .because("PageQuery and its sort whitelist are the only paging input (ADR 0004)")
            .allowEmptyShould(true);

    @ArchTest
    static final ArchRule noTypeChecksByClassName = classes()
            .that()
            .resideInAPackage("dev.velma..")
            .should(USE_INSTANCEOF_INSTEAD_OF_CLASS_NAMES)
            .because("a type check by class name breaks on rename and proxying; use instanceof")
            .allowEmptyShould(true);

    @ArchTest
    static final ArchRule noDeadProductionClasses = classes()
            .that()
            .resideInAPackage("dev.velma..")
            .should(HAVE_A_CURRENT_USE)
            .because("kod bez bieżącego użycia nie wchodzi do repo (YAGNI)")
            .allowEmptyShould(true);

    @ArchTest
    static final ArchRule noDefaultValueInPropertyClasses = noClasses()
            .that()
            .resideInAPackage("dev.velma..")
            .should()
            .dependOnClassesThat()
            .haveFullyQualifiedName(DEFAULT_VALUE)
            .because("defaults live only in application.yml");

    @ArchTest
    static final ArchRule entitiesLiveInInternal = classes()
            .that()
            .areAnnotatedWith(ENTITY)
            .should()
            .resideInAPackage("..internal..")
            .because("an entity never leaves its module's internal package (ADR 0003)")
            .allowEmptyShould(true);

    @ArchTest
    static final ArchRule entitiesStayOutOfPublicSignatures = classes()
            .that()
            .resideInAPackage("dev.velma..")
            .should(KEEP_ENTITIES_OUT_OF_PUBLIC_SIGNATURES)
            .because("a module exposes records and web DTOs, never an entity (ADR 0002, ADR 0003)")
            .allowEmptyShould(true);

    @ArchTest
    static final ArchRule noNativeSql = classes()
            .that()
            .resideInAPackage("dev.velma..")
            .should(DO_NOT_USE_NATIVE_SQL)
            .because("all queries stay in JPQL or Spring Data methods (ADR 0003)");

    @ArchTest
    static final ArchRule noNativeQueryAnnotation = noClasses()
            .that()
            .resideInAPackage("dev.velma..")
            .should()
            .dependOnClassesThat()
            .haveFullyQualifiedName(NATIVE_QUERY_ANNOTATION)
            .because("native SQL is forbidden (ADR 0003)");

    @ArchTest
    static final ArchRule noJdbcTemplate = noClasses()
            .that()
            .resideInAPackage("dev.velma..")
            .should()
            .dependOnClassesThat()
            .haveFullyQualifiedName(JDBC_TEMPLATE)
            .because("JPA is the only persistence access (ADR 0003)");

    @ArchTest
    static final ArchRule noNamedParameterJdbcTemplate = noClasses()
            .that()
            .resideInAPackage("dev.velma..")
            .should()
            .dependOnClassesThat()
            .haveFullyQualifiedName(NAMED_PARAMETER_JDBC_TEMPLATE)
            .because("JPA is the only persistence access (ADR 0003)");

    @ArchTest
    static final ArchRule noJdbcClient = noClasses()
            .that()
            .resideInAPackage("dev.velma..")
            .should()
            .dependOnClassesThat()
            .haveFullyQualifiedName(JDBC_CLIENT)
            .because("JPA is the only persistence access (ADR 0003)");

    private static boolean isExemptFromTheCurrentUseRule(JavaClass javaClass) {
        return !javaClass.isTopLevelClass()
                || PACKAGE_INFO.equals(javaClass.getSimpleName())
                || ALLOWED_UNUSED_PRODUCTION_CLASSES.contains(javaClass.getName())
                || isSpringBeanOrMain(javaClass);
    }

    private static boolean hasProductionUser(JavaClass javaClass) {
        for (Dependency dependency : javaClass.getDirectDependenciesToSelf()) {
            if (!topLevel(dependency.getOriginClass()).equals(javaClass)) {
                return true;
            }
        }

        return false;
    }

    private static JavaClass topLevel(JavaClass javaClass) {
        JavaClass current = javaClass;
        while (current.getEnclosingClass().isPresent()) {
            current = current.getEnclosingClass().get();
        }

        return current;
    }

    private static boolean isSpringBeanOrMain(JavaClass javaClass) {
        for (String annotation : SPRING_BEAN_ANNOTATIONS) {
            if (javaClass.isAnnotatedWith(annotation)) {
                return true;
            }
        }

        return javaClass.isAnnotatedWith(SPRING_BOOT_APPLICATION);
    }

    private static boolean hasQualifiedParameter(JavaConstructor constructor) {
        for (JavaParameter parameter : constructor.getParameters()) {
            for (String qualifier : INJECTION_QUALIFIERS) {
                if (parameter.isAnnotatedWith(qualifier)) {
                    return true;
                }
            }
        }

        return false;
    }

    private static boolean isPublic(JavaMember member) {
        return member.getModifiers().contains(JavaModifier.PUBLIC);
    }

    private static boolean involvesAnEntity(JavaMember member) {
        for (JavaClass involved : member.getAllInvolvedRawTypes()) {
            if (IS_ENTITY.test(involved)) {
                return true;
            }
        }

        return false;
    }

    private static boolean isNativeQuery(JavaMethod method) {
        Optional<JavaAnnotation<JavaMethod>> annotation = method.tryGetAnnotationOfType(QUERY_ANNOTATION);
        if (annotation.isEmpty()) {
            return false;
        }

        Optional<Object> nativeQuery = annotation.get().get("nativeQuery");
        return nativeQuery.isPresent() && Boolean.TRUE.equals(nativeQuery.get());
    }
}

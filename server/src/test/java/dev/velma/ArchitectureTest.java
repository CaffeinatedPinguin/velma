package dev.velma;

import static com.tngtech.archunit.core.domain.JavaClass.Predicates.resideInAnyPackage;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.classes;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;
import static com.tngtech.archunit.library.modules.syntax.AllowedModuleDependencies.allow;
import static com.tngtech.archunit.library.modules.syntax.ModuleDependencyScope.consideringOnlyDependenciesBetweenModules;
import static com.tngtech.archunit.library.modules.syntax.ModuleRuleDefinition.modules;

import com.tngtech.archunit.base.DescribedPredicate;
import com.tngtech.archunit.core.domain.AccessTarget;
import com.tngtech.archunit.core.domain.JavaClass;
import com.tngtech.archunit.core.domain.JavaConstructorCall;
import com.tngtech.archunit.core.domain.JavaMethodCall;
import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchCondition;
import com.tngtech.archunit.lang.ArchRule;
import com.tngtech.archunit.lang.ConditionEvents;
import com.tngtech.archunit.lang.SimpleConditionEvent;
import com.tngtech.archunit.library.GeneralCodingRules;
import com.tngtech.archunit.library.modules.syntax.AllowedModuleDependencies;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.junit.jupiter.api.Tag;

@Tag("guard")
@AnalyzeClasses(packages = "dev.velma", importOptions = ImportOption.DoNotIncludeTests.class)
class ArchitectureTest {

    private static final String ROOT_PACKAGE = "dev.velma";

    /** A module is the first package segment; its name is the value captured by {@code (*)}. */
    private static final String MODULE_PACKAGE_PATTERN = ROOT_PACKAGE + ".(*)..";

    /** Every module lists the modules it may depend on; a new module or edge is a deliberate change. */
    private static final Map<String, Set<String>> MODULE_DEPENDENCIES = Map.ofEntries(
            dependencyEntry("config"),
            dependencyEntry("web"),
            dependencyEntry("persistence"),
            dependencyEntry("audit", "web"),
            dependencyEntry("identity", "web", "persistence"),
            dependencyEntry("files", "web", "identity", "persistence"),
            dependencyEntry("security", "web", "identity", "audit", "tokens"),
            dependencyEntry("background"),
            dependencyEntry("notifications", "identity", "background", "web", "persistence"),
            dependencyEntry("tags", "web", "identity", "persistence"),
            dependencyEntry("search", "web", "notes", "tasks", "tags"),
            dependencyEntry("vault", "web", "identity", "persistence", "audit"),
            dependencyEntry("notes", "web", "identity", "persistence", "tags", "files", "vault"),
            dependencyEntry("tasks", "web", "identity", "persistence", "tags", "files", "notifications", "background"),
            dependencyEntry("tokens", "web", "identity", "audit", "persistence"),
            dependencyEntry(
                    "payments", "web", "identity", "persistence", "tags", "files", "notifications", "background"));

    /**
     * A module is visible to the others through its main package and the subpackages listed here; a new public
     * subpackage is a deliberate change. Every other subpackage is private.
     */
    private static final DescribedPredicate<JavaClass> PUBLIC_MODULE_CLASSES =
            resideInAnyPackage("dev.velma.*", "dev.velma.identity.profile");

    /** The Spring stereotypes that mark a class as an adapter instead of a part of the module model. */
    private static final String SPRING_COMPONENT = "org.springframework.stereotype.Component";

    private static final String CONFIGURATION_PROPERTIES =
            "org.springframework.boot.context.properties.ConfigurationProperties";

    /** The wire error codes; their HTTP status is part of the API contract, not of the model. */
    private static final String ERROR_CODE = "dev.velma.web.ErrorCode";

    /** The feature modules whose model lives in the main package next to the public services (ADR 0002). */
    private static final Set<String> MODULE_MAIN_PACKAGES = Set.of(
            ROOT_PACKAGE + ".identity",
            ROOT_PACKAGE + ".tags",
            ROOT_PACKAGE + ".payments",
            ROOT_PACKAGE + ".notes",
            ROOT_PACKAGE + ".vault",
            ROOT_PACKAGE + ".tasks",
            ROOT_PACKAGE + ".search",
            ROOT_PACKAGE + ".tokens");

    /**
     * The model of a module: a class of a feature module's main package (nested types included) or
     * of a {@code domain} package, without the Spring adapters and the wire error codes. The module
     * pattern keeps the model in the main package, so a rule that looked only at {@code ..domain..}
     * would check nothing for the tasks module.
     */
    static final DescribedPredicate<JavaClass> DOMAIN_CLASSES =
            new DescribedPredicate<>("a domain type of a module main package or a domain package") {
                @Override
                public boolean test(JavaClass type) {
                    String packageName = type.getPackageName();
                    boolean domainPackage = packageName.contains(".domain.") || packageName.endsWith(".domain");

                    return domainPackage || isModuleModel(type);
                }
            };

    private static final String[] DECLARED_MODULE_PACKAGES = MODULE_DEPENDENCIES.keySet().stream()
            .map(module -> ROOT_PACKAGE + "." + module + "..")
            .toArray(String[]::new);

    private static final AllowedModuleDependencies ALLOWED_MODULE_DEPENDENCIES = allowedModuleDependencies();

    /** Every JDK type whose no-argument {@code now()} reads the wall clock. */
    private static final Set<String> WALL_CLOCK_TYPES = Set.of(
            "java.time.Instant",
            "java.time.LocalDate",
            "java.time.LocalDateTime",
            "java.time.LocalTime",
            "java.time.MonthDay",
            "java.time.OffsetDateTime",
            "java.time.OffsetTime",
            "java.time.ZonedDateTime",
            "java.time.Year",
            "java.time.YearMonth");

    private static final DescribedPredicate<JavaMethodCall> CALLS_WALL_CLOCK =
            new DescribedPredicate<>("call a wall-clock method") {
                @Override
                public boolean test(JavaMethodCall call) {
                    AccessTarget.MethodCallTarget target = call.getTarget();
                    String owner = target.getOwner().getName();
                    boolean noArgumentNow = target.getName().equals("now")
                            && target.getRawParameterTypes().isEmpty()
                            && WALL_CLOCK_TYPES.contains(owner);

                    boolean fixedClock = owner.equals("java.time.Clock")
                            && (target.getName().equals("systemUTC")
                                    || target.getName().equals("systemDefaultZone"));

                    return noArgumentNow || fixedClock;
                }
            };

    private static final String SMART_LIFECYCLE = "org.springframework.context.SmartLifecycle";

    private static final String ENTITY = "jakarta.persistence.Entity";

    private static final String VERSION = "jakarta.persistence.Version";

    private static final String TASKS_PACKAGE = ROOT_PACKAGE + ".tasks";

    /** The persistent entities of a module package, selected for the optimistic-lock rule (ADR 0002 D22). */
    static DescribedPredicate<JavaClass> taskModuleEntities(String modulePackage) {
        return new DescribedPredicate<>("an entity of " + modulePackage) {
            @Override
            public boolean test(JavaClass type) {
                String packageName = type.getPackageName();
                boolean inModule = packageName.equals(modulePackage) || packageName.startsWith(modulePackage + ".");

                return inModule && type.isAnnotatedWith(ENTITY);
            }
        };
    }

    static final DescribedPredicate<JavaClass> TASK_ENTITIES = taskModuleEntities(TASKS_PACKAGE);

    static ArchRule taskEntitiesDoNotUseVersionIn(String modulePackage) {
        return noClasses()
                .that(taskModuleEntities(modulePackage))
                .should()
                .dependOnClassesThat()
                .haveFullyQualifiedName(VERSION)
                .because("task order changes renumber the whole range without locks or @Version (ADR 0002 D22)");
    }

    private static final String BASE_ENTITY = "dev.velma.persistence.BaseEntity";

    /** The append-only security log owns its event time instead of the shared audit columns. */
    private static final String SECURITY_EVENT_ENTITY = "dev.velma.audit.internal.SecurityEventEntity";

    private static final String[] BACKGROUND_PACKAGES = {"dev.velma.background", "dev.velma.background.."};

    private static final String SCHEDULED = "org.springframework.scheduling.annotation.Scheduled";

    private static final String SPRING_SCHEDULING_PACKAGE = "org.springframework.scheduling..";

    private static final String TASK_EXECUTOR = "org.springframework.core.task.TaskExecutor";

    private static final DescribedPredicate<JavaClass> IS_TASK_EXECUTOR =
            new DescribedPredicate<>("a Spring TaskExecutor") {
                @Override
                public boolean test(JavaClass type) {
                    return type.isAssignableTo(TASK_EXECUTOR);
                }
            };

    private static final Set<String> THREAD_FACTORY_METHODS = Set.of("ofVirtual", "ofPlatform", "startVirtualThread");

    private static final DescribedPredicate<JavaMethodCall> CALLS_A_THREAD_OR_EXECUTOR_FACTORY =
            new DescribedPredicate<>("call a thread or executor factory") {
                @Override
                public boolean test(JavaMethodCall call) {
                    AccessTarget.MethodCallTarget target = call.getTarget();
                    String owner = target.getOwner().getName();
                    String name = target.getName();
                    boolean threadFactory = owner.equals("java.lang.Thread") && THREAD_FACTORY_METHODS.contains(name);

                    return owner.equals("java.util.concurrent.Executors") || threadFactory;
                }
            };

    private static final ArchCondition<JavaClass> CREATE_THREADS_ONLY_IN_BACKGROUND =
            new ArchCondition<>("create threads, executors or lifecycles only in the background module") {
                @Override
                public void check(JavaClass javaClass, ConditionEvents events) {
                    if (javaClass.isAssignableTo(SMART_LIFECYCLE)) {
                        String message = javaClass.getName()
                                + " implements SmartLifecycle; only the background module manages lifecycles.";

                        events.add(SimpleConditionEvent.violated(javaClass, message));
                    }

                    for (JavaMethodCall call : javaClass.getMethodCallsFromSelf()) {
                        if (CALLS_A_THREAD_OR_EXECUTOR_FACTORY.test(call)) {
                            String target = call.getTarget().getOwner().getName() + "."
                                    + call.getTarget().getName();

                            String message = javaClass.getName() + " calls " + target
                                    + "; threads live in the background module.";

                            events.add(SimpleConditionEvent.violated(javaClass, message));
                        }
                    }

                    for (JavaConstructorCall call : javaClass.getConstructorCallsFromSelf()) {
                        if (call.getTarget().getOwner().getName().equals("java.lang.Thread")) {
                            String message =
                                    javaClass.getName() + " creates a Thread; threads live in the background module.";

                            events.add(SimpleConditionEvent.violated(javaClass, message));
                        }
                    }
                }
            };

    private static final String[] NOTIFICATION_PACKAGES = {"dev.velma.notifications", "dev.velma.notifications.."};

    private static final Set<String> HTTP_CLIENT_TYPES = Set.of(
            "org.springframework.web.client.RestClient",
            "org.springframework.web.client.RestTemplate",
            "org.springframework.web.reactive.function.client.WebClient");

    private static final DescribedPredicate<JavaClass> IS_HTTP_CLIENT = new DescribedPredicate<>("an HTTP client") {
        @Override
        public boolean test(JavaClass type) {
            return HTTP_CLIENT_TYPES.contains(type.getName());
        }
    };

    private static final ArchCondition<JavaClass> OPEN_CONNECTIONS_ONLY_IN_NOTIFICATIONS =
            new ArchCondition<>("open URL connections only in the notifications module") {
                @Override
                public void check(JavaClass javaClass, ConditionEvents events) {
                    for (JavaMethodCall call : javaClass.getMethodCallsFromSelf()) {
                        boolean opensConnection =
                                call.getTarget().getOwner().getName().equals("java.net.URL")
                                        && call.getTarget().getName().equals("openConnection");

                        if (opensConnection) {
                            String message = javaClass.getName()
                                    + " calls URL.openConnection; HTTP clients live in the notifications module.";

                            events.add(SimpleConditionEvent.violated(javaClass, message));
                        }
                    }
                }
            };

    @ArchTest
    static final ArchRule doesNotAccessStandardStreams = GeneralCodingRules.NO_CLASSES_SHOULD_ACCESS_STANDARD_STREAMS;

    @ArchTest
    static final ArchRule doesNotThrowGenericExceptions = GeneralCodingRules.NO_CLASSES_SHOULD_THROW_GENERIC_EXCEPTIONS;

    @ArchTest
    static final ArchRule doesNotUseJavaUtilLogging = GeneralCodingRules.NO_CLASSES_SHOULD_USE_JAVA_UTIL_LOGGING;

    @ArchTest
    static final ArchRule doesNotUseFieldInjection =
            GeneralCodingRules.NO_CLASSES_SHOULD_USE_FIELD_INJECTION.allowEmptyShould(true);

    @ArchTest
    static final ArchRule doesNotUseDeprecatedApi = GeneralCodingRules.DEPRECATED_API_SHOULD_NOT_BE_USED;

    @ArchTest
    static final ArchRule httpCallsOnlyInNotifications = noClasses()
            .that()
            .resideInAPackage("dev.velma..")
            .and()
            .resideOutsideOfPackages(NOTIFICATION_PACKAGES)
            .should()
            .dependOnClassesThat()
            .resideInAPackage("java.net.http..")
            .because("outbound HTTP is an SSRF surface and lives only in notification adapters (ADR 0006)");

    @ArchTest
    static final ArchRule httpClientsOnlyInNotifications = noClasses()
            .that()
            .resideInAPackage("dev.velma..")
            .and()
            .resideOutsideOfPackages(NOTIFICATION_PACKAGES)
            .should()
            .dependOnClassesThat(IS_HTTP_CLIENT)
            .because("outbound HTTP is an SSRF surface and lives only in notification adapters (ADR 0006)");

    @ArchTest
    static final ArchRule urlConnectionsOnlyInNotifications = classes()
            .that()
            .resideInAPackage("dev.velma..")
            .and()
            .resideOutsideOfPackages(NOTIFICATION_PACKAGES)
            .should(OPEN_CONNECTIONS_ONLY_IN_NOTIFICATIONS);

    @ArchTest
    static final ArchRule threadsLiveOnlyInBackground = classes()
            .that()
            .resideInAPackage("dev.velma..")
            .and()
            .resideOutsideOfPackages(BACKGROUND_PACKAGES)
            .should(CREATE_THREADS_ONLY_IN_BACKGROUND)
            .because("the background module owns the only thread pool (ADR 0002, ADR 0006)");

    @ArchTest
    static final ArchRule noScheduledAnnotations = noClasses()
            .that()
            .resideInAPackage("dev.velma..")
            .should()
            .dependOnClassesThat()
            .haveFullyQualifiedName(SCHEDULED)
            .because("tasks are registered programmatically in the background module (ADR 0010)");

    @ArchTest
    static final ArchRule schedulingLivesOnlyInBackground = noClasses()
            .that()
            .resideInAPackage("dev.velma..")
            .and()
            .resideOutsideOfPackages(BACKGROUND_PACKAGES)
            .should()
            .dependOnClassesThat()
            .resideInAPackage(SPRING_SCHEDULING_PACKAGE)
            .because("the background module owns every Spring scheduling type (ADR 0002)");

    @ArchTest
    static final ArchRule taskExecutorsLiveOnlyInBackground = noClasses()
            .that()
            .resideInAPackage("dev.velma..")
            .and()
            .resideOutsideOfPackages(BACKGROUND_PACKAGES)
            .should()
            .dependOnClassesThat(IS_TASK_EXECUTOR)
            .because("the background module owns every Spring task executor (ADR 0002)");

    @ArchTest
    static final ArchRule doesNotReadTheWallClockOutsideTheClockConfiguration = noClasses()
            .that()
            .resideInAPackage("dev.velma..")
            .and()
            .doNotHaveSimpleName("ClockConfiguration")
            .should()
            .callMethodWhere(CALLS_WALL_CLOCK)
            .because("time comes only from the injected Clock (ADR 0003, ADR 0006)");

    @ArchTest
    static final ArchRule domainDoesNotDependOnSpring = noClasses()
            .that(DOMAIN_CLASSES)
            .should()
            .dependOnClassesThat()
            .resideInAPackage("org.springframework..")
            .because("the module model stays free of Spring; adapters are separate classes (ADR 0002, ADR 0006)");

    @ArchTest
    static final ArchRule domainDoesNotDependOnJpa = noClasses()
            .that(DOMAIN_CLASSES)
            .should()
            .dependOnClassesThat()
            .resideInAPackage("jakarta.persistence..")
            .because("the module model stays free of JPA; entities live in internal (ADR 0002, ADR 0006)");

    @ArchTest
    static final ArchRule taskEntitiesDoNotUseVersion = taskEntitiesDoNotUseVersionIn(TASKS_PACKAGE);

    @ArchTest
    static final ArchRule entitiesInheritTheSharedBaseEntity = classes()
            .that()
            .areAnnotatedWith(ENTITY)
            .and()
            .doNotHaveFullyQualifiedName(SECURITY_EVENT_ENTITY)
            .should()
            .beAssignableTo(BASE_ENTITY)
            .because("the shared id and audit columns live in BaseEntity; the append-only security log is the"
                    + " named exception (ADR 0003)");

    @ArchTest
    static final ArchRule modulesFollowTheirAllowedDependencies = modules()
            .definedByPackages(MODULE_PACKAGE_PATTERN)
            .should()
            .respectTheirAllowedDependencies(ALLOWED_MODULE_DEPENDENCIES, consideringOnlyDependenciesBetweenModules())
            .andShould()
            .onlyDependOnEachOtherThroughClassesThat(PUBLIC_MODULE_CLASSES)
            .andShould()
            .beFreeOfCycles();

    @ArchTest
    static final ArchRule everyModuleIsDeclaredInTheDependencyMap = classes()
            .that()
            .resideInAPackage(ROOT_PACKAGE + "..")
            .and()
            .resideOutsideOfPackage(ROOT_PACKAGE)
            .should()
            .resideInAnyPackage(DECLARED_MODULE_PACKAGES)
            .because("a new module is a deliberate change to MODULE_DEPENDENCIES (ADR 0002)");

    private static boolean isModuleModel(JavaClass type) {
        JavaClass moduleClass = outermostClass(type);
        return MODULE_MAIN_PACKAGES.contains(moduleClass.getPackageName())
                && !isSpringAdapter(moduleClass)
                && !isSpringAdapter(type)
                && !isErrorCode(moduleClass)
                && !isErrorCode(type);
    }

    private static JavaClass outermostClass(JavaClass type) {
        JavaClass current = type;
        while (current.getEnclosingClass().isPresent()) {
            current = current.getEnclosingClass().get();
        }

        return current;
    }

    private static boolean isSpringAdapter(JavaClass type) {
        return type.isMetaAnnotatedWith(SPRING_COMPONENT) || type.isAnnotatedWith(CONFIGURATION_PROPERTIES);
    }

    private static boolean isErrorCode(JavaClass type) {
        return type.isEnum() && type.isAssignableTo(ERROR_CODE);
    }

    private static Map.Entry<String, Set<String>> dependencyEntry(String module, String... dependencies) {
        return Map.entry(module, Set.of(dependencies));
    }

    private static AllowedModuleDependencies allowedModuleDependencies() {
        List<Map.Entry<String, Set<String>>> modules = List.copyOf(MODULE_DEPENDENCIES.entrySet());
        Map.Entry<String, Set<String>> first = modules.getFirst();
        AllowedModuleDependencies dependencies =
                allow().fromModule(first.getKey()).toModules(targetsOf(first));

        for (Map.Entry<String, Set<String>> module : modules.subList(1, modules.size())) {
            dependencies = dependencies.fromModule(module.getKey()).toModules(targetsOf(module));
        }

        return dependencies;
    }

    private static String[] targetsOf(Map.Entry<String, Set<String>> module) {
        return module.getValue().toArray(String[]::new);
    }
}

package dev.velma.web;

import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import org.springframework.beans.factory.config.BeanDefinition;
import org.springframework.context.annotation.ClassPathScanningCandidateComponentProvider;
import org.springframework.core.type.filter.AssignableTypeFilter;
import org.springframework.util.ClassUtils;

/** Finds every closed set of wire codes: all production enums implementing {@link ErrorCode}. */
final class ErrorCodes {

    private static final String ROOT_PACKAGE = "dev.velma";

    private ErrorCodes() {}

    static List<String> wireCodes() {
        return wireCodes(errorCodeEnums());
    }

    static List<String> wireCodes(Collection<? extends Class<?>> errorEnums) {
        Set<String> codes = new LinkedHashSet<>();
        for (Class<?> type : errorEnums) {
            addCodes(codes, type);
        }

        return List.copyOf(codes);
    }

    private static List<Class<?>> errorCodeEnums() {
        List<Class<?>> enums = new ArrayList<>();
        for (BeanDefinition candidate : scanner().findCandidateComponents(ROOT_PACKAGE)) {
            Class<?> type = resolve(candidate);
            if (type.isEnum()) {
                enums.add(type);
            }
        }

        enums.sort(Comparator.comparing(Class::getName));
        return enums;
    }

    private static ClassPathScanningCandidateComponentProvider scanner() {
        ClassPathScanningCandidateComponentProvider scanner = new ClassPathScanningCandidateComponentProvider(false);
        scanner.addIncludeFilter(new AssignableTypeFilter(ErrorCode.class));

        return scanner;
    }

    private static Class<?> resolve(BeanDefinition candidate) {
        String name = Objects.requireNonNull(candidate.getBeanClassName());
        return ClassUtils.resolveClassName(name, ErrorCodes.class.getClassLoader());
    }

    private static void addCodes(Set<String> codes, Class<?> type) {
        Object[] constants = Objects.requireNonNull(type.getEnumConstants());
        for (Object constant : constants) {
            codes.add(((ErrorCode) constant).getCode());
        }
    }
}

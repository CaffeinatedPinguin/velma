package dev.velma.testsupport;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import org.springframework.context.ApplicationContext;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.servlet.mvc.method.RequestMappingInfo;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;
import tools.jackson.databind.JsonNode;

/** Reads the operations of a contract and maps each of them to its controller method. */
public final class ContractOperations {

    private static final List<String> HTTP_METHODS =
            List.of("get", "put", "post", "delete", "patch", "head", "options", "trace");

    private ContractOperations() {}

    /** All operations of the {@code paths} node, in contract order. */
    public static List<ContractOperation> read(JsonNode paths) {
        List<ContractOperation> operations = new ArrayList<>();
        for (String path : paths.propertyNames()) {
            JsonNode pathItem = paths.path(path);
            for (String method : HTTP_METHODS) {
                JsonNode operation = pathItem.path(method);
                if (operation.isObject()) {
                    operations.add(new ContractOperation(method, path, operation));
                }
            }
        }

        return operations;
    }

    /** The controller method of every operation, keyed by {@link #operationKey(String, String)}. */
    public static Map<String, HandlerMethod> handlerMethods(ApplicationContext applicationContext) {
        RequestMappingHandlerMapping mapping =
                applicationContext.getBean("requestMappingHandlerMapping", RequestMappingHandlerMapping.class);

        Map<String, HandlerMethod> handlers = new HashMap<>();
        for (Map.Entry<RequestMappingInfo, HandlerMethod> entry :
                mapping.getHandlerMethods().entrySet()) {
            addHandlers(entry.getKey(), entry.getValue(), handlers);
        }

        return handlers;
    }

    /** The map key shared by the contract reader and the controller mapping. */
    public static String operationKey(String method, String path) {
        return method.toLowerCase(Locale.ROOT) + " " + path;
    }

    private static void addHandlers(
            RequestMappingInfo info, HandlerMethod handler, Map<String, HandlerMethod> handlers) {
        if (info.getPathPatternsCondition() == null) {
            return;
        }

        Set<String> patterns = info.getPathPatternsCondition().getPatternValues();
        for (String pattern : patterns) {
            for (RequestMethod method : info.getMethodsCondition().getMethods()) {
                String key = operationKey(method.name(), pattern);
                handlers.put(key, handler);
            }
        }
    }

    /** One operation as the contract describes it. */
    public record ContractOperation(String method, String path, JsonNode operation) {

        public String operationId() {
            return operation.path("operationId").asString();
        }
    }
}

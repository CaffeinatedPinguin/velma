package dev.velma.testsupport;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;

import dev.velma.testsupport.ContractOperations.ContractOperation;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** The anonymous request a contract-driven guard sends to a public operation. */
public final class ContractRequests {

    private static final Set<String> WRITE_METHODS = Set.of("post", "put", "patch", "delete");

    /** A request body for every public operation that documents one; a missing entry fails the test. */
    private static final Map<String, String> PUBLIC_REQUEST_BODIES =
            Map.of("logInLocally", "{\"username\":\"anonymous\",\"password\":\"wrong\"}");

    private ContractRequests() {}

    public static MockHttpServletRequestBuilder anonymous(ContractOperation operation) {
        String methodName = operation.method().toUpperCase(Locale.ROOT);
        MockHttpServletRequestBuilder builder = request(HttpMethod.valueOf(methodName), operation.path());
        if (operation.operation().has("requestBody")) {
            String fixture = PUBLIC_REQUEST_BODIES.get(operation.operationId());
            String body = Objects.requireNonNull(
                    fixture, () -> "public operation " + operation.operationId() + " needs a body fixture");

            builder = builder.contentType(MediaType.APPLICATION_JSON).content(body);
        }

        if (WRITE_METHODS.contains(operation.method())) {
            builder = builder.with(csrf());
        }

        return builder;
    }
}

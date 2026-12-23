package dev.velma.payments.web;

import dev.velma.identity.PersonId;
import dev.velma.payments.PaymentMethodService;
import dev.velma.web.CurrentUser;
import dev.velma.web.PageQuery;
import dev.velma.web.PageResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** The HTTP adapter of the payment method collection; every operation uses the authenticated person. */
@Tag(name = "payments")
@RestController
@RequiredArgsConstructor
final class PaymentMethodsController {

    private final PaymentMethodService methods;

    @GetPaymentMethodsOperation
    @GetMapping(path = PaymentPaths.METHODS, produces = PaymentPaths.JSON)
    PageResponse<PaymentMethodResponse> listMethods(
            @RequestParam(defaultValue = "false") boolean retired, @Valid PageQuery query, CurrentUser user) {
        var page = methods.list(personIdOf(user), retired, query);
        var items = page.items().stream().map(PaymentMethodResponse::from).toList();

        return new PageResponse<>(items, page.page(), page.size(), page.totalElements(), page.totalPages());
    }

    @CreatePaymentMethodOperation
    @PostMapping(path = PaymentPaths.METHODS, consumes = PaymentPaths.JSON, produces = PaymentPaths.JSON)
    ResponseEntity<PaymentMethodResponse> createMethod(
            @Valid @RequestBody PaymentMethodRequest request, CurrentUser user) {
        var method = methods.create(personIdOf(user), request.toDraft());
        UUID id = method.id();
        var location = PaymentPaths.locationOf(id);

        return ResponseEntity.created(location).body(PaymentMethodResponse.from(method));
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}

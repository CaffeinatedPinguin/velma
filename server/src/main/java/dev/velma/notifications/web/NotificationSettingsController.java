package dev.velma.notifications.web;

import dev.velma.identity.PersonId;
import dev.velma.notifications.NotificationSettingsService;
import dev.velma.web.CurrentUser;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** The HTTP adapter of the caller's Pushover settings; it always uses the authenticated person. */
@Tag(name = "notifications")
@RestController
@RequiredArgsConstructor
final class NotificationSettingsController {

    private final NotificationSettingsService settings;

    @GetNotificationSettingsOperation
    @GetMapping(path = NotificationSettingsPaths.SETTINGS, produces = MediaType.APPLICATION_JSON_VALUE)
    PushoverSettingsResponse getSettings(CurrentUser user) {
        PersonId person = personIdOf(user);
        var status = settings.status(person);

        return PushoverSettingsResponse.from(status);
    }

    @SetPushoverSettingsOperation
    @PutMapping(
            path = NotificationSettingsPaths.PUSHOVER,
            consumes = MediaType.APPLICATION_JSON_VALUE,
            produces = MediaType.APPLICATION_JSON_VALUE)
    PushoverSettingsResponse setPushover(@Valid @RequestBody PushoverSettingsRequest request, CurrentUser user) {
        PersonId person = personIdOf(user);
        var updated = settings.savePushover(person, request.applicationToken(), request.userKey());

        return PushoverSettingsResponse.from(updated);
    }

    @DeletePushoverSettingsOperation
    @DeleteMapping(path = NotificationSettingsPaths.PUSHOVER)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void deletePushover(CurrentUser user) {
        settings.deletePushover(personIdOf(user));
    }

    @TestPushoverOperation
    @PostMapping(path = NotificationSettingsPaths.PUSHOVER_TEST)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void testPushover(CurrentUser user) {
        settings.sendPushoverTest(personIdOf(user));
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}

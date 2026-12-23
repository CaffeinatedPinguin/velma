package dev.velma.testsupport;

import dev.velma.notifications.NotificationChannel;
import dev.velma.notifications.NotificationMessage;
import dev.velma.notifications.SendResult;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * A {@link NotificationChannel} for integration tests. It records one send per relative URL and can
 * reject or throw for a chosen URL, which keeps delivery scenarios deterministic.
 */
public final class NotificationChannelProbe implements NotificationChannel {

    private final ConcurrentMap<String, AtomicInteger> sends = new ConcurrentHashMap<>();

    private final ConcurrentMap<String, Map<String, String>> parameters = new ConcurrentHashMap<>();

    private final Set<String> failingUrls = ConcurrentHashMap.newKeySet();

    private final Set<String> permanentFailureUrls = ConcurrentHashMap.newKeySet();

    private final Set<String> throwingUrls = ConcurrentHashMap.newKeySet();

    @Override
    public SendResult send(NotificationMessage message) {
        String url = message.relativeUrl();
        sends.computeIfAbsent(url, key -> new AtomicInteger()).incrementAndGet();
        parameters.put(url, message.parameters());
        if (throwingUrls.contains(url)) {
            throw new IllegalStateException("The test channel failed for " + url);
        }

        if (permanentFailureUrls.contains(url)) {
            return SendResult.permanentFailure("the test channel rejected the message permanently");
        }

        if (failingUrls.contains(url)) {
            return SendResult.failure("the test channel rejected the message");
        }

        return SendResult.success();
    }

    public void reset() {
        sends.clear();
        parameters.clear();
        failingUrls.clear();
        permanentFailureUrls.clear();
        throwingUrls.clear();
    }

    public void fail(String url) {
        failingUrls.add(url);
    }

    public void failPermanently(String url) {
        permanentFailureUrls.add(url);
    }

    public void stopFailing(String url) {
        failingUrls.remove(url);
    }

    public void throwFor(String url) {
        throwingUrls.add(url);
    }

    public void stopThrowing(String url) {
        throwingUrls.remove(url);
    }

    public int sends(String url) {
        AtomicInteger count = sends.get(url);
        return count == null ? 0 : count.get();
    }

    public Map<String, String> parameters(String url) {
        return parameters.getOrDefault(url, Map.of());
    }

    public int totalSends() {
        return sends.values().stream().mapToInt(AtomicInteger::get).sum();
    }
}

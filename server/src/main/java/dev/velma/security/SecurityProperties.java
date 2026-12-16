package dev.velma.security;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;

/** Instance settings of the login flows and the absolute session age. */
@ConfigurationProperties(prefix = "velma.security")
public record SecurityProperties(String identityClaim, Duration sessionMaxAge) {}

package dev.velma.identity.profile;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;

/** Registers the instance time settings; the default value lives in application.yml (ADR 0006). */
@Configuration(proxyBeanMethods = false)
@EnableConfigurationProperties(TimeProperties.class)
class TimeConfiguration {}

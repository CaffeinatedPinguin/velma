package dev.velma.identity.profile;

import java.time.ZoneId;
import org.springframework.boot.context.properties.ConfigurationProperties;

/** Instance settings of the identity module; the zone is the fallback of every person. */
@ConfigurationProperties(prefix = "velma.time")
public record TimeProperties(ZoneId zone) {}

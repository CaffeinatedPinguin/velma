package dev.velma.payments;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;

/** Registers the operator settings of the payments module. */
@Configuration(proxyBeanMethods = false)
@EnableConfigurationProperties({PaymentProperties.class, PaymentReminderProperties.class, PaymentTaskProperties.class})
class PaymentConfiguration {}

package dev.velma.tasks;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;

/** Registers the operator settings of the task reminder run. */
@Configuration(proxyBeanMethods = false)
@EnableConfigurationProperties(TaskReminderProperties.class)
class TaskReminderConfiguration {}

package dev.velma;

import static org.assertj.core.api.Assertions.assertThat;
import static org.slf4j.LoggerFactory.getILoggerFactory;

import ch.qos.logback.classic.Logger;
import ch.qos.logback.classic.LoggerContext;
import ch.qos.logback.classic.PatternLayout;
import ch.qos.logback.classic.spi.ILoggingEvent;
import ch.qos.logback.core.read.ListAppender;
import dev.velma.testsupport.PostgresIntegrationTest;
import java.util.Objects;
import org.junit.jupiter.api.Test;
import org.springframework.core.env.Environment;

class LogMessageSanitizingTest extends PostgresIntegrationTest {

    private static final char LINE_SEPARATOR = 0x2028;

    private static final char RIGHT_TO_LEFT_OVERRIDE = 0x202E;

    private static final String MESSAGE =
            "before\nmiddle" + LINE_SEPARATOR + "between" + RIGHT_TO_LEFT_OVERRIDE + "after";

    @Test
    void replacesControlAndBidiCharactersWithQuestionMarks() {
        // given
        Environment environment = bean(Environment.class);
        String pattern = Objects.requireNonNull(environment.getProperty("logging.pattern.console"));
        LoggerContext context = (LoggerContext) getILoggerFactory();
        ListAppender<ILoggingEvent> appender = new ListAppender<>();
        appender.setContext(context);
        appender.start();
        Logger logger = context.getLogger(LogMessageSanitizingTest.class);

        // when
        logger.addAppender(appender);
        logger.info(MESSAGE);
        logger.detachAppender(appender);

        // then
        ILoggingEvent event = appender.list.get(0);
        PatternLayout layout = layout(context, pattern);
        String rendered = layout.doLayout(event);
        String line = rendered.stripTrailing();
        assertThat(line).doesNotContain("\n");
        assertThat(line).doesNotContain(String.valueOf(LINE_SEPARATOR));
        assertThat(line).doesNotContain(String.valueOf(RIGHT_TO_LEFT_OVERRIDE));
        assertThat(line).contains("before?middle?between?after");
        long lineCount = line.lines().count();
        assertThat(lineCount).isEqualTo(1L);
    }

    private PatternLayout layout(LoggerContext context, String pattern) {
        PatternLayout layout = new PatternLayout();
        layout.setContext(context);
        layout.setPattern(pattern);
        layout.start();
        return layout;
    }
}

package fixtures.errors;

import dev.velma.web.ErrorCode;
import org.springframework.http.HttpStatus;

/** A test-only error code catalog that proves a new enum joins the wire set. */
public enum TestError implements ErrorCode {
    TEST_CODE(HttpStatus.BAD_REQUEST, "A test-only error."),
    TEST_CONSTRAINT(HttpStatus.BAD_REQUEST, "A test-only constraint error.");

    private final HttpStatus status;

    private final String detail;

    TestError(HttpStatus status, String detail) {
        this.status = status;
        this.detail = detail;
    }

    @Override
    public HttpStatus getStatus() {
        return status;
    }

    @Override
    public String getDetail() {
        return detail;
    }
}

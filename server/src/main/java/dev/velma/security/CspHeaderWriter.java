package dev.velma.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.HeadersConfigurer;
import org.springframework.security.web.header.HeaderWriter;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter.ReferrerPolicy;

/**
 * Writes the security headers of every surface. The attachment download is the only surface that
 * runs in the sandbox instead of the application CSP (ADR 0005, ADR 0011).
 */
final class CspHeaderWriter implements HeaderWriter {

    private static final String CONTENT_SECURITY_POLICY =
            "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'";

    private static final String SANDBOX_POLICY = "sandbox";

    private static final String CONTENT_SECURITY_POLICY_HEADER = "Content-Security-Policy";

    private static final String FILE_DOWNLOAD_PATH = "/api/v1/files/";

    private static final String PERMISSIONS_POLICY = "camera=(), microphone=(), geolocation=()";

    private CspHeaderWriter() {}

    static void apply(HeadersConfigurer<HttpSecurity> headers) {
        headers.addHeaderWriter(new CspHeaderWriter());
        headers.referrerPolicy(referrer -> referrer.policy(ReferrerPolicy.NO_REFERRER));
        headers.permissionsPolicyHeader(permissions -> permissions.policy(PERMISSIONS_POLICY));
    }

    @Override
    public void writeHeaders(HttpServletRequest request, HttpServletResponse response) {
        String policy = isFileDownload(request) ? SANDBOX_POLICY : CONTENT_SECURITY_POLICY;
        response.setHeader(CONTENT_SECURITY_POLICY_HEADER, policy);
    }

    private static boolean isFileDownload(HttpServletRequest request) {
        return request.getRequestURI().startsWith(FILE_DOWNLOAD_PATH);
    }
}

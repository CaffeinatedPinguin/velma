// This file is generated, do not edit.
// Source: api/openapi/public.json

export interface paths {
    "/api/v1/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Return the authenticated person */
        get: operations["getMe"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        ApiException: {
            /** @enum {string} */
            code: "bad_request" | "validation_failed" | "invalid_body" | "unknown_field" | "invalid_sort" | "unauthenticated" | "forbidden" | "not_found" | "method_not_allowed" | "not_acceptable" | "unsupported_media_type" | "payload_too_large" | "too_many_requests" | "internal_error";
            detail: string;
            errors: {
                code: string;
                params: {
                    [key: string]: unknown;
                };
                pointer: string;
            }[];
            /** Format: uri */
            instance?: string;
            params?: {
                [key: string]: unknown;
            };
            /** Format: int32 */
            status: number;
            title: string;
            /** Format: uri */
            type: string;
        };
        ApiFieldError: {
            code: string;
            params: {
                [key: string]: unknown;
            };
            pointer: string;
        };
        MeResponse: {
            /** @description The display name stored at the first login */
            displayName: string;
            /**
             * Format: uuid
             * @description The person identifier
             */
            id: string;
            /**
             * @description How the person signed in
             * @enum {string}
             */
            loginMethod: "OIDC";
        };
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    getMe: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MeResponse"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Too many requests. */
            429: {
                headers: {
                    /** @description Seconds to wait before retrying. */
                    "Retry-After"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
}

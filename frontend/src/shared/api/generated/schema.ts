// This file is generated, do not edit.
// Source: api/openapi/public.json

export type paths = Record<string, never>;
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        ApiException: {
            /** @enum {string} */
            code: "bad_request" | "validation_failed" | "invalid_body" | "unknown_field" | "invalid_sort" | "unauthenticated" | "forbidden" | "not_found" | "method_not_allowed" | "not_acceptable" | "unsupported_media_type" | "version_conflict" | "payload_too_large" | "too_many_requests" | "internal_error";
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
        PageResponse: {
            items: {
                [key: string]: unknown;
            }[];
            /** Format: int32 */
            page: number;
            /** Format: int32 */
            size: number;
            /** Format: int64 */
            totalElements: number;
            /** Format: int32 */
            totalPages: number;
        };
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export type operations = Record<string, never>;

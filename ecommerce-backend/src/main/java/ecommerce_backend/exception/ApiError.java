package ecommerce_backend.exception;

import java.util.Map;

/** Uniform error body: { "status": 400, "message": "...", "errors": { field: message } } */
public record ApiError(int status, String message, Map<String, String> errors) {
}

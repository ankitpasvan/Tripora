package com.tripora.common;

/** Thrown when authentication fails or a token is invalid/expired. Maps to 401. */
public class UnauthorizedException extends RuntimeException {

    public UnauthorizedException(String message) {
        super(message);
    }
}

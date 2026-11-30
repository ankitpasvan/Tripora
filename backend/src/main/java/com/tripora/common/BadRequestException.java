package com.tripora.common;

/** Thrown for invalid input / business-rule violations. Maps to 400. */
public class BadRequestException extends RuntimeException {

    public BadRequestException(String message) {
        super(message);
    }
}

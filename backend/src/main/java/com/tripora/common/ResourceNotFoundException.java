package com.tripora.common;

/** Thrown when a requested resource does not exist (or is not owned by the caller). Maps to 404. */
public class ResourceNotFoundException extends RuntimeException {

    public ResourceNotFoundException(String message) {
        super(message);
    }
}

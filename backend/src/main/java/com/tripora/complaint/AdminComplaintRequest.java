package com.tripora.complaint;

/**
 * Admin update payload: a response to the passenger and/or a new status.
 * At least one of the two fields must be supplied (enforced in the service).
 */
public record AdminComplaintRequest(
        String adminResponse,
        ComplaintStatus status
) {
}

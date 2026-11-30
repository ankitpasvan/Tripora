package com.tripora.user;

/** Application roles. {@code ADMIN} can access {@code /api/admin/**}; {@code USER} is a traveller. */
public enum Role {
    USER,
    ADMIN
}

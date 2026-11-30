package com.tripora.auth;

import com.tripora.user.User;

/**
 * Sends account emails. The default implementation is a DEMO sender that
 * logs the link to the console (no real email leaves the server). Swap it
 * for an SMTP/Resend implementation in production by providing another
 * {@code EmailService} bean — no auth code changes needed.
 */
public interface EmailService {

    void sendVerificationEmail(User user, String token);

    void sendPasswordResetEmail(User user, String token);
}

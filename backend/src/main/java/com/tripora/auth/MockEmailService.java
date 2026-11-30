package com.tripora.auth;

import com.tripora.user.User;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * DEMO email sender — logs the verification / reset link instead of
 * sending a real email. Links are shown in server logs only, never in API
 * responses. Replace with a real provider (e.g. Resend/SMTP) for production.
 */
@Service
public class MockEmailService implements EmailService {

    private static final Logger log = LoggerFactory.getLogger(MockEmailService.class);

    @Value("${app.frontend-url:http://localhost:3000}")
    private String frontendUrl;

    @Override
    public void sendVerificationEmail(User user, String token) {
        log.info("[DEMO EMAIL] To: {} | Verify your Tripora account: {}/verify-email?token={}",
                user.getEmail(), frontendUrl, token);
    }

    @Override
    public void sendPasswordResetEmail(User user, String token) {
        log.info("[DEMO EMAIL] To: {} | Reset your Tripora password: {}/reset-password?token={}",
                user.getEmail(), frontendUrl, token);
    }
}

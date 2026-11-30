package com.tripora.auth;

import com.tripora.common.BadRequestException;
import com.tripora.common.ConflictException;
import com.tripora.common.ResourceNotFoundException;
import com.tripora.common.UnauthorizedException;
import com.tripora.security.JwtProvider;
import com.tripora.security.UserPrincipal;
import com.tripora.user.Role;
import com.tripora.user.User;
import com.tripora.user.UserProfileDto;
import com.tripora.user.UserRepository;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

/**
 * Registration, login, email verification and password reset.
 *
 * <p>Forgot-password always returns the same generic message whether or
 * not the email exists, so the endpoint cannot be used to enumerate accounts.</p>
 */
@Service
public class AuthService {

    private static final Duration RESET_TOKEN_TTL = Duration.ofHours(1);
    private static final Duration VERIFY_TOKEN_TTL = Duration.ofHours(24);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtProvider jwtProvider;
    private final EmailService emailService;
    private final PasswordResetTokenRepository resetTokenRepository;
    private final EmailVerificationTokenRepository verificationTokenRepository;

    public AuthService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       AuthenticationManager authenticationManager,
                       JwtProvider jwtProvider,
                       EmailService emailService,
                       PasswordResetTokenRepository resetTokenRepository,
                       EmailVerificationTokenRepository verificationTokenRepository) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtProvider = jwtProvider;
        this.emailService = emailService;
        this.resetTokenRepository = resetTokenRepository;
        this.verificationTokenRepository = verificationTokenRepository;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = request.email().trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            throw new ConflictException("An account with this email already exists");
        }
        User user = new User(
                request.name().trim(),
                email,
                passwordEncoder.encode(request.password()),
                Role.USER);
        user = userRepository.save(user);
        issueVerificationToken(user);
        return AuthResponse.of(
                jwtProvider.generateToken(new UserPrincipal(user)),
                UserProfileDto.from(user));
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        Authentication authentication;
        try {
            authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(
                            request.email().trim().toLowerCase(), request.password()));
        } catch (BadCredentialsException e) {
            throw new UnauthorizedException("Invalid email or password");
        } catch (DisabledException e) {
            throw new UnauthorizedException("Your account has been disabled. Please contact support.");
        }
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return AuthResponse.of(jwtProvider.generateToken(principal), UserProfileDto.from(user));
    }

    @Transactional
    public void forgotPassword(ForgotPasswordRequest request) {
        String email = request.email().trim().toLowerCase();
        userRepository.findByEmail(email).ifPresent(user -> {
            resetTokenRepository.deleteByUserId(user.getId());
            PasswordResetToken token = new PasswordResetToken(
                    user, UUID.randomUUID().toString(), Instant.now().plus(RESET_TOKEN_TTL));
            resetTokenRepository.save(token);
            emailService.sendPasswordResetEmail(user, token.getToken());
        });
        // Generic response regardless of whether the email exists.
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        PasswordResetToken token = resetTokenRepository.findByToken(request.token())
                .orElseThrow(() -> new BadRequestException("Invalid or expired reset token"));
        if (token.isUsed() || token.isExpired()) {
            throw new BadRequestException("Invalid or expired reset token");
        }
        User user = token.getUser();
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
        token.setUsed(true);
        resetTokenRepository.save(token);
    }

    @Transactional
    public void verifyEmail(VerifyEmailRequest request) {
        EmailVerificationToken token = verificationTokenRepository.findByToken(request.token())
                .orElseThrow(() -> new BadRequestException("Invalid or expired verification token"));
        if (token.isUsed() || token.isExpired()) {
            throw new BadRequestException("Invalid or expired verification token");
        }
        User user = token.getUser();
        user.setEmailVerified(true);
        userRepository.save(user);
        token.setUsed(true);
        verificationTokenRepository.save(token);
    }

    @Transactional
    public void resendVerificationEmail(String email) {
        User user = userRepository.findByEmail(email.trim().toLowerCase())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        if (user.isEmailVerified()) {
            throw new BadRequestException("Email is already verified");
        }
        issueVerificationToken(user);
    }

    private void issueVerificationToken(User user) {
        verificationTokenRepository.deleteByUserId(user.getId());
        EmailVerificationToken token = new EmailVerificationToken(
                user, UUID.randomUUID().toString(), Instant.now().plus(VERIFY_TOKEN_TTL));
        verificationTokenRepository.save(token);
        emailService.sendVerificationEmail(user, token.getToken());
    }
}

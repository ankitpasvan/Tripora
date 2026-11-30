package com.tripora.payment;

import com.tripora.notification.NotificationService;
import com.tripora.notification.NotificationType;
import com.tripora.payment.dto.CreatePaymentRequest;
import com.tripora.payment.dto.VerifyPaymentRequest;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Payment orchestration. DEMO ONLY: Razorpay TEST mode when test keys are
 * configured, otherwise the deterministic mock provider. No live payments.
 */
@Service
public class PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);

    private final PaymentRepository paymentRepository;
    private final RazorpayTestProvider razorpayTestProvider;
    private final MockPaymentProvider mockPaymentProvider;
    private final NotificationService notificationService;

    public PaymentService(PaymentRepository paymentRepository,
                          RazorpayTestProvider razorpayTestProvider,
                          MockPaymentProvider mockPaymentProvider,
                          NotificationService notificationService) {
        this.paymentRepository = paymentRepository;
        this.razorpayTestProvider = razorpayTestProvider;
        this.mockPaymentProvider = mockPaymentProvider;
        this.notificationService = notificationService;
    }

    /**
     * Creates a payment. Replays of the same {@code idempotencyKey} return the
     * original payment instead of charging twice.
     */
    @Transactional
    public Payment createPayment(CreatePaymentRequest request, String authenticatedEmail) {
        return paymentRepository.findByIdempotencyKey(request.idempotencyKey())
                .map(existing -> {
                    log.info("Idempotent replay for key={} -> payment {}", request.idempotencyKey(), existing.getId());
                    return existing;
                })
                .orElseGet(() -> createNewPayment(request, authenticatedEmail));
    }

    private Payment createNewPayment(CreatePaymentRequest request, String authenticatedEmail) {
        Payment payment = new Payment();
        payment.setBookingRef(request.bookingRef());
        payment.setBookingType(request.bookingType());
        payment.setAmount(request.amount());
        payment.setCurrency("INR");
        payment.setMethod(request.method());
        payment.setStatus(PaymentStatus.INITIATED);
        payment.setIdempotencyKey(request.idempotencyKey());
        payment.setUserEmail(request.userEmail() != null && !request.userEmail().isBlank()
                ? request.userEmail() : authenticatedEmail);
        payment.setProvider(selectProvider().name());
        payment = paymentRepository.save(payment);

        PaymentProvider provider = selectProvider();
        try {
            payment.setProviderOrderId(provider.createOrder(request.amount(), request.bookingRef()));
        } catch (Exception e) {
            // Demo must stay usable even if the Razorpay test API is unreachable:
            // fall back to the mock provider and say so in the stored record.
            log.warn("Provider {} failed for payment {}; falling back to MOCK: {}",
                    provider.name(), payment.getId(), e.getMessage());
            payment.setProvider("MOCK_FALLBACK");
            payment.setProviderOrderId(mockPaymentProvider.createOrder(request.amount(), request.bookingRef()));
        }
        return paymentRepository.save(payment);
    }

    private PaymentProvider selectProvider() {
        return razorpayTestProvider.available() ? razorpayTestProvider : mockPaymentProvider;
    }

    /**
     * Verifies a payment after the client completes checkout.
     * For MOCK payments a missing signature is accepted (demo checkout);
     * a supplied mock signature must match the demo scheme. For Razorpay
     * TEST payments the signature is mandatory and must verify.
     */
    @Transactional
    public Payment verifyPayment(Long id, VerifyPaymentRequest request) {
        Payment payment = getById(id);
        if (payment.getStatus() == PaymentStatus.SUCCESS) {
            return payment;
        }
        boolean verified;
        if ("MOCK".equals(payment.getProvider()) || "MOCK_FALLBACK".equals(payment.getProvider())) {
            verified = request.signature() == null || request.signature().isBlank()
                    || mockPaymentProvider.verifySignature(payment.getProviderOrderId(),
                            request.providerPaymentId(), request.signature());
            if (verified && (request.providerPaymentId() != null && !request.providerPaymentId().isBlank())) {
                payment.setProviderRef(request.providerPaymentId());
            } else if (verified) {
                payment.setProviderRef(mockPaymentProvider.demoPaymentId());
            }
        } else {
            verified = razorpayTestProvider.verifySignature(
                    payment.getProviderOrderId(), request.providerPaymentId(), request.signature());
            if (verified) {
                payment.setProviderRef(request.providerPaymentId());
            }
        }
        if (!verified) {
            payment.setStatus(PaymentStatus.FAILED);
            paymentRepository.save(payment);
            throw new IllegalArgumentException("Payment signature verification failed");
        }
        payment.setStatus(PaymentStatus.SUCCESS);
        payment = paymentRepository.save(payment);
        notifyPaymentSuccess(payment);
        return payment;
    }

    @Transactional
    public Payment markFailed(Long id) {
        Payment payment = getById(id);
        if (payment.getStatus() == PaymentStatus.INITIATED) {
            payment.setStatus(PaymentStatus.FAILED);
            payment = paymentRepository.save(payment);
            notifyPaymentFailed(payment);
        }
        return payment;
    }

    /**
     * Outcome of a webhook call. The signature is verified first; a validly
     * signed event for an order Tripora does not know is a verified no-op
     * (webhooks must be idempotent and must not fail on unknown orders).
     */
    public record WebhookOutcome(boolean verified, boolean paymentUpdated, String event, String orderId) {
    }

    /**
     * Handles a Razorpay webhook. Verifies the HMAC-SHA256 signature over the
     * raw body against the {@code razorpay.webhook.secret} property; bad or
     * missing signatures are rejected before any state changes.
     *
     * @return outcome; {@code paymentUpdated} is true only when a known
     *         payment was marked SUCCESS by a {@code payment.captured} event
     */
    @Transactional
    public WebhookOutcome handleWebhook(String rawBody, String signature) {
        if (!razorpayTestProvider.verifyWebhookSignature(rawBody, signature)) {
            throw new IllegalArgumentException("Invalid webhook signature");
        }
        try {
            com.fasterxml.jackson.databind.ObjectMapper mapper = new com.fasterxml.jackson.databind.ObjectMapper();
            com.fasterxml.jackson.databind.JsonNode root = mapper.readTree(rawBody);
            String event = root.path("event").asText("");
            com.fasterxml.jackson.databind.JsonNode entity = root.path("payload").path("payment").path("entity");
            String orderId = entity.path("order_id").asText(null);
            String paymentId = entity.path("id").asText(null);
            if (orderId == null || !"payment.captured".equals(event)) {
                log.info("Ignoring Razorpay webhook event={} orderId={}", event, orderId);
                return new WebhookOutcome(true, false, event, orderId);
            }
            return paymentRepository.findByProviderOrderId(orderId)
                    .map(payment -> {
                        payment.setProviderRef(paymentId);
                        payment.setWebhookVerified(true);
                        payment.setStatus(PaymentStatus.SUCCESS);
                        payment = paymentRepository.save(payment);
                        notifyPaymentSuccess(payment);
                        return new WebhookOutcome(true, true, event, orderId);
                    })
                    .orElseGet(() -> {
                        // Valid signature, unknown order: verify-only no-op.
                        log.info("Valid webhook for unknown order {}; no payment updated", orderId);
                        return new WebhookOutcome(true, false, event, orderId);
                    });
        } catch (IllegalArgumentException e) {
            throw e;
        } catch (Exception e) {
            throw new IllegalStateException("Could not process Razorpay webhook", e);
        }
    }

    @Transactional(readOnly = true)
    public Payment getById(Long id) {
        return paymentRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Payment not found: " + id));
    }

    @Transactional(readOnly = true)
    public List<Payment> listByBooking(String bookingRef) {
        return paymentRepository.findByBookingRefOrderByCreatedAtDesc(bookingRef);
    }

    @Transactional(readOnly = true)
    public List<Payment> listMine(String userEmail) {
        return paymentRepository.findByUserEmailOrderByCreatedAtDesc(userEmail);
    }

    private void notifyPaymentSuccess(Payment payment) {
        if (payment.getUserEmail() == null) {
            return;
        }
        notificationService.notify(
                payment.getUserEmail(), NotificationType.PAYMENT_SUCCESS,
                "Payment successful (demo)",
                "Demo payment of ₹" + payment.getAmount() + " for booking " + payment.getBookingRef()
                        + " is complete. No real money was charged.",
                "PAYMENT", String.valueOf(payment.getId()));
    }

    private void notifyPaymentFailed(Payment payment) {
        if (payment.getUserEmail() == null) {
            return;
        }
        notificationService.notify(
                payment.getUserEmail(), NotificationType.PAYMENT_FAILED,
                "Payment failed (demo)",
                "Demo payment of ₹" + payment.getAmount() + " for booking " + payment.getBookingRef()
                        + " did not complete. Please retry.",
                "PAYMENT", String.valueOf(payment.getId()));
    }
}

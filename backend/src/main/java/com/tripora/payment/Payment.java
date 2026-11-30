package com.tripora.payment;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * A payment attempt for a train, flight or food booking.
 *
 * DEMO RULE: no real money ever moves. Payments run in Razorpay TEST mode
 * (when RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET are configured) or through the
 * deterministic {@link MockPaymentProvider}. Every API response carries
 * "demo": true and mode "TEST".
 */
@Entity
@Table(name = "payments", uniqueConstraints = {
        @UniqueConstraint(name = "uk_payments_idempotency_key", columnNames = "idempotency_key")
})
public class Payment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Reference of the booking being paid for (train PNR, flight booking ref, food order id). */
    @Column(name = "booking_ref", nullable = false, length = 64)
    private String bookingRef;

    @Enumerated(EnumType.STRING)
    @Column(name = "booking_type", nullable = false, length = 16)
    private BookingType bookingType;

    @Column(name = "amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    @Column(name = "currency", nullable = false, length = 8)
    private String currency = "INR";

    @Enumerated(EnumType.STRING)
    @Column(name = "method", nullable = false, length = 16)
    private PaymentMethod method;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 16)
    private PaymentStatus status = PaymentStatus.INITIATED;

    /** Client-supplied idempotency key; replays return the original payment. */
    @Column(name = "idempotency_key", nullable = false, unique = true, length = 128)
    private String idempotencyKey;

    /** Provider-side payment id (e.g. Razorpay pay_... or demo pay_demo_...). */
    @Column(name = "provider_ref", length = 128)
    private String providerRef;

    /** Provider-side order id (e.g. Razorpay order_... or demo order_demo_...). */
    @Column(name = "provider_order_id", length = 128)
    private String providerOrderId;

    /** Which provider handled this payment: RAZORPAY_TEST or MOCK. */
    @Column(name = "provider", nullable = false, length = 32)
    private String provider = "MOCK";

    /** True only when a webhook arrived with a verified HMAC signature. */
    @Column(name = "webhook_verified", nullable = false)
    private boolean webhookVerified = false;

    @Column(name = "user_email", length = 255)
    private String userEmail;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = createdAt;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getBookingRef() { return bookingRef; }
    public void setBookingRef(String bookingRef) { this.bookingRef = bookingRef; }
    public BookingType getBookingType() { return bookingType; }
    public void setBookingType(BookingType bookingType) { this.bookingType = bookingType; }
    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }
    public String getCurrency() { return currency; }
    public void setCurrency(String currency) { this.currency = currency; }
    public PaymentMethod getMethod() { return method; }
    public void setMethod(PaymentMethod method) { this.method = method; }
    public PaymentStatus getStatus() { return status; }
    public void setStatus(PaymentStatus status) { this.status = status; }
    public String getIdempotencyKey() { return idempotencyKey; }
    public void setIdempotencyKey(String idempotencyKey) { this.idempotencyKey = idempotencyKey; }
    public String getProviderRef() { return providerRef; }
    public void setProviderRef(String providerRef) { this.providerRef = providerRef; }
    public String getProviderOrderId() { return providerOrderId; }
    public void setProviderOrderId(String providerOrderId) { this.providerOrderId = providerOrderId; }
    public String getProvider() { return provider; }
    public void setProvider(String provider) { this.provider = provider; }
    public boolean isWebhookVerified() { return webhookVerified; }
    public void setWebhookVerified(boolean webhookVerified) { this.webhookVerified = webhookVerified; }
    public String getUserEmail() { return userEmail; }
    public void setUserEmail(String userEmail) { this.userEmail = userEmail; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}

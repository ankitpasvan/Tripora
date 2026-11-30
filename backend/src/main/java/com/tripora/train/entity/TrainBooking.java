package com.tripora.train.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

/**
 * A train booking made through Tripora.
 *
 * <p>DEMO RULE: the PNR always starts with {@code DEMO} (e.g.
 * {@code DEMO4839201574}) so a demo booking can never be mistaken for a real
 * IRCTC PNR. No real money moves; {@code refundStatus} is a demo record.</p>
 *
 * <p>The booking is created {@link BookingStatus#PENDING} with a 15-minute
 * hold ({@code holdExpiresAt}). It becomes {@code CONFIRMED} only via the
 * confirm step while the hold is alive; otherwise it lapses to
 * {@code CANCELLED} (lazy expiry on read + expiry check on confirm).</p>
 *
 * <p>Passengers are stored as a JSON array in {@code passengersJson} (the
 * passenger list is booking-owned data, not a separate aggregate).</p>
 *
 * <p>{@code userEmail} is the authenticated user's email (from the JWT
 * principal). It is deliberately a plain column, not a FK to the auth
 * module's user table, so the train module stays independently deployable
 * and testable.</p>
 */
@Entity
@Table(name = "train_bookings")
public class TrainBooking {

    /** Pending hold length: 15 minutes, matching the IRCTC hold convention. */
    public static final long HOLD_MINUTES = 15L;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "pnr", nullable = false, unique = true, length = 20)
    private String pnr;

    @Column(name = "user_email", nullable = false, length = 255)
    private String userEmail;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "train_id", nullable = false)
    private Train train;

    @Column(name = "journey_date", nullable = false)
    private LocalDate journeyDate;

    @Column(name = "travel_class", nullable = false, length = 5)
    private String travelClass;

    @Column(name = "passenger_count", nullable = false)
    private int passengerCount;

    @Column(name = "passengers_json", nullable = false, columnDefinition = "TEXT")
    private String passengersJson;

    @Column(name = "total_fare", nullable = false, precision = 10, scale = 2)
    private BigDecimal totalFare;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private BookingStatus status = BookingStatus.PENDING;

    /** Client-supplied idempotency key; a repeat POST returns the original. */
    @Column(name = "idempotency_key", nullable = false, unique = true, length = 100)
    private String idempotencyKey;

    @Column(name = "hold_expires_at")
    private Instant holdExpiresAt;

    @Column(name = "refund_amount", precision = 10, scale = 2)
    private BigDecimal refundAmount;

    /** NONE, INITIATED, PROCESSED. */
    @Column(name = "refund_status", nullable = false, length = 30)
    private String refundStatus = "NONE";

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected TrainBooking() {
    }

    public TrainBooking(String pnr, String userEmail, Train train, LocalDate journeyDate,
                        String travelClass, int passengerCount, String passengersJson,
                        BigDecimal totalFare, String idempotencyKey, Instant holdExpiresAt) {
        this.pnr = pnr;
        this.userEmail = userEmail;
        this.train = train;
        this.journeyDate = journeyDate;
        this.travelClass = travelClass;
        this.passengerCount = passengerCount;
        this.passengersJson = passengersJson;
        this.totalFare = totalFare;
        this.status = BookingStatus.PENDING;
        this.idempotencyKey = idempotencyKey;
        this.holdExpiresAt = holdExpiresAt;
        this.refundStatus = "NONE";
    }

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        this.updatedAt = Instant.now();
    }

    /** True when a PENDING booking's 15-minute hold has lapsed. */
    public boolean isHoldExpired() {
        return status == BookingStatus.PENDING
                && holdExpiresAt != null
                && Instant.now().isAfter(holdExpiresAt);
    }

    public Long getId() {
        return id;
    }

    public String getPnr() {
        return pnr;
    }

    public void setPnr(String pnr) {
        this.pnr = pnr;
    }

    public String getUserEmail() {
        return userEmail;
    }

    public void setUserEmail(String userEmail) {
        this.userEmail = userEmail;
    }

    public Train getTrain() {
        return train;
    }

    public void setTrain(Train train) {
        this.train = train;
    }

    public LocalDate getJourneyDate() {
        return journeyDate;
    }

    public void setJourneyDate(LocalDate journeyDate) {
        this.journeyDate = journeyDate;
    }

    public String getTravelClass() {
        return travelClass;
    }

    public void setTravelClass(String travelClass) {
        this.travelClass = travelClass;
    }

    public int getPassengerCount() {
        return passengerCount;
    }

    public void setPassengerCount(int passengerCount) {
        this.passengerCount = passengerCount;
    }

    public String getPassengersJson() {
        return passengersJson;
    }

    public void setPassengersJson(String passengersJson) {
        this.passengersJson = passengersJson;
    }

    public BigDecimal getTotalFare() {
        return totalFare;
    }

    public void setTotalFare(BigDecimal totalFare) {
        this.totalFare = totalFare;
    }

    public BookingStatus getStatus() {
        return status;
    }

    public void setStatus(BookingStatus status) {
        this.status = status;
    }

    public String getIdempotencyKey() {
        return idempotencyKey;
    }

    public void setIdempotencyKey(String idempotencyKey) {
        this.idempotencyKey = idempotencyKey;
    }

    public Instant getHoldExpiresAt() {
        return holdExpiresAt;
    }

    public void setHoldExpiresAt(Instant holdExpiresAt) {
        this.holdExpiresAt = holdExpiresAt;
    }

    public BigDecimal getRefundAmount() {
        return refundAmount;
    }

    public void setRefundAmount(BigDecimal refundAmount) {
        this.refundAmount = refundAmount;
    }

    public String getRefundStatus() {
        return refundStatus;
    }

    public void setRefundStatus(String refundStatus) {
        this.refundStatus = refundStatus;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}

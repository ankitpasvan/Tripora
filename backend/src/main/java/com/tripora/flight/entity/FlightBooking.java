package com.tripora.flight.entity;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * A flight booking. The PNR is DEMO-prefixed (e.g. DEMO7XK2P9) whenever the
 * booking comes from the mock/demo provider — it must never be mistaken for
 * a real airline PNR. A snapshot of the flight is stored on the row so the
 * booking stays readable even if the schedule changes.
 *
 * userId is a plain column (no FK to the auth users table) so this module
 * stays independent of the auth worker's schema.
 */
@Entity
@Table(name = "flight_bookings")
public class FlightBooking {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** DEMO-prefixed PNR, e.g. DEMO7XK2P9. Unique. */
    @Column(nullable = false, unique = true, length = 10)
    private String pnr;

    /** Owner of the booking. UUID, matching the auth users table. */
    @Column(nullable = false)
    private UUID userId;

    /**
     * Seeded flight row, or null for a Duffel offer (offers are not rows in
     * the flights table; the flight snapshot on this row is authoritative).
     */
    @Column
    private Long flightId;

    @Column(nullable = false, length = 10)
    private String flightNumber;

    @Column(nullable = false, length = 3)
    private String airlineCode;

    @Column(nullable = false, length = 3)
    private String originCode;

    @Column(nullable = false, length = 3)
    private String destinationCode;

    @Column(nullable = false)
    private LocalDateTime departureTime;

    @Column(nullable = false)
    private LocalDateTime arrivalTime;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private FareFamily fareFamily;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private CabinClass cabinClass;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TripType tripType;

    /** Return-leg flight id for round trips; null otherwise. */
    private Long returnFlightId;

    @Column(nullable = false)
    private int passengersCount;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal totalAmount;

    @Column(nullable = false, length = 3)
    private String currency = "INR";

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private FlightBookingStatus status = FlightBookingStatus.CONFIRMED;

    /** DEMO_PAID for mock bookings; REFUNDED after a refund completes. */
    @Column(nullable = false, length = 20)
    private String paymentStatus = "DEMO_PAID";

    /** Idempotency key supplied by the client; unique per user. */
    @Column(nullable = false, unique = true, length = 64)
    private String idempotencyKey;

    /** Add-ons as a JSON object, e.g. {"EXTRA_BAGGAGE":1,"MEAL":2}. */
    @Column(columnDefinition = "TEXT")
    private String addonsJson;

    /** Comma-separated seat numbers, e.g. "12A,12B". */
    @Column(length = 100)
    private String seatNumbers;

    @Column(precision = 12, scale = 2)
    private BigDecimal refundAmount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private RefundStatus refundStatus = RefundStatus.NONE;

    /** Which provider produced this booking: MOCK / DUFFEL_TEST / DUFFEL_LIVE. */
    @Column(nullable = false, length = 20)
    private String provider = "MOCK";

    @Column(nullable = false)
    private LocalDateTime createdAt;

    @Column(nullable = false)
    private LocalDateTime updatedAt;

    private LocalDateTime cancelledAt;

    @OneToMany(mappedBy = "booking", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<FlightPassenger> passengers = new ArrayList<>();

    public FlightBooking() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getPnr() {
        return pnr;
    }

    public void setPnr(String pnr) {
        this.pnr = pnr;
    }

    public UUID getUserId() {
        return userId;
    }

    public void setUserId(UUID userId) {
        this.userId = userId;
    }

    public Long getFlightId() {
        return flightId;
    }

    public void setFlightId(Long flightId) {
        this.flightId = flightId;
    }

    public String getFlightNumber() {
        return flightNumber;
    }

    public void setFlightNumber(String flightNumber) {
        this.flightNumber = flightNumber;
    }

    public String getAirlineCode() {
        return airlineCode;
    }

    public void setAirlineCode(String airlineCode) {
        this.airlineCode = airlineCode;
    }

    public String getOriginCode() {
        return originCode;
    }

    public void setOriginCode(String originCode) {
        this.originCode = originCode;
    }

    public String getDestinationCode() {
        return destinationCode;
    }

    public void setDestinationCode(String destinationCode) {
        this.destinationCode = destinationCode;
    }

    public LocalDateTime getDepartureTime() {
        return departureTime;
    }

    public void setDepartureTime(LocalDateTime departureTime) {
        this.departureTime = departureTime;
    }

    public LocalDateTime getArrivalTime() {
        return arrivalTime;
    }

    public void setArrivalTime(LocalDateTime arrivalTime) {
        this.arrivalTime = arrivalTime;
    }

    public FareFamily getFareFamily() {
        return fareFamily;
    }

    public void setFareFamily(FareFamily fareFamily) {
        this.fareFamily = fareFamily;
    }

    public CabinClass getCabinClass() {
        return cabinClass;
    }

    public void setCabinClass(CabinClass cabinClass) {
        this.cabinClass = cabinClass;
    }

    public TripType getTripType() {
        return tripType;
    }

    public void setTripType(TripType tripType) {
        this.tripType = tripType;
    }

    public Long getReturnFlightId() {
        return returnFlightId;
    }

    public void setReturnFlightId(Long returnFlightId) {
        this.returnFlightId = returnFlightId;
    }

    public int getPassengersCount() {
        return passengersCount;
    }

    public void setPassengersCount(int passengersCount) {
        this.passengersCount = passengersCount;
    }

    public BigDecimal getTotalAmount() {
        return totalAmount;
    }

    public void setTotalAmount(BigDecimal totalAmount) {
        this.totalAmount = totalAmount;
    }

    public String getCurrency() {
        return currency;
    }

    public void setCurrency(String currency) {
        this.currency = currency;
    }

    public FlightBookingStatus getStatus() {
        return status;
    }

    public void setStatus(FlightBookingStatus status) {
        this.status = status;
    }

    public String getPaymentStatus() {
        return paymentStatus;
    }

    public void setPaymentStatus(String paymentStatus) {
        this.paymentStatus = paymentStatus;
    }

    public String getIdempotencyKey() {
        return idempotencyKey;
    }

    public void setIdempotencyKey(String idempotencyKey) {
        this.idempotencyKey = idempotencyKey;
    }

    public String getAddonsJson() {
        return addonsJson;
    }

    public void setAddonsJson(String addonsJson) {
        this.addonsJson = addonsJson;
    }

    public String getSeatNumbers() {
        return seatNumbers;
    }

    public void setSeatNumbers(String seatNumbers) {
        this.seatNumbers = seatNumbers;
    }

    public BigDecimal getRefundAmount() {
        return refundAmount;
    }

    public void setRefundAmount(BigDecimal refundAmount) {
        this.refundAmount = refundAmount;
    }

    public RefundStatus getRefundStatus() {
        return refundStatus;
    }

    public void setRefundStatus(RefundStatus refundStatus) {
        this.refundStatus = refundStatus;
    }

    public String getProvider() {
        return provider;
    }

    public void setProvider(String provider) {
        this.provider = provider;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }

    public LocalDateTime getCancelledAt() {
        return cancelledAt;
    }

    public void setCancelledAt(LocalDateTime cancelledAt) {
        this.cancelledAt = cancelledAt;
    }

    public List<FlightPassenger> getPassengers() {
        return passengers;
    }

    public void setPassengers(List<FlightPassenger> passengers) {
        this.passengers = passengers;
    }

    public void addPassenger(FlightPassenger passenger) {
        passenger.setBooking(this);
        this.passengers.add(passenger);
    }
}

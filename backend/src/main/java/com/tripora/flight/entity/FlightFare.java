package com.tripora.flight.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.math.BigDecimal;

/**
 * One fare family (VALUE / CLASSIC / FLEX) offered on a flight.
 * Mirrors the MakeMyTrip-style fare-family comparison table: baggage,
 * cancellation / change fees, seat and meal inclusion, per family.
 */
@Entity
@Table(name = "flight_fares",
        uniqueConstraints = @UniqueConstraint(columnNames = {"flight_id", "family"}))
public class FlightFare {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "flight_id", nullable = false)
    private Long flightId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private FareFamily family;

    /** Cabin baggage allowance in kg. */
    @Column(nullable = false)
    private int cabinBagKg;

    /** Check-in baggage allowance in kg. */
    @Column(nullable = false)
    private int checkinBagKg;

    /** Cancellation fee in INR (per passenger). */
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal cancelFee;

    /** Date-change fee in INR (per passenger). */
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal changeFee;

    @Column(nullable = false)
    private boolean seatIncluded;

    @Column(nullable = false)
    private boolean mealIncluded;

    /** Fare in INR for one adult in this family. */
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal price;

    public FlightFare() {
    }

    public FlightFare(Long flightId, FareFamily family, int cabinBagKg, int checkinBagKg,
                      BigDecimal cancelFee, BigDecimal changeFee,
                      boolean seatIncluded, boolean mealIncluded, BigDecimal price) {
        this.flightId = flightId;
        this.family = family;
        this.cabinBagKg = cabinBagKg;
        this.checkinBagKg = checkinBagKg;
        this.cancelFee = cancelFee;
        this.changeFee = changeFee;
        this.seatIncluded = seatIncluded;
        this.mealIncluded = mealIncluded;
        this.price = price;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getFlightId() {
        return flightId;
    }

    public void setFlightId(Long flightId) {
        this.flightId = flightId;
    }

    public FareFamily getFamily() {
        return family;
    }

    public void setFamily(FareFamily family) {
        this.family = family;
    }

    public int getCabinBagKg() {
        return cabinBagKg;
    }

    public void setCabinBagKg(int cabinBagKg) {
        this.cabinBagKg = cabinBagKg;
    }

    public int getCheckinBagKg() {
        return checkinBagKg;
    }

    public void setCheckinBagKg(int checkinBagKg) {
        this.checkinBagKg = checkinBagKg;
    }

    public BigDecimal getCancelFee() {
        return cancelFee;
    }

    public void setCancelFee(BigDecimal cancelFee) {
        this.cancelFee = cancelFee;
    }

    public BigDecimal getChangeFee() {
        return changeFee;
    }

    public void setChangeFee(BigDecimal changeFee) {
        this.changeFee = changeFee;
    }

    public boolean isSeatIncluded() {
        return seatIncluded;
    }

    public void setSeatIncluded(boolean seatIncluded) {
        this.seatIncluded = seatIncluded;
    }

    public boolean isMealIncluded() {
        return mealIncluded;
    }

    public void setMealIncluded(boolean mealIncluded) {
        this.mealIncluded = mealIncluded;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public void setPrice(BigDecimal price) {
        this.price = price;
    }
}

package com.tripora.train.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import java.math.BigDecimal;

/**
 * Base fare and total seat count for one travel class on one train.
 * Fares are demo fares from the seeded timetable (Flyway V3).
 */
@Entity
@Table(name = "train_class_fares",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_train_fares_train_class",
                columnNames = {"train_id", "travel_class"}))
public class TrainClassFare {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "train_id", nullable = false)
    private Train train;

    /** Class code, e.g. 1A, 2A, 3A, CC, EC, SL, 2S. */
    @Column(name = "travel_class", nullable = false, length = 5)
    private String travelClass;

    @Column(name = "fare", nullable = false, precision = 10, scale = 2)
    private BigDecimal fare;

    @Column(name = "total_seats", nullable = false)
    private int totalSeats;

    protected TrainClassFare() {
    }

    public TrainClassFare(Train train, String travelClass, BigDecimal fare, int totalSeats) {
        this.train = train;
        this.travelClass = travelClass;
        this.fare = fare;
        this.totalSeats = totalSeats;
    }

    public Long getId() {
        return id;
    }

    public Train getTrain() {
        return train;
    }

    public void setTrain(Train train) {
        this.train = train;
    }

    public String getTravelClass() {
        return travelClass;
    }

    public void setTravelClass(String travelClass) {
        this.travelClass = travelClass;
    }

    public BigDecimal getFare() {
        return fare;
    }

    public void setFare(BigDecimal fare) {
        this.fare = fare;
    }

    public int getTotalSeats() {
        return totalSeats;
    }

    public void setTotalSeats(int totalSeats) {
        this.totalSeats = totalSeats;
    }
}

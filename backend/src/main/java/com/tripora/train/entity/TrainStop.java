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

import java.time.LocalTime;

/**
 * One scheduled halt of a train. {@code arrivalTime} is null at the origin
 * and {@code departureTime} is null at the destination. {@code dayOffset}
 * is 0 on the departure day, 1 the next day, etc.
 */
@Entity
@Table(name = "train_stops",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_train_stops_train_sequence",
                columnNames = {"train_id", "sequence_number"}))
public class TrainStop {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "train_id", nullable = false)
    private Train train;

    @Column(name = "station_code", nullable = false, length = 10)
    private String stationCode;

    @Column(name = "sequence_number", nullable = false)
    private int sequenceNumber;

    @Column(name = "arrival_time")
    private LocalTime arrivalTime;

    @Column(name = "departure_time")
    private LocalTime departureTime;

    @Column(name = "halt_minutes", nullable = false)
    private int haltMinutes;

    @Column(name = "day_offset", nullable = false)
    private int dayOffset;

    /** Distance from the origin station in km (used for journey progress). */
    @Column(name = "distance_km", nullable = false)
    private int distanceKm;

    protected TrainStop() {
    }

    public TrainStop(Train train, String stationCode, int sequenceNumber,
                     LocalTime arrivalTime, LocalTime departureTime,
                     int haltMinutes, int dayOffset, int distanceKm) {
        this.train = train;
        this.stationCode = stationCode;
        this.sequenceNumber = sequenceNumber;
        this.arrivalTime = arrivalTime;
        this.departureTime = departureTime;
        this.haltMinutes = haltMinutes;
        this.dayOffset = dayOffset;
        this.distanceKm = distanceKm;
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

    public String getStationCode() {
        return stationCode;
    }

    public void setStationCode(String stationCode) {
        this.stationCode = stationCode;
    }

    public int getSequenceNumber() {
        return sequenceNumber;
    }

    public void setSequenceNumber(int sequenceNumber) {
        this.sequenceNumber = sequenceNumber;
    }

    public LocalTime getArrivalTime() {
        return arrivalTime;
    }

    public void setArrivalTime(LocalTime arrivalTime) {
        this.arrivalTime = arrivalTime;
    }

    public LocalTime getDepartureTime() {
        return departureTime;
    }

    public void setDepartureTime(LocalTime departureTime) {
        this.departureTime = departureTime;
    }

    public int getHaltMinutes() {
        return haltMinutes;
    }

    public void setHaltMinutes(int haltMinutes) {
        this.haltMinutes = haltMinutes;
    }

    public int getDayOffset() {
        return dayOffset;
    }

    public void setDayOffset(int dayOffset) {
        this.dayOffset = dayOffset;
    }

    public int getDistanceKm() {
        return distanceKm;
    }

    public void setDistanceKm(int distanceKm) {
        this.distanceKm = distanceKm;
    }
}

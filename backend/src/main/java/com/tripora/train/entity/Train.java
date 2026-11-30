package com.tripora.train.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalTime;
import java.util.Objects;

/**
 * A train service. Seeded demo timetable (Flyway V3).
 *
 * <p>Source/destination are stored as station <em>codes</em> (not FKs) on
 * purpose: the timetable is reference data and lookups stay trivial in both
 * the JPA layer and the Flyway seed inserts. {@link TrainStop} rows carry
 * the per-station schedule.</p>
 *
 * <p>{@code runningDays} is either {@code "DAILY"} or a comma-separated list
 * of day abbreviations, e.g. {@code "MON,TUE,WED,THU,FRI,SAT"}.</p>
 *
 * <p>{@code demo} is always {@code true} until a real IRCTC partner provider
 * replaces the mock timetable — see {@code com.tripora.rail}.</p>
 */
@Entity
@Table(name = "trains")
public class Train {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "number", nullable = false, unique = true, length = 10)
    private String number;

    @Column(name = "name", nullable = false, length = 120)
    private String name;

    @Column(name = "source_code", nullable = false, length = 10)
    private String sourceCode;

    @Column(name = "destination_code", nullable = false, length = 10)
    private String destinationCode;

    @Column(name = "departure_time", nullable = false)
    private LocalTime departureTime;

    @Column(name = "arrival_time", nullable = false)
    private LocalTime arrivalTime;

    /** Scheduled journey length in minutes (departure to arrival). */
    @Column(name = "duration_minutes", nullable = false)
    private int durationMinutes;

    @Column(name = "running_days", nullable = false, length = 50)
    private String runningDays;

    @Column(name = "train_type", nullable = false, length = 30)
    private String trainType;

    @Column(name = "pantry_available", nullable = false)
    private boolean pantryAvailable;

    /** True while the timetable comes from the seeded demo provider. */
    @Column(name = "demo", nullable = false)
    private boolean demo = true;

    protected Train() {
    }

    public Train(String number, String name, String sourceCode, String destinationCode,
                 LocalTime departureTime, LocalTime arrivalTime, int durationMinutes,
                 String runningDays, String trainType, boolean pantryAvailable) {
        this.number = number;
        this.name = name;
        this.sourceCode = sourceCode;
        this.destinationCode = destinationCode;
        this.departureTime = departureTime;
        this.arrivalTime = arrivalTime;
        this.durationMinutes = durationMinutes;
        this.runningDays = runningDays;
        this.trainType = trainType;
        this.pantryAvailable = pantryAvailable;
        this.demo = true;
    }

    /** True when this train runs on the given day of week (MON..SUN). */
    public boolean runsOn(String dayAbbreviation) {
        if (runningDays == null) {
            return false;
        }
        String days = runningDays.trim().toUpperCase();
        if ("DAILY".equals(days)) {
            return true;
        }
        for (String day : days.split(",")) {
            if (day.trim().equalsIgnoreCase(dayAbbreviation)) {
                return true;
            }
        }
        return false;
    }

    /** True when arrival is on a later calendar day than departure. */
    public boolean isOvernight() {
        return arrivalTime.isBefore(departureTime);
    }

    public Long getId() {
        return id;
    }

    public String getNumber() {
        return number;
    }

    public void setNumber(String number) {
        this.number = number;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getSourceCode() {
        return sourceCode;
    }

    public void setSourceCode(String sourceCode) {
        this.sourceCode = sourceCode;
    }

    public String getDestinationCode() {
        return destinationCode;
    }

    public void setDestinationCode(String destinationCode) {
        this.destinationCode = destinationCode;
    }

    public LocalTime getDepartureTime() {
        return departureTime;
    }

    public void setDepartureTime(LocalTime departureTime) {
        this.departureTime = departureTime;
    }

    public LocalTime getArrivalTime() {
        return arrivalTime;
    }

    public void setArrivalTime(LocalTime arrivalTime) {
        this.arrivalTime = arrivalTime;
    }

    public int getDurationMinutes() {
        return durationMinutes;
    }

    public void setDurationMinutes(int durationMinutes) {
        this.durationMinutes = durationMinutes;
    }

    public String getRunningDays() {
        return runningDays;
    }

    public void setRunningDays(String runningDays) {
        this.runningDays = runningDays;
    }

    public String getTrainType() {
        return trainType;
    }

    public void setTrainType(String trainType) {
        this.trainType = trainType;
    }

    public boolean isPantryAvailable() {
        return pantryAvailable;
    }

    public void setPantryAvailable(boolean pantryAvailable) {
        this.pantryAvailable = pantryAvailable;
    }

    public boolean isDemo() {
        return demo;
    }

    public void setDemo(boolean demo) {
        this.demo = demo;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof Train other)) return false;
        return Objects.equals(number, other.number);
    }

    @Override
    public int hashCode() {
        return Objects.hash(number);
    }
}

package com.tripora.flight.dto;

import com.tripora.flight.entity.CabinClass;
import com.tripora.flight.entity.FareFamily;
import com.tripora.flight.entity.TripType;
import java.util.List;
import java.util.Map;

/** Booking creation input. The idempotency key makes retries safe. */
public class FlightBookingRequest {

    private Long flightId;
    private Long returnFlightId;
    /** Travel date of the outbound flight (required — resolves the schedule). */
    private java.time.LocalDate departureDate;
    /** Travel date of the return flight (required when returnFlightId is set). */
    private java.time.LocalDate returnDate;
    private FareFamily fareFamily = FareFamily.VALUE;
    private CabinClass cabin = CabinClass.ECONOMY;
    private TripType tripType = TripType.ONE_WAY;
    private List<PassengerDto> passengers;
    /** Add-on code -> quantity, e.g. {"EXTRA_BAGGAGE":1,"MEAL":2}. */
    private Map<String, Integer> addons;
    /** Client-generated; resending the same key returns the original booking. */
    private String idempotencyKey;

    public Long getFlightId() {
        return flightId;
    }

    public void setFlightId(Long flightId) {
        this.flightId = flightId;
    }

    public Long getReturnFlightId() {
        return returnFlightId;
    }

    public void setReturnFlightId(Long returnFlightId) {
        this.returnFlightId = returnFlightId;
    }

    public java.time.LocalDate getDepartureDate() {
        return departureDate;
    }

    public void setDepartureDate(java.time.LocalDate departureDate) {
        this.departureDate = departureDate;
    }

    public java.time.LocalDate getReturnDate() {
        return returnDate;
    }

    public void setReturnDate(java.time.LocalDate returnDate) {
        this.returnDate = returnDate;
    }

    public FareFamily getFareFamily() {
        return fareFamily;
    }

    public void setFareFamily(FareFamily fareFamily) {
        this.fareFamily = fareFamily;
    }

    public CabinClass getCabin() {
        return cabin;
    }

    public void setCabin(CabinClass cabin) {
        this.cabin = cabin;
    }

    public TripType getTripType() {
        return tripType;
    }

    public void setTripType(TripType tripType) {
        this.tripType = tripType;
    }

    public List<PassengerDto> getPassengers() {
        return passengers;
    }

    public void setPassengers(List<PassengerDto> passengers) {
        this.passengers = passengers;
    }

    public Map<String, Integer> getAddons() {
        return addons;
    }

    public void setAddons(Map<String, Integer> addons) {
        this.addons = addons;
    }

    public String getIdempotencyKey() {
        return idempotencyKey;
    }

    public void setIdempotencyKey(String idempotencyKey) {
        this.idempotencyKey = idempotencyKey;
    }
}

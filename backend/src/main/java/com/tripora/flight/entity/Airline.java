package com.tripora.flight.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Airline master data. IATA designator is the natural key.
 */
@Entity
@Table(name = "airlines")
public class Airline {

    @Id
    @Column(length = 3)
    private String code;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(nullable = false, length = 100)
    private String country = "India";

    /** Public web check-in URL, shown to the traveller for real check-in. */
    @Column(length = 255)
    private String checkinUrl;

    public Airline() {
    }

    public Airline(String code, String name, String checkinUrl) {
        this.code = code;
        this.name = name;
        this.checkinUrl = checkinUrl;
    }

    public String getCode() {
        return code;
    }

    public void setCode(String code) {
        this.code = code;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getCountry() {
        return country;
    }

    public void setCountry(String country) {
        this.country = country;
    }

    public String getCheckinUrl() {
        return checkinUrl;
    }

    public void setCheckinUrl(String checkinUrl) {
        this.checkinUrl = checkinUrl;
    }
}

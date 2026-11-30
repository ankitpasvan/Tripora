package com.tripora.flight.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Airport master data. IATA code is the natural key.
 * Seeded by V5__flights.sql (major Indian airports).
 */
@Entity
@Table(name = "airports")
public class Airport {

    @Id
    @Column(length = 3)
    private String code;

    @Column(nullable = false, length = 100)
    private String city;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(length = 100)
    private String state;

    @Column(nullable = false, length = 100)
    private String country = "India";

    public Airport() {
    }

    public Airport(String code, String city, String name, String state) {
        this.code = code;
        this.city = city;
        this.name = name;
        this.state = state;
    }

    public String getCode() {
        return code;
    }

    public void setCode(String code) {
        this.code = code;
    }

    public String getCity() {
        return city;
    }

    public void setCity(String city) {
        this.city = city;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getState() {
        return state;
    }

    public void setState(String state) {
        this.state = state;
    }

    public String getCountry() {
        return country;
    }

    public void setCountry(String country) {
        this.country = country;
    }
}

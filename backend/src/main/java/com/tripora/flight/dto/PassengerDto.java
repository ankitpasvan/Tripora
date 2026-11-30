package com.tripora.flight.dto;

/** One traveller, used in both booking requests and responses. */
public class PassengerDto {

    private String firstName;
    private String lastName;
    private int age;
    private String gender;
    /** ADULT / CHILD / INFANT */
    private String type = "ADULT";
    private String seatNumber;

    public PassengerDto() {
    }

    public PassengerDto(String firstName, String lastName, int age, String gender,
                        String type, String seatNumber) {
        this.firstName = firstName;
        this.lastName = lastName;
        this.age = age;
        this.gender = gender;
        this.type = type;
        this.seatNumber = seatNumber;
    }

    public String getFirstName() {
        return firstName;
    }

    public void setFirstName(String firstName) {
        this.firstName = firstName;
    }

    public String getLastName() {
        return lastName;
    }

    public void setLastName(String lastName) {
        this.lastName = lastName;
    }

    public int getAge() {
        return age;
    }

    public void setAge(int age) {
        this.age = age;
    }

    public String getGender() {
        return gender;
    }

    public void setGender(String gender) {
        this.gender = gender;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public String getSeatNumber() {
        return seatNumber;
    }

    public void setSeatNumber(String seatNumber) {
        this.seatNumber = seatNumber;
    }
}

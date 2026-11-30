package com.tripora.train.entity;

/**
 * Travel classes offered on Indian trains.
 * Code is the value stored in the DB and exposed in the API.
 */
public enum TravelClass {

    FIRST_AC("1A", "First AC"),
    SECOND_AC("2A", "Second AC"),
    THIRD_AC("3A", "Third AC"),
    AC_CHAIR_CAR("CC", "AC Chair Car"),
    EXEC_CHAIR_CAR("EC", "Executive Chair Car"),
    SLEEPER("SL", "Sleeper"),
    SECOND_SITTING("2S", "Second Sitting");

    private final String code;
    private final String displayName;

    TravelClass(String code, String displayName) {
        this.code = code;
        this.displayName = displayName;
    }

    public String getCode() {
        return code;
    }

    public String getDisplayName() {
        return displayName;
    }

    public static TravelClass fromCode(String code) {
        if (code == null) {
            return null;
        }
        for (TravelClass value : values()) {
            if (value.code.equalsIgnoreCase(code.trim())) {
                return value;
            }
        }
        return null;
    }

    public static boolean isValid(String code) {
        return fromCode(code) != null;
    }
}

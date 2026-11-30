package com.tripora.food;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RestaurantRepository extends JpaRepository<Restaurant, UUID> {

    List<Restaurant> findByStationCodeAndActiveTrue(String stationCode);

    List<Restaurant> findByStationCodeAndVegOnlyTrueAndActiveTrue(String stationCode);
}

package com.tripora.food;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MenuItemRepository extends JpaRepository<MenuItem, UUID> {

    List<MenuItem> findByRestaurantIdAndAvailableTrueOrderByCategoryAscNameAsc(UUID restaurantId);

    List<MenuItem> findByRestaurantIdAndVegTrueAndAvailableTrue(UUID restaurantId);
}

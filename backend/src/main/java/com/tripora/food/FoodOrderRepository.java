package com.tripora.food;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FoodOrderRepository extends JpaRepository<FoodOrder, UUID> {

    Optional<FoodOrder> findByOrderNo(String orderNo);

    Optional<FoodOrder> findByOrderNoAndUserEmail(String orderNo, String userEmail);

    List<FoodOrder> findByUserEmailOrderByCreatedAtDesc(String userEmail);

    Optional<FoodOrder> findByIdempotencyKey(String idempotencyKey);
}

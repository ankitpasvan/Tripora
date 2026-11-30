package com.tripora.train.repository;

import com.tripora.train.entity.TrainBooking;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TrainBookingRepository extends JpaRepository<TrainBooking, Long> {

    Optional<TrainBooking> findByPnr(String pnr);

    Optional<TrainBooking> findByIdempotencyKey(String idempotencyKey);

    List<TrainBooking> findByUserEmailOrderByCreatedAtDesc(String userEmail);

    boolean existsByPnr(String pnr);
}

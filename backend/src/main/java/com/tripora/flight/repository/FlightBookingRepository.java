package com.tripora.flight.repository;

import com.tripora.flight.entity.FlightBooking;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FlightBookingRepository extends JpaRepository<FlightBooking, Long> {

    Optional<FlightBooking> findByPnr(String pnr);

    Optional<FlightBooking> findByPnrAndUserId(String pnr, UUID userId);

    Optional<FlightBooking> findByIdempotencyKeyAndUserId(String idempotencyKey, UUID userId);

    Page<FlightBooking> findByUserIdOrderByCreatedAtDesc(UUID userId, Pageable pageable);

    boolean existsByIdempotencyKeyAndUserId(String idempotencyKey, UUID userId);
}

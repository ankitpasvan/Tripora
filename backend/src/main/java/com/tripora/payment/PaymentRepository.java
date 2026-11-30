package com.tripora.payment;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

@Repository
public interface PaymentRepository extends JpaRepository<Payment, Long> {

    Optional<Payment> findByIdempotencyKey(String idempotencyKey);

    Optional<Payment> findByProviderOrderId(String providerOrderId);

    List<Payment> findByBookingRefOrderByCreatedAtDesc(String bookingRef);

    List<Payment> findByUserEmailOrderByCreatedAtDesc(String userEmail);

    List<Payment> findByStatusOrderByCreatedAtDesc(PaymentStatus status);

    @Query("SELECT COALESCE(SUM(p.amount), 0) FROM Payment p WHERE p.status = 'SUCCESS'")
    BigDecimal totalSuccessfulRevenue();

    long countByStatus(PaymentStatus status);
}

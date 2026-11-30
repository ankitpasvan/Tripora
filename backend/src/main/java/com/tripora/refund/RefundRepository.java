package com.tripora.refund;

import java.math.BigDecimal;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

@Repository
public interface RefundRepository extends JpaRepository<Refund, Long> {

    List<Refund> findByUserEmailOrderByCreatedAtDesc(String userEmail);

    List<Refund> findByStatusOrderByCreatedAtDesc(RefundStatus status);

    List<Refund> findByPaymentId(Long paymentId);

    long countByStatus(RefundStatus status);

    @Query("SELECT COALESCE(SUM(r.amount), 0) FROM Refund r WHERE r.status = 'COMPLETED'")
    BigDecimal totalCompletedRefunds();
}

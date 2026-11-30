package com.tripora.refund;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface RefundEventRepository extends JpaRepository<RefundEvent, Long> {

    List<RefundEvent> findByRefundIdOrderByCreatedAtAsc(Long refundId);
}

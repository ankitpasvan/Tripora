package com.tripora.complaint;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ComplaintRepository extends JpaRepository<Complaint, UUID> {

    Optional<Complaint> findByComplaintNo(String complaintNo);

    Optional<Complaint> findByComplaintNoAndUserEmail(String complaintNo, String userEmail);

    List<Complaint> findByUserEmailOrderByCreatedAtDesc(String userEmail);

    List<Complaint> findByStatusOrderByCreatedAtDesc(ComplaintStatus status);

    List<Complaint> findAllByOrderByCreatedAtDesc();
}

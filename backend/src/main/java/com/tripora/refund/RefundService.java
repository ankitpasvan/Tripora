package com.tripora.refund;

import com.tripora.notification.NotificationService;
import com.tripora.notification.NotificationType;
import com.tripora.payment.Payment;
import com.tripora.payment.PaymentRepository;
import com.tripora.payment.PaymentStatus;
import com.tripora.refund.dto.CreateRefundRequest;
import com.tripora.refund.dto.RefundResponse;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Refund lifecycle: user requests, admin processes / completes / rejects. */
@Service
public class RefundService {

    private final RefundRepository refundRepository;
    private final RefundEventRepository refundEventRepository;
    private final PaymentRepository paymentRepository;
    private final NotificationService notificationService;

    public RefundService(RefundRepository refundRepository,
                         RefundEventRepository refundEventRepository,
                         PaymentRepository paymentRepository,
                         NotificationService notificationService) {
        this.refundRepository = refundRepository;
        this.refundEventRepository = refundEventRepository;
        this.paymentRepository = paymentRepository;
        this.notificationService = notificationService;
    }

    @Transactional
    public RefundResponse requestRefund(CreateRefundRequest request, String userEmail) {
        Payment payment = paymentRepository.findById(request.paymentId())
                .orElseThrow(() -> new IllegalArgumentException("Payment not found: " + request.paymentId()));
        if (payment.getStatus() != PaymentStatus.SUCCESS) {
            throw new IllegalArgumentException("Only a successful payment can be refunded");
        }
        if (!userEmail.equals(payment.getUserEmail())) {
            throw new IllegalArgumentException("Payment does not belong to the current user");
        }
        if (request.amount().compareTo(payment.getAmount()) > 0) {
            throw new IllegalArgumentException("Refund amount cannot exceed the payment amount");
        }
        boolean openRefundExists = refundRepository.findByPaymentId(payment.getId()).stream()
                .anyMatch(r -> r.getStatus() == RefundStatus.REQUESTED || r.getStatus() == RefundStatus.PROCESSING);
        if (openRefundExists) {
            throw new IllegalArgumentException("An open refund already exists for this payment");
        }
        Refund refund = new Refund();
        refund.setPaymentId(payment.getId());
        refund.setBookingRef(payment.getBookingRef());
        refund.setUserEmail(userEmail);
        refund.setAmount(request.amount());
        refund.setReason(request.reason());
        refund = refundRepository.save(refund);
        addEvent(refund, RefundStatus.REQUESTED, "Refund requested by user");
        return toResponse(refund);
    }

    /** Admin: move a REQUESTED refund into PROCESSING. */
    @Transactional
    public RefundResponse startProcessing(Long id, String adminNote) {
        return transition(id, RefundStatus.REQUESTED, RefundStatus.PROCESSING,
                adminNote, "Refund is being processed");
    }

    /** Admin: complete a PROCESSING refund (demo: records completion, no real money moves). */
    @Transactional
    public RefundResponse complete(Long id, String adminNote) {
        return transition(id, RefundStatus.PROCESSING, RefundStatus.COMPLETED,
                adminNote, "Refund completed (demo — no real money moved)");
    }

    /** Admin: reject a REQUESTED or PROCESSING refund. */
    @Transactional
    public RefundResponse reject(Long id, String adminNote) {
        Refund refund = getRefund(id);
        if (refund.getStatus() != RefundStatus.REQUESTED && refund.getStatus() != RefundStatus.PROCESSING) {
            throw new IllegalArgumentException("Only a requested or processing refund can be rejected");
        }
        refund.setStatus(RefundStatus.REJECTED);
        if (adminNote != null && !adminNote.isBlank()) {
            refund.setAdminNote(adminNote);
        }
        refund = refundRepository.save(refund);
        addEvent(refund, RefundStatus.REJECTED, adminNote);
        notify(refund, "Refund rejected",
                "Your demo refund of ₹" + refund.getAmount() + " for booking "
                        + refund.getBookingRef() + " was rejected."
                        + (adminNote != null ? " Reason: " + adminNote : ""));
        return toResponse(refund);
    }

    private RefundResponse transition(Long id, RefundStatus from, RefundStatus to,
                                      String adminNote, String message) {
        Refund refund = getRefund(id);
        if (refund.getStatus() != from) {
            throw new IllegalArgumentException(
                    "Refund must be " + from + " to move to " + to + " (current: " + refund.getStatus() + ")");
        }
        refund.setStatus(to);
        if (adminNote != null && !adminNote.isBlank()) {
            refund.setAdminNote(adminNote);
        }
        refund = refundRepository.save(refund);
        addEvent(refund, to, adminNote);
        notify(refund, "Refund update — " + to.name().toLowerCase(),
                "Your demo refund of ₹" + refund.getAmount() + " for booking "
                        + refund.getBookingRef() + " is now " + to.name().toLowerCase() + ". " + message);
        return toResponse(refund);
    }

    @Transactional(readOnly = true)
    public RefundResponse getById(Long id, String userEmail) {
        Refund refund = getRefund(id);
        if (userEmail != null && !userEmail.equals(refund.getUserEmail())) {
            throw new IllegalArgumentException("Refund does not belong to the current user");
        }
        return toResponse(refund);
    }

    @Transactional(readOnly = true)
    public List<RefundResponse> listMine(String userEmail) {
        return refundRepository.findByUserEmailOrderByCreatedAtDesc(userEmail).stream()
                .map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<RefundResponse> listAll(RefundStatus status) {
        List<Refund> refunds = status == null
                ? refundRepository.findAll()
                : refundRepository.findByStatusOrderByCreatedAtDesc(status);
        return refunds.stream().map(this::toResponse).toList();
    }

    private Refund getRefund(Long id) {
        return refundRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Refund not found: " + id));
    }

    private void addEvent(Refund refund, RefundStatus status, String note) {
        refundEventRepository.save(new RefundEvent(refund.getId(), status, note));
    }

    private RefundResponse toResponse(Refund refund) {
        return RefundResponse.from(refund,
                refundEventRepository.findByRefundIdOrderByCreatedAtAsc(refund.getId()));
    }

    private void notify(Refund refund, String title, String message) {
        notificationService.notify(refund.getUserEmail(), NotificationType.REFUND_UPDATE,
                title, message, "REFUND", String.valueOf(refund.getId()));
    }
}

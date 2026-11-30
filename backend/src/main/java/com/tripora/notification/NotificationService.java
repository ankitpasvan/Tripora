package com.tripora.notification;

import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Creates and reads in-app notifications. Used by payments, refunds, bookings and complaints. */
@Service
public class NotificationService {

    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);

    private final NotificationRepository notificationRepository;

    public NotificationService(NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    /** Creates a notification. Never throws: a failed notification must not break a booking/payment. */
    @Transactional
    public void notify(String userEmail, NotificationType type, String title,
                       String message, String refType, String refId) {
        try {
            if (userEmail == null || userEmail.isBlank()) {
                return;
            }
            Notification notification = new Notification();
            notification.setUserEmail(userEmail);
            notification.setType(type);
            notification.setTitle(title);
            notification.setMessage(message);
            notification.setRefType(refType);
            notification.setRefId(refId);
            notificationRepository.save(notification);
        } catch (Exception e) {
            log.warn("Failed to create notification for {}: {}", userEmail, e.getMessage());
        }
    }

    @Transactional(readOnly = true)
    public List<Notification> listMine(String userEmail) {
        return notificationRepository.findByUserEmailOrderByCreatedAtDesc(userEmail);
    }

    @Transactional(readOnly = true)
    public long unreadCount(String userEmail) {
        return notificationRepository.countByUserEmailAndReadFalse(userEmail);
    }

    @Transactional
    public Notification markRead(Long id, String userEmail) {
        Notification notification = notificationRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Notification not found: " + id));
        if (!userEmail.equals(notification.getUserEmail())) {
            throw new IllegalArgumentException("Notification does not belong to the current user");
        }
        notification.setRead(true);
        return notificationRepository.save(notification);
    }

    @Transactional
    public void markAllRead(String userEmail) {
        notificationRepository.findByUserEmailOrderByCreatedAtDesc(userEmail).stream()
                .filter(n -> !n.isRead())
                .forEach(n -> n.setRead(true));
    }
}

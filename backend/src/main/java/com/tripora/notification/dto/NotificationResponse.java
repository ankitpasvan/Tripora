package com.tripora.notification.dto;

import com.tripora.notification.Notification;
import com.tripora.notification.NotificationType;
import java.time.LocalDateTime;

public record NotificationResponse(
        Long id,
        NotificationType type,
        String title,
        String message,
        String refType,
        String refId,
        boolean read,
        LocalDateTime createdAt
) {
    public static NotificationResponse from(Notification n) {
        return new NotificationResponse(n.getId(), n.getType(), n.getTitle(), n.getMessage(),
                n.getRefType(), n.getRefId(), n.isRead(), n.getCreatedAt());
    }
}

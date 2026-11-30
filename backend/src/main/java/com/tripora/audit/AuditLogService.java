package com.tripora.audit;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Records admin actions. Never throws: auditing must not break the action itself. */
@Service
public class AuditLogService {

    private static final Logger log = LoggerFactory.getLogger(AuditLogService.class);

    private final AuditLogRepository auditLogRepository;

    public AuditLogService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    @Transactional
    public void log(String actorEmail, String action, String entityType, String entityId, String details) {
        try {
            auditLogRepository.save(new AuditLog(actorEmail, action, entityType, entityId, details));
        } catch (Exception e) {
            log.warn("Failed to write audit log for {} {}: {}", actorEmail, action, e.getMessage());
        }
    }
}

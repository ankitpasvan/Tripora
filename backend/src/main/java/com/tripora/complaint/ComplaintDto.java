package com.tripora.complaint;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** Public read model for a complaint. */
public record ComplaintDto(
        String complaintNo,
        String userEmail,
        ComplaintCategory category,
        String description,
        String relatedPnr,
        String relatedOrderNo,
        ComplaintStatus status,
        boolean escalated,
        String adminResponse,
        List<String> imagePaths,
        Instant createdAt,
        Instant updatedAt
) {
    public static ComplaintDto from(Complaint c, ObjectMapper mapper) {
        List<String> images;
        try {
            images = mapper.readValue(c.getImagePaths(),
                    new TypeReference<List<String>>() {
                    });
        } catch (Exception e) {
            images = List.of();
        }
        return new ComplaintDto(
                c.getComplaintNo(), c.getUserEmail(), c.getCategory(),
                c.getDescription(), c.getRelatedPnr(), c.getRelatedOrderNo(),
                c.getStatus(), c.isEscalated(), c.getAdminResponse(),
                images, c.getCreatedAt(), c.getUpdatedAt());
    }
}

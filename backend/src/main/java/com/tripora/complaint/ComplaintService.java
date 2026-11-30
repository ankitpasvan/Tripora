package com.tripora.complaint;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

/** Business logic for passenger complaints (user + admin sides). */
@Service
@Transactional
public class ComplaintService {

    private final ComplaintRepository complaints;
    private final FileStorageService fileStorage;
    private final ObjectMapper mapper;

    public ComplaintService(ComplaintRepository complaints,
                            FileStorageService fileStorage,
                            ObjectMapper mapper) {
        this.complaints = complaints;
        this.fileStorage = fileStorage;
        this.mapper = mapper;
    }

    public ComplaintDto fileComplaint(String userEmail,
                                      ComplaintCategory category,
                                      String description,
                                      String relatedPnr,
                                      String relatedOrderNo,
                                      List<MultipartFile> images) {
        if (category == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Complaint category is required");
        }
        if (description == null || description.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Complaint description is required");
        }
        if (description.length() > 5000) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Description must be at most 5000 characters");
        }

        List<String> storedImages = fileStorage.storeImages(images);

        Complaint complaint = new Complaint();
        complaint.setComplaintNo(generateComplaintNo());
        complaint.setUserEmail(userEmail);
        complaint.setCategory(category);
        complaint.setDescription(description.strip());
        complaint.setRelatedPnr(blankToNull(relatedPnr));
        complaint.setRelatedOrderNo(blankToNull(relatedOrderNo));
        complaint.setStatus(ComplaintStatus.OPEN);
        try {
            complaint.setImagePaths(mapper.writeValueAsString(storedImages));
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "Could not record uploaded images");
        }
        return ComplaintDto.from(complaints.save(complaint), mapper);
    }

    @Transactional(readOnly = true)
    public List<ComplaintDto> myComplaints(String userEmail) {
        return complaints.findByUserEmailOrderByCreatedAtDesc(userEmail).stream()
                .map(c -> ComplaintDto.from(c, mapper))
                .toList();
    }

    @Transactional(readOnly = true)
    public ComplaintDto getComplaint(String userEmail, String complaintNo) {
        Complaint complaint = complaints
                .findByComplaintNoAndUserEmail(complaintNo, userEmail)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Complaint not found"));
        return ComplaintDto.from(complaint, mapper);
    }

    @Transactional(readOnly = true)
    public List<ComplaintDto> listAllForAdmin(ComplaintStatus status) {
        List<Complaint> found = status == null
                ? complaints.findAllByOrderByCreatedAtDesc()
                : complaints.findByStatusOrderByCreatedAtDesc(status);
        return found.stream().map(c -> ComplaintDto.from(c, mapper)).toList();
    }

    @Transactional(readOnly = true)
    public ComplaintDto getForAdmin(String complaintNo) {
        return ComplaintDto.from(findByNo(complaintNo), mapper);
    }

    /** Admin responds and/or moves the complaint to a new status. */
    public ComplaintDto updateForAdmin(String complaintNo, AdminComplaintRequest request) {
        if ((request.adminResponse() == null || request.adminResponse().isBlank())
                && request.status() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Provide an admin response, a status, or both");
        }
        Complaint complaint = findByNo(complaintNo);
        if (request.adminResponse() != null && !request.adminResponse().isBlank()) {
            complaint.setAdminResponse(request.adminResponse().strip());
        }
        if (request.status() != null) {
            complaint.setStatus(request.status());
        }
        return ComplaintDto.from(complaints.save(complaint), mapper);
    }

    /** Admin escalation: flags the complaint and moves it to IN_PROGRESS. */
    public ComplaintDto escalate(String complaintNo) {
        Complaint complaint = findByNo(complaintNo);
        if (complaint.getStatus() == ComplaintStatus.CLOSED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "A closed complaint cannot be escalated");
        }
        complaint.setEscalated(true);
        complaint.setStatus(ComplaintStatus.IN_PROGRESS);
        return ComplaintDto.from(complaints.save(complaint), mapper);
    }

    public ComplaintDto resolve(String complaintNo) {
        Complaint complaint = findByNo(complaintNo);
        if (complaint.getStatus() == ComplaintStatus.CLOSED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Complaint is already closed");
        }
        complaint.setStatus(ComplaintStatus.RESOLVED);
        return ComplaintDto.from(complaints.save(complaint), mapper);
    }

    public ComplaintDto close(String complaintNo) {
        Complaint complaint = findByNo(complaintNo);
        complaint.setStatus(ComplaintStatus.CLOSED);
        return ComplaintDto.from(complaints.save(complaint), mapper);
    }

    private Complaint findByNo(String complaintNo) {
        return complaints.findByComplaintNo(complaintNo)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Complaint not found"));
    }

    private String generateComplaintNo() {
        for (int attempt = 0; attempt < 3; attempt++) {
            String candidate = "TRP-CMP-"
                    + UUID.randomUUID().toString().replace("-", "").substring(0, 8).toUpperCase();
            if (complaints.findByComplaintNo(candidate).isEmpty()) {
                return candidate;
            }
        }
        throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                "Could not generate a unique complaint number");
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.strip();
    }
}

package com.tripora.complaint;

import com.tripora.food.ApiResponses;
import java.util.List;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/**
 * Passenger complaint endpoints. Image evidence is optional: up to 5 images,
 * JPEG/PNG/WebP only, 5 MB each, stored under {@code uploads/complaints/}
 * with random UUID names.
 */
@RestController
@RequestMapping("/api/complaints")
public class ComplaintController {

    private final ComplaintService service;

    public ComplaintController(ComplaintService service) {
        this.service = service;
    }

    @PostMapping(consumes = "multipart/form-data")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Object>> fileComplaint(
            Authentication authentication,
            @RequestParam("category") ComplaintCategory category,
            @RequestParam("description") String description,
            @RequestParam(value = "relatedPnr", required = false) String relatedPnr,
            @RequestParam(value = "relatedOrderNo", required = false) String relatedOrderNo,
            @RequestParam(value = "images", required = false) List<MultipartFile> images) {
        ComplaintDto created = service.fileComplaint(
                authentication.getName(), category, description,
                relatedPnr, relatedOrderNo, images);
        return ApiResponses.created(created,
                "Complaint registered. Your complaint number is " + created.complaintNo());
    }

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Object>> myComplaints(Authentication authentication) {
        return ApiResponses.ok(service.myComplaints(authentication.getName()));
    }

    @GetMapping("/{complaintNo}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Object>> trackComplaint(
            Authentication authentication,
            @PathVariable("complaintNo") String complaintNo) {
        return ApiResponses.ok(service.getComplaint(authentication.getName(), complaintNo));
    }
}

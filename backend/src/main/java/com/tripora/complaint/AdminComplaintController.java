package com.tripora.complaint;

import com.tripora.food.ApiResponses;
import jakarta.validation.Valid;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Admin-only complaint management. Ordinary users must never reach these. */
@RestController
@RequestMapping("/api/admin/complaints")
@PreAuthorize("hasRole('ADMIN')")
public class AdminComplaintController {

    private final ComplaintService service;

    public AdminComplaintController(ComplaintService service) {
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> list(
            @RequestParam(value = "status", required = false) ComplaintStatus status) {
        return ApiResponses.ok(service.listAllForAdmin(status));
    }

    @GetMapping("/{complaintNo}")
    public ResponseEntity<Map<String, Object>> get(
            @PathVariable("complaintNo") String complaintNo) {
        return ApiResponses.ok(service.getForAdmin(complaintNo));
    }

    /** Reply to the passenger and/or change the status. */
    @PatchMapping("/{complaintNo}")
    public ResponseEntity<Map<String, Object>> respond(
            @PathVariable("complaintNo") String complaintNo,
            @Valid @RequestBody AdminComplaintRequest request) {
        return ApiResponses.ok(service.updateForAdmin(complaintNo, request),
                "Complaint updated");
    }

    /**
     * PUT alias of the PATCH above (SPEC.md: {@code PUT /api/admin/complaints/{id}}).
     * Same payload ({@code status, adminResponse}), same behaviour.
     */
    @PutMapping("/{complaintNo}")
    public ResponseEntity<Map<String, Object>> update(
            @PathVariable("complaintNo") String complaintNo,
            @Valid @RequestBody AdminComplaintRequest request) {
        return ApiResponses.ok(service.updateForAdmin(complaintNo, request),
                "Complaint updated");
    }

    /** Flag as escalated and move to IN_PROGRESS. */
    @PostMapping("/{complaintNo}/escalate")
    public ResponseEntity<Map<String, Object>> escalate(
            @PathVariable("complaintNo") String complaintNo) {
        return ApiResponses.ok(service.escalate(complaintNo), "Complaint escalated");
    }

    @PostMapping("/{complaintNo}/resolve")
    public ResponseEntity<Map<String, Object>> resolve(
            @PathVariable("complaintNo") String complaintNo) {
        return ApiResponses.ok(service.resolve(complaintNo), "Complaint resolved");
    }

    @PostMapping("/{complaintNo}/close")
    public ResponseEntity<Map<String, Object>> close(
            @PathVariable("complaintNo") String complaintNo) {
        return ApiResponses.ok(service.close(complaintNo), "Complaint closed");
    }
}

package com.tripora.passenger;

import com.tripora.common.ApiResponse;
import com.tripora.security.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

/** Saved travellers for the authenticated user. */
@RestController
@RequestMapping("/api/passengers")
public class PassengerController {

    private final PassengerService passengerService;

    public PassengerController(PassengerService passengerService) {
        this.passengerService = passengerService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<PassengerDto>>> listMine(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok(passengerService.listMine(principal)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<PassengerDto>> getMine(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.ok(passengerService.getMine(principal, id)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<PassengerDto>> create(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreatePassengerRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created(
                        passengerService.create(principal, request), "Traveller saved"));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<PassengerDto>> update(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @Valid @RequestBody UpdatePassengerRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(
                passengerService.update(principal, id, request), "Traveller updated"));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id) {
        passengerService.delete(principal, id);
        return ResponseEntity.ok(ApiResponse.ok(null, "Traveller deleted"));
    }
}

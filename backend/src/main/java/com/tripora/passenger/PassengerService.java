package com.tripora.passenger;

import com.tripora.common.ResourceNotFoundException;
import com.tripora.security.UserPrincipal;
import com.tripora.user.User;
import com.tripora.user.UserService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

/** CRUD for the authenticated user's saved travellers. All access is user-scoped. */
@Service
public class PassengerService {

    private final PassengerRepository passengerRepository;
    private final UserService userService;

    public PassengerService(PassengerRepository passengerRepository, UserService userService) {
        this.passengerRepository = passengerRepository;
        this.userService = userService;
    }

    @Transactional(readOnly = true)
    public List<PassengerDto> listMine(UserPrincipal principal) {
        return passengerRepository.findByUserIdOrderByCreatedAtAsc(principal.getId())
                .stream()
                .map(PassengerDto::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public PassengerDto getMine(UserPrincipal principal, UUID id) {
        return PassengerDto.from(findOwned(principal, id));
    }

    @Transactional
    public PassengerDto create(UserPrincipal principal, CreatePassengerRequest request) {
        User user = userService.findById(principal.getId());
        Passenger passenger = new Passenger();
        passenger.setUser(user);
        apply(passenger, request.fullName(), request.age(), request.gender(),
                request.berthPreference(), request.idProofType(),
                request.idProofNumber(), request.primary());
        return PassengerDto.from(passengerRepository.save(passenger));
    }

    @Transactional
    public PassengerDto update(UserPrincipal principal, UUID id, UpdatePassengerRequest request) {
        Passenger passenger = findOwned(principal, id);
        apply(passenger, request.fullName(), request.age(), request.gender(),
                request.berthPreference(), request.idProofType(),
                request.idProofNumber(), request.primary());
        return PassengerDto.from(passengerRepository.save(passenger));
    }

    @Transactional
    public void delete(UserPrincipal principal, UUID id) {
        passengerRepository.delete(findOwned(principal, id));
    }

    private Passenger findOwned(UserPrincipal principal, UUID id) {
        // Deliberately 404 (not 403) for another user's traveller: no existence leak.
        return passengerRepository.findByIdAndUserId(id, principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Passenger not found"));
    }

    private static void apply(Passenger passenger, String fullName, int age, String gender,
                              String berthPreference, String idProofType,
                              String idProofNumber, boolean primary) {
        passenger.setFullName(fullName.trim());
        passenger.setAge(age);
        passenger.setGender(gender);
        passenger.setBerthPreference(berthPreference == null ? "NO_PREFERENCE" : berthPreference);
        passenger.setIdProofType(idProofType);
        passenger.setIdProofNumber(idProofNumber);
        passenger.setPrimary(primary);
    }
}

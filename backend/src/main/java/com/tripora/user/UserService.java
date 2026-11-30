package com.tripora.user;

import com.tripora.common.ResourceNotFoundException;
import com.tripora.security.UserPrincipal;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

/** Profile read/update for the currently authenticated user. */
@Service
public class UserService {

    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public UserProfileDto getProfile(UserPrincipal principal) {
        return UserProfileDto.from(findById(principal.getId()));
    }

    @Transactional
    public UserProfileDto updateProfile(UserPrincipal principal, UpdateProfileRequest request) {
        User user = findById(principal.getId());
        user.setName(request.name());
        user.setPhone(request.phone());
        return UserProfileDto.from(userRepository.save(user));
    }

    @Transactional(readOnly = true)
    public User findById(UUID id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }
}

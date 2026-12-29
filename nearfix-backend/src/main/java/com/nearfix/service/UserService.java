package com.nearfix.service;

import com.nearfix.dto.user.ChangePasswordRequest;
import com.nearfix.dto.user.UpdateProfileRequest;
import com.nearfix.dto.user.UserResponse;
import com.nearfix.entity.User;
import com.nearfix.exception.BadRequestException;
import com.nearfix.exception.ConflictException;
import com.nearfix.exception.ResourceNotFoundException;
import com.nearfix.mapper.UserMapper;
import com.nearfix.repository.UserRepository;
import com.nearfix.util.PhoneUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final UserMapper userMapper;

    @Transactional(readOnly = true)
    public UserResponse getProfile(Long userId) {
        User user = findUser(userId);
        return userMapper.toResponse(user);
    }

    @Transactional
    public UserResponse updateProfile(Long userId, UpdateProfileRequest request) {
        User user = findUser(userId);

        if (request.name() != null && !request.name().isBlank()) {
            user.setName(request.name().trim());
        }

        if (request.phone() != null && !request.phone().isBlank()) {
            String nextPhone = PhoneUtils.normalizeIndianPhone(request.phone());
            if (nextPhone.length() != 10) {
                throw new BadRequestException("Enter a valid 10-digit Indian mobile number.");
            }
            if (!nextPhone.equals(user.getPhone())) {
                userRepository.findByPhone(nextPhone).ifPresent(other -> {
                    if (!other.getId().equals(userId)) {
                        throw new ConflictException("This mobile number is already linked to another account.");
                    }
                });
                user.setPhone(nextPhone);
                user.setPhoneVerified(true);
            }
        }

        if (request.email() != null) {
            String nextEmail = PhoneUtils.normalizeEmail(request.email());
            if (nextEmail != null) {
                userRepository.findByEmailIgnoreCase(nextEmail).ifPresent(other -> {
                    if (!other.getId().equals(userId)) {
                        throw new ConflictException("This email is already registered with another account.");
                    }
                });
            }
            user.setEmail(nextEmail);
        }

        if (request.avatarColor() != null && !request.avatarColor().isBlank()) {
            user.setAvatarColor(request.avatarColor().trim());
        }

        return userMapper.toResponse(userRepository.save(user));
    }

    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest request) {
        User user = findUser(userId);
        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new BadRequestException("Current password is incorrect.");
        }
        if (request.currentPassword().equals(request.newPassword())) {
            throw new BadRequestException("New password must be different from your current password.");
        }
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
    }

    @Transactional
    public void deleteAccount(Long userId) {
        User user = findUser(userId);
        userRepository.delete(user);
    }

    private User findUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User account not found."));
    }
}

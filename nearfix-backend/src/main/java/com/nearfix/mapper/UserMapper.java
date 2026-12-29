package com.nearfix.mapper;

import com.nearfix.dto.user.UserResponse;
import com.nearfix.entity.User;
import org.springframework.stereotype.Component;

@Component
public class UserMapper {

    public UserResponse toResponse(User user) {
        if (user == null) {
            return null;
        }
        return new UserResponse(
                user.getId(),
                user.getName(),
                user.getPhone(),
                user.getEmail(),
                user.getAvatarColor(),
                user.getRole(),
                user.isPhoneVerified(),
                user.getCreatedAt()
        );
    }
}

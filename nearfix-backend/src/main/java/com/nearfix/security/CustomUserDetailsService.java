package com.nearfix.security;

import com.nearfix.entity.User;
import com.nearfix.repository.UserRepository;
import com.nearfix.util.PhoneUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;

    @Override
    public UserDetails loadUserByUsername(String identifier) throws UsernameNotFoundException {
        String clean = identifier == null ? "" : identifier.trim();
        User user = clean.contains("@")
                ? userRepository.findByEmailIgnoreCase(clean.toLowerCase())
                        .orElseThrow(() -> new UsernameNotFoundException("User not found"))
                : userRepository.findByPhone(PhoneUtils.normalizeIndianPhone(clean))
                        .orElseThrow(() -> new UsernameNotFoundException("User not found"));
        return new UserPrincipal(user);
    }

    public UserPrincipal loadUserById(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new UsernameNotFoundException("User not found"));
        return new UserPrincipal(user);
    }
}

package com.nearfix.repository;

import com.nearfix.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByPhone(String phone);

    Optional<User> findByEmailIgnoreCase(String email);

    Optional<User> findByPhoneOrEmailIgnoreCase(String phone, String email);

    boolean existsByPhone(String phone);

    boolean existsByEmailIgnoreCase(String email);
}

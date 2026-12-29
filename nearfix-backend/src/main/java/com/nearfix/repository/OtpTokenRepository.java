package com.nearfix.repository;

import com.nearfix.entity.OtpToken;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface OtpTokenRepository extends JpaRepository<OtpToken, Long> {

    Optional<OtpToken> findTopByPhoneAndUsedFalseOrderByCreatedAtDesc(String phone);

    Optional<OtpToken> findTopByPhoneOrderByCreatedAtDesc(String phone);
}

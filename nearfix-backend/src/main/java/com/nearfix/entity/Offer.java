package com.nearfix.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "offers")
public class Offer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 150)
    private String title;

    @Column(nullable = false, length = 300)
    private String subtitle;

    @Column(nullable = false, length = 40)
    private String code;

    @Column(name = "gradient_start", nullable = false, length = 32)
    private String gradientStart;

    @Column(name = "gradient_end", nullable = false, length = 32)
    private String gradientEnd;

    @Builder.Default
    @Column(nullable = false)
    private boolean active = true;
}

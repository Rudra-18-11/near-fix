-- V2__create_schema.sql
-- Core relational schema for NearFix platform (MySQL 8 & H2 MySQL-mode compatible)

CREATE TABLE users (
    id BIGINT NOT NULL AUTO_INCREMENT,
    name VARCHAR(120) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    email VARCHAR(160) NULL,
    password_hash VARCHAR(255) NOT NULL,
    avatar_color VARCHAR(32) NOT NULL DEFAULT '#4F46E5',
    role VARCHAR(20) NOT NULL DEFAULT 'CUSTOMER',
    phone_verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT uk_users_phone UNIQUE (phone),
    CONSTRAINT uk_users_email UNIQUE (email)
);

CREATE TABLE otp_tokens (
    id BIGINT NOT NULL AUTO_INCREMENT,
    phone VARCHAR(20) NOT NULL,
    code_hash VARCHAR(255) NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    attempts INT NOT NULL DEFAULT 0,
    used BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
);
CREATE INDEX idx_otp_tokens_phone ON otp_tokens (phone);

CREATE TABLE categories (
    id BIGINT NOT NULL AUTO_INCREMENT,
    code VARCHAR(64) NOT NULL,
    name VARCHAR(100) NOT NULL,
    icon VARCHAR(64) NOT NULL,
    tint_color VARCHAR(32) NOT NULL,
    sort_order INT NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    CONSTRAINT uk_categories_code UNIQUE (code)
);

CREATE TABLE services (
    id BIGINT NOT NULL AUTO_INCREMENT,
    slug VARCHAR(80) NOT NULL,
    category_id BIGINT NOT NULL,
    name VARCHAR(150) NOT NULL,
    short_description VARCHAR(300) NOT NULL,
    full_description TEXT NOT NULL,
    starting_price DECIMAL(10, 2) NOT NULL,
    rating DECIMAL(3, 2) NOT NULL DEFAULT 0.00,
    review_count INT NOT NULL DEFAULT 0,
    duration_minutes INT NOT NULL DEFAULT 45,
    is_popular BOOLEAN NOT NULL DEFAULT FALSE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    PRIMARY KEY (id),
    CONSTRAINT uk_services_slug UNIQUE (slug),
    CONSTRAINT fk_services_category FOREIGN KEY (category_id) REFERENCES categories (id)
);
CREATE INDEX idx_services_category_name ON services (category_id, name);

CREATE TABLE service_inclusions (
    id BIGINT NOT NULL AUTO_INCREMENT,
    service_id BIGINT NOT NULL,
    type VARCHAR(20) NOT NULL,
    text VARCHAR(500) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_inclusions_service FOREIGN KEY (service_id) REFERENCES services (id) ON DELETE CASCADE
);
CREATE INDEX idx_inclusions_service ON service_inclusions (service_id);

CREATE TABLE pricing_options (
    id BIGINT NOT NULL AUTO_INCREMENT,
    service_id BIGINT NOT NULL,
    label VARCHAR(150) NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    duration_minutes INT NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_pricing_options_service FOREIGN KEY (service_id) REFERENCES services (id) ON DELETE CASCADE
);
CREATE INDEX idx_pricing_options_service ON pricing_options (service_id);

CREATE TABLE service_faqs (
    id BIGINT NOT NULL AUTO_INCREMENT,
    service_id BIGINT NOT NULL,
    question VARCHAR(300) NOT NULL,
    answer TEXT NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_faqs_service FOREIGN KEY (service_id) REFERENCES services (id) ON DELETE CASCADE
);
CREATE INDEX idx_faqs_service ON service_faqs (service_id);

CREATE TABLE offers (
    id BIGINT NOT NULL AUTO_INCREMENT,
    title VARCHAR(150) NOT NULL,
    subtitle VARCHAR(300) NOT NULL,
    code VARCHAR(40) NOT NULL,
    gradient_start VARCHAR(32) NOT NULL,
    gradient_end VARCHAR(32) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    PRIMARY KEY (id)
);

CREATE TABLE professionals (
    id BIGINT NOT NULL AUTO_INCREMENT,
    user_id BIGINT NULL,
    name VARCHAR(120) NOT NULL,
    primary_skill VARCHAR(150) NULL,
    avatar_color VARCHAR(32) NOT NULL DEFAULT '#4F46E5',
    rating DECIMAL(3, 2) NOT NULL DEFAULT 4.80,
    review_count INT NOT NULL DEFAULT 0,
    experience_years INT NOT NULL DEFAULT 1,
    visit_charge DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    is_verified BOOLEAN NOT NULL DEFAULT TRUE,
    is_available_today BOOLEAN NOT NULL DEFAULT TRUE,
    languages VARCHAR(255) NOT NULL DEFAULT 'English, Hindi',
    latitude DECIMAL(10, 7) NOT NULL,
    longitude DECIMAL(10, 7) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_professionals_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
);
CREATE INDEX idx_professionals_user ON professionals (user_id);

CREATE TABLE professional_services (
    professional_id BIGINT NOT NULL,
    service_id BIGINT NOT NULL,
    PRIMARY KEY (professional_id, service_id),
    CONSTRAINT fk_pro_services_pro FOREIGN KEY (professional_id) REFERENCES professionals (id) ON DELETE CASCADE,
    CONSTRAINT fk_pro_services_service FOREIGN KEY (service_id) REFERENCES services (id) ON DELETE CASCADE
);
CREATE INDEX idx_pro_services_service ON professional_services (service_id);

CREATE TABLE reviews (
    id BIGINT NOT NULL AUTO_INCREMENT,
    service_id BIGINT NOT NULL,
    professional_id BIGINT NULL,
    user_id BIGINT NOT NULL,
    rating INT NOT NULL,
    comment TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_reviews_service FOREIGN KEY (service_id) REFERENCES services (id) ON DELETE CASCADE,
    CONSTRAINT fk_reviews_pro FOREIGN KEY (professional_id) REFERENCES professionals (id) ON DELETE SET NULL,
    CONSTRAINT fk_reviews_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);
CREATE INDEX idx_reviews_service ON reviews (service_id);
CREATE INDEX idx_reviews_pro ON reviews (professional_id);
CREATE INDEX idx_reviews_user ON reviews (user_id);

CREATE TABLE addresses (
    id BIGINT NOT NULL AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    label VARCHAR(40) NOT NULL,
    line1 VARCHAR(200) NOT NULL,
    line2 VARCHAR(200) NOT NULL,
    landmark VARCHAR(200) NULL,
    city VARCHAR(100) NOT NULL,
    pincode VARCHAR(10) NOT NULL,
    latitude DECIMAL(10, 7) NULL,
    longitude DECIMAL(10, 7) NULL,
    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY (id),
    CONSTRAINT fk_addresses_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);
CREATE INDEX idx_addresses_user ON addresses (user_id);

CREATE TABLE coupons (
    id BIGINT NOT NULL AUTO_INCREMENT,
    code VARCHAR(40) NOT NULL,
    type VARCHAR(20) NOT NULL,
    coupon_value DECIMAL(10, 2) NOT NULL,
    min_order DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    max_discount DECIMAL(10, 2) NULL,
    expires_at TIMESTAMP NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    PRIMARY KEY (id),
    CONSTRAINT uk_coupons_code UNIQUE (code)
);

CREATE TABLE bookings (
    id BIGINT NOT NULL AUTO_INCREMENT,
    public_code VARCHAR(32) NOT NULL,
    user_id BIGINT NOT NULL,
    service_id BIGINT NOT NULL,
    pricing_option_id BIGINT NOT NULL,
    professional_id BIGINT NULL,
    address_id BIGINT NOT NULL,
    scheduled_date DATE NOT NULL,
    time_slot VARCHAR(40) NOT NULL,
    notes VARCHAR(500) NULL,
    status VARCHAR(32) NOT NULL,
    subtotal DECIMAL(10, 2) NOT NULL,
    visit_fee DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    tax DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    discount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    total DECIMAL(10, 2) NOT NULL,
    coupon_code VARCHAR(40) NULL,
    payment_method VARCHAR(32) NOT NULL,
    payment_status VARCHAR(32) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT uk_bookings_public_code UNIQUE (public_code),
    CONSTRAINT fk_bookings_user FOREIGN KEY (user_id) REFERENCES users (id),
    CONSTRAINT fk_bookings_service FOREIGN KEY (service_id) REFERENCES services (id),
    CONSTRAINT fk_bookings_pricing FOREIGN KEY (pricing_option_id) REFERENCES pricing_options (id),
    CONSTRAINT fk_bookings_pro FOREIGN KEY (professional_id) REFERENCES professionals (id),
    CONSTRAINT fk_bookings_address FOREIGN KEY (address_id) REFERENCES addresses (id)
);
CREATE INDEX idx_bookings_user_status_date ON bookings (user_id, status, scheduled_date);
CREATE INDEX idx_bookings_pro_date ON bookings (professional_id, scheduled_date);

CREATE TABLE booking_status_history (
    id BIGINT NOT NULL AUTO_INCREMENT,
    booking_id BIGINT NOT NULL,
    status VARCHAR(32) NOT NULL,
    at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_history_booking FOREIGN KEY (booking_id) REFERENCES bookings (id) ON DELETE CASCADE
);
CREATE INDEX idx_history_booking ON booking_status_history (booking_id);

CREATE TABLE payments (
    id BIGINT NOT NULL AUTO_INCREMENT,
    booking_id BIGINT NOT NULL,
    method VARCHAR(32) NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    status VARCHAR(32) NOT NULL,
    transaction_id VARCHAR(100) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_payments_booking FOREIGN KEY (booking_id) REFERENCES bookings (id) ON DELETE CASCADE
);
CREATE INDEX idx_payments_booking ON payments (booking_id);

CREATE TABLE support_tickets (
    id BIGINT NOT NULL AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    booking_id BIGINT NULL,
    subject VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'OPEN',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_tickets_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_tickets_booking FOREIGN KEY (booking_id) REFERENCES bookings (id) ON DELETE SET NULL
);
CREATE INDEX idx_tickets_user ON support_tickets (user_id);

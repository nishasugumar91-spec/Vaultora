CREATE DATABASE vaultora;
USE vaultora;
SELECT DATABASE();
CREATE TABLE users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,

    full_name VARCHAR(100) NOT NULL,

    email VARCHAR(150) NOT NULL UNIQUE,

    password VARCHAR(255) NOT NULL,

    role ENUM('USER', 'ADMIN') DEFAULT 'USER',

    account_status ENUM('ACTIVE', 'BLOCKED')
    DEFAULT 'ACTIVE',

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE categories (
    category_id INT AUTO_INCREMENT PRIMARY KEY,

    category_name VARCHAR(100) NOT NULL UNIQUE,

    description VARCHAR(255)
);
CREATE TABLE retailers (
    retailer_id INT AUTO_INCREMENT PRIMARY KEY,

    retailer_name VARCHAR(150) NOT NULL,

    contact_number VARCHAR(20),

    email VARCHAR(150),

    address VARCHAR(255)
);
CREATE TABLE products (
    product_id INT AUTO_INCREMENT PRIMARY KEY,

    user_id INT NOT NULL,

    category_id INT NOT NULL,

    retailer_id INT NULL,

    product_name VARCHAR(150) NOT NULL,

    brand VARCHAR(100),

    model_number VARCHAR(100),

    serial_number VARCHAR(150),

    purchase_date DATE NOT NULL,

    purchase_price DECIMAL(12,2),

    warranty_start_date DATE,

    warranty_end_date DATE,

    qr_token VARCHAR(64) NOT NULL UNIQUE,

    product_status ENUM(
        'ACTIVE',
        'EXPIRED',
        'UNDER_SERVICE'
    ) DEFAULT 'ACTIVE',

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id)
        REFERENCES users(user_id),

    FOREIGN KEY (category_id)
        REFERENCES categories(category_id),

    FOREIGN KEY (retailer_id)
        REFERENCES retailers(retailer_id),

    UNIQUE (serial_number),

    CHECK (
        purchase_price IS NULL OR purchase_price >= 0
    ),

    CHECK (
        warranty_end_date IS NULL
        OR warranty_start_date IS NULL
        OR warranty_end_date >= warranty_start_date
    )
);
CREATE TABLE warranty_documents (
    document_id INT AUTO_INCREMENT PRIMARY KEY,

    product_id INT NOT NULL,

    uploaded_by INT NOT NULL,

    file_name VARCHAR(255) NOT NULL,

    file_path VARCHAR(500) NOT NULL,

    extracted_text TEXT,

    extracted_serial_number VARCHAR(150),

    extracted_purchase_date DATE,

    extracted_warranty_end_date DATE,

    ocr_status ENUM(
        'PENDING',
        'COMPLETED',
        'FAILED'
    ) DEFAULT 'PENDING',

    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (product_id)
        REFERENCES products(product_id),

    FOREIGN KEY (uploaded_by)
        REFERENCES users(user_id)
);
CREATE TABLE warranty_verifications (
    verification_id INT AUTO_INCREMENT PRIMARY KEY,

    document_id INT NOT NULL,

    admin_id INT NOT NULL,

    verification_status ENUM(
        'PENDING',
        'APPROVED',
        'REJECTED'
    ) DEFAULT 'PENDING',

    remarks VARCHAR(500),

    verified_at TIMESTAMP NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (document_id)
        REFERENCES warranty_documents(document_id),

    FOREIGN KEY (admin_id)
        REFERENCES users(user_id)
);
CREATE TABLE warranty_renewals (
    renewal_id INT AUTO_INCREMENT PRIMARY KEY,

    product_id INT NOT NULL,

    old_expiry_date DATE NOT NULL,

    new_expiry_date DATE NOT NULL,

    renewal_date DATE NOT NULL,

    renewal_notes VARCHAR(500),

    document_id INT NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (product_id)
        REFERENCES products(product_id),

    FOREIGN KEY (document_id)
        REFERENCES warranty_documents(document_id),

    CHECK (new_expiry_date > old_expiry_date)
);
CREATE TABLE notifications (
    notification_id INT AUTO_INCREMENT PRIMARY KEY,

    user_id INT NOT NULL,

    product_id INT NULL,

    notification_type ENUM(
        'PRODUCT_ADDED',
        'WARRANTY_RENEWED',
        'WARRANTY_EXPIRING',
        'WARRANTY_EXPIRED',
        'VERIFICATION_UPDATE',
        'SERVICE_UPDATE'
    ) NOT NULL,

    message VARCHAR(500) NOT NULL,

    is_read BOOLEAN DEFAULT FALSE,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id)
        REFERENCES users(user_id),

    FOREIGN KEY (product_id)
        REFERENCES products(product_id)
);
drop table categories;
ALTER TABLE warranty_documents
ADD COLUMN document_type
ENUM('PRODUCT_REGISTRATION', 'WARRANTY_RENEWAL')
NOT NULL DEFAULT 'PRODUCT_REGISTRATION';
select * from warranty_documents;
ALTER TABLE warranty_documents
ADD COLUMN extracted_warranty_start_date DATE NULL;

USE vaultora;

CREATE TABLE warranty_email_reminders (
    reminder_id INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT NOT NULL,
    user_id INT NOT NULL,
    expiry_date DATE NOT NULL,

    reminder_stage ENUM(
        '30_DAY',
        '7_DAY',
        'EXPIRED'
    ) NOT NULL,

    sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    UNIQUE KEY unique_warranty_reminder (
        product_id,
        expiry_date,
        reminder_stage
    ),

    FOREIGN KEY (product_id)
        REFERENCES products(product_id)
        ON DELETE CASCADE,

    FOREIGN KEY (user_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE
);



CREATE DATABASE IF NOT EXISTS library_management CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE library_management;

-- 1. Users table
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('admin', 'student') NOT NULL DEFAULT 'student',
  status ENUM('active', 'blocked') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_role (role),
  INDEX idx_users_status (status)
) ENGINE=InnoDB;

-- 2. Students table
CREATE TABLE IF NOT EXISTS students (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  student_code VARCHAR(40) NOT NULL UNIQUE,
  phone VARCHAR(20) DEFAULT NULL,
  department VARCHAR(100) DEFAULT NULL,
  course VARCHAR(100) DEFAULT NULL,
  academic_year VARCHAR(30) DEFAULT NULL,
  address TEXT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_students_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_students_department (department)
) ENGINE=InnoDB;

-- 3. Authors table
CREATE TABLE IF NOT EXISTS authors (
  id INT AUTO_INCREMENT PRIMARY KEY,
  author_name VARCHAR(150) NOT NULL UNIQUE,
  biography TEXT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 4. Categories table
CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  category_name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 5. Books table
CREATE TABLE IF NOT EXISTS books (
  id INT AUTO_INCREMENT PRIMARY KEY,
  isbn VARCHAR(30) UNIQUE DEFAULT NULL,
  title VARCHAR(255) NOT NULL,
  author_id INT NOT NULL,
  category_id INT NOT NULL,
  publisher VARCHAR(150) DEFAULT NULL,
  publication_year INT DEFAULT NULL,
  description TEXT DEFAULT NULL,
  language VARCHAR(50) DEFAULT 'English',
  total_copies INT NOT NULL DEFAULT 1,
  available_copies INT NOT NULL DEFAULT 1,
  shelf_location VARCHAR(60) DEFAULT NULL,
  cover_image VARCHAR(255) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_books_author FOREIGN KEY (author_id) REFERENCES authors(id) ON DELETE RESTRICT,
  CONSTRAINT fk_books_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT,
  CONSTRAINT chk_books_copies CHECK (total_copies >= 0 AND available_copies >= 0 AND available_copies <= total_copies),
  INDEX idx_books_title (title),
  INDEX idx_books_author (author_id),
  INDEX idx_books_category (category_id)
) ENGINE=InnoDB;

-- 6. Book Requests table
CREATE TABLE IF NOT EXISTS book_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  book_id INT NOT NULL,
  request_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  status ENUM('Pending', 'Approved', 'Rejected', 'Issued', 'Cancelled') NOT NULL DEFAULT 'Pending',
  admin_remarks TEXT DEFAULT NULL,
  processed_by INT DEFAULT NULL,
  processed_at DATETIME DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_requests_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  CONSTRAINT fk_requests_book FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE RESTRICT,
  CONSTRAINT fk_requests_processor FOREIGN KEY (processed_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_requests_status (status),
  INDEX idx_requests_student (student_id)
) ENGINE=InnoDB;

-- 7. Book Issues table
CREATE TABLE IF NOT EXISTS book_issues (
  id INT AUTO_INCREMENT PRIMARY KEY,
  request_id INT DEFAULT NULL,
  student_id INT NOT NULL,
  book_id INT NOT NULL,
  issued_by INT NOT NULL,
  issue_date DATE NOT NULL,
  due_date DATE NOT NULL,
  status ENUM('Issued', 'Returned', 'Overdue') NOT NULL DEFAULT 'Issued',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_issues_request FOREIGN KEY (request_id) REFERENCES book_requests(id) ON DELETE SET NULL,
  CONSTRAINT fk_issues_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE RESTRICT,
  CONSTRAINT fk_issues_book FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE RESTRICT,
  CONSTRAINT fk_issues_issuer FOREIGN KEY (issued_by) REFERENCES users(id) ON DELETE RESTRICT,
  INDEX idx_issues_status (status),
  INDEX idx_issues_student (student_id),
  INDEX idx_issues_due_date (due_date)
) ENGINE=InnoDB;

-- 8. Book Returns table
CREATE TABLE IF NOT EXISTS book_returns (
  id INT AUTO_INCREMENT PRIMARY KEY,
  issue_id INT NOT NULL UNIQUE,
  returned_by INT NOT NULL,
  return_date DATE NOT NULL,
  `condition` ENUM('Good', 'Fair', 'Damaged', 'Lost') NOT NULL DEFAULT 'Good',
  remarks TEXT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_returns_issue FOREIGN KEY (issue_id) REFERENCES book_issues(id) ON DELETE RESTRICT,
  CONSTRAINT fk_returns_user FOREIGN KEY (returned_by) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 9. Fines table
CREATE TABLE IF NOT EXISTS fines (
  id INT AUTO_INCREMENT PRIMARY KEY,
  issue_id INT NOT NULL UNIQUE,
  student_id INT NOT NULL,
  overdue_days INT NOT NULL DEFAULT 0,
  fine_per_day DECIMAL(10, 2) NOT NULL DEFAULT 5.00,
  fine_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  payment_status ENUM('Unpaid', 'Paid') NOT NULL DEFAULT 'Unpaid',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_fines_issue FOREIGN KEY (issue_id) REFERENCES book_issues(id) ON DELETE RESTRICT,
  CONSTRAINT fk_fines_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE RESTRICT,
  INDEX idx_fines_status (payment_status),
  INDEX idx_fines_student (student_id)
) ENGINE=InnoDB;

-- 10. Payments table
CREATE TABLE IF NOT EXISTS payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  fine_id INT NOT NULL,
  student_id INT NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  payment_method ENUM('Cash', 'UPI', 'Card', 'NetBanking') NOT NULL DEFAULT 'Cash',
  payment_reference VARCHAR(100) DEFAULT NULL,
  paid_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  recorded_by INT NOT NULL,
  CONSTRAINT fk_payments_fine FOREIGN KEY (fine_id) REFERENCES fines(id) ON DELETE RESTRICT,
  CONSTRAINT fk_payments_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE RESTRICT,
  CONSTRAINT fk_payments_recorder FOREIGN KEY (recorded_by) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 11. Notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  title VARCHAR(150) NOT NULL,
  message TEXT NOT NULL,
  type ENUM('info', 'success', 'warning', 'danger') NOT NULL DEFAULT 'info',
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_notifications_user_read (user_id, is_read)
) ENGINE=InnoDB;

-- 12. Activity Logs table
CREATE TABLE IF NOT EXISTS activity_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT DEFAULT NULL,
  action VARCHAR(100) NOT NULL,
  description TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_logs_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_logs_created_at (created_at)
) ENGINE=InnoDB;

-- 13. Library Settings table
CREATE TABLE IF NOT EXISTS settings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  setting_key VARCHAR(80) NOT NULL UNIQUE,
  setting_value VARCHAR(255) NOT NULL,
  description VARCHAR(255) DEFAULT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Default settings
INSERT IGNORE INTO settings (setting_key, setting_value, description) VALUES
('borrowing_duration_days', '14', 'Default borrowing period in days'),
('fine_per_day', '5', 'Fine per overdue day in INR'),
('max_books_per_student', '5', 'Maximum active borrowed books per student');

-- Sample Categories
INSERT IGNORE INTO categories (category_name, description) VALUES
('Programming', 'Software development, algorithms, and coding languages'),
('Database', 'Relational and NoSQL database design and management'),
('Artificial Intelligence', 'AI, neural networks, and intelligent systems'),
('Machine Learning', 'Statistical learning, deep learning, and data science'),
('Mathematics', 'Linear algebra, calculus, discrete math, and statistics'),
('Science', 'Physics, chemistry, biology, and general science'),
('History', 'World history, civilizations, and historical studies'),
('Fiction', 'Classic and modern fiction literature');

-- Sample Authors
INSERT IGNORE INTO authors (author_name, biography) VALUES
('Robert C. Martin', 'Software engineer and author of Clean Code and Clean Architecture.'),
('Thomas H. Cormen', 'Professor of Computer Science and co-author of Introduction to Algorithms.'),
('Martin Kleppmann', 'Researcher in distributed systems and author of Designing Data-Intensive Applications.'),
('Ian Goodfellow', 'Computer scientist known for Generative Adversarial Networks and Deep Learning.'),
('Stuart Russell', 'Professor of Computer Science and co-author of Artificial Intelligence: A Modern Approach.'),
('Andrew Ng', 'Co-founder of Coursera and pioneer in machine learning education.');

-- Sample Books
INSERT IGNORE INTO books (isbn, title, author_id, category_id, publisher, publication_year, description, language, total_copies, available_copies, shelf_location) VALUES
('978-0132350884', 'Clean Code: A Handbook of Agile Software Craftsmanship', 1, 1, 'Prentice Hall', 2008, 'A guide to writing readable, maintainable, and clean software.', 'English', 6, 6, 'A-101'),
('978-0262033848', 'Introduction to Algorithms', 2, 1, 'MIT Press', 2009, 'Comprehensive textbook covering a broad range of algorithms in depth.', 'English', 5, 5, 'A-102'),
('978-1449373320', 'Designing Data-Intensive Applications', 3, 2, 'O''Reilly Media', 2017, 'The big ideas behind reliable, scalable, and maintainable systems.', 'English', 4, 4, 'B-201'),
('978-0262035613', 'Deep Learning', 4, 4, 'MIT Press', 2016, 'An introduction to a broad range of topics in deep learning.', 'English', 4, 4, 'C-301'),
('978-0134610993', 'Artificial Intelligence: A Modern Approach', 5, 3, 'Pearson', 2020, 'The leading textbook in Artificial Intelligence.', 'English', 5, 5, 'C-302'),
('978-0134494166', 'Clean Architecture', 1, 1, 'Prentice Hall', 2017, 'A craftsman''s guide to software structure and design.', 'English', 3, 3, 'A-103');

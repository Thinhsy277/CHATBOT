-- Schema & seed data for DMT-style student support chatbot

CREATE TABLE IF NOT EXISTS departments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    description TEXT,
    contact_email VARCHAR(120),
    contact_phone VARCHAR(30),
    office_location VARCHAR(120),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(120) UNIQUE,
    phone VARCHAR(20) UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('student','staff','admin') DEFAULT 'student',
    department_id INT,
    status ENUM('active','inactive','locked') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (department_id) REFERENCES departments(id)
);

CREATE TABLE IF NOT EXISTS faqs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    department_id INT,
    question VARCHAR(255) NOT NULL,
    answer TEXT NOT NULL,
    tags VARCHAR(255),
    visibility ENUM('public','internal') DEFAULT 'public',
    created_by INT,
    updated_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (department_id) REFERENCES departments(id),
    FOREIGN KEY (created_by) REFERENCES users(id),
    FOREIGN KEY (updated_by) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS quick_questions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    faq_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    display_order INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (faq_id) REFERENCES faqs(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS conversations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    department_id INT,
    subject VARCHAR(255),
    status ENUM('open','waiting','closed') DEFAULT 'open',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (department_id) REFERENCES departments(id)
);

CREATE TABLE IF NOT EXISTS messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    conversation_id INT NOT NULL,
    sender ENUM('user','bot','staff') NOT NULL,
    message_type ENUM('text','system') DEFAULT 'text',
    content TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS tickets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    department_id INT,
    category VARCHAR(120),
    subject VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    priority ENUM('low','normal','high','urgent') DEFAULT 'normal',
    status ENUM('open','in_progress','resolved','closed') DEFAULT 'open',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP NULL,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (department_id) REFERENCES departments(id)
);

CREATE TABLE IF NOT EXISTS ticket_updates (
    id INT AUTO_INCREMENT PRIMARY KEY,
    ticket_id INT NOT NULL,
    staff_id INT,
    note TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE CASCADE,
    FOREIGN KEY (staff_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS password_resets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    token VARCHAR(255) NOT NULL,
    expires_at DATETIME NOT NULL,
    used TINYINT(1) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Ensure legacy tables have the latest columns (safe on MySQL 8+)
ALTER TABLE users
    ADD COLUMN IF NOT EXISTS department_id INT NULL;

ALTER TABLE faqs
    ADD COLUMN IF NOT EXISTS department_id INT NULL,
    ADD COLUMN IF NOT EXISTS tags VARCHAR(255),
    ADD COLUMN IF NOT EXISTS visibility ENUM('public','internal') DEFAULT 'public',
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;

ALTER TABLE conversations
    ADD COLUMN IF NOT EXISTS department_id INT NULL;

ALTER TABLE tickets
    ADD COLUMN IF NOT EXISTS department_id INT NULL;

INSERT INTO departments (name, description, contact_email, contact_phone, office_location)
SELECT * FROM (
    SELECT 'Phòng Công tác Sinh viên', 'Hỗ trợ đời sống và kỷ luật sinh viên', 'ctsv@sv.hcmunre.edu.vn', '028-1234-1111', 'Tòa A-01'
) AS tmp
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE name = 'Phòng Công tác Sinh viên');

INSERT INTO departments (name, description, contact_email, contact_phone, office_location)
SELECT * FROM (
    SELECT 'Phòng Tài chính', 'Học phí và học bổng', 'finance@sv.hcmunre.edu.vn', '028-1234-2222', 'Tòa A-02'
) AS tmp
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE name = 'Phòng Tài chính');

INSERT INTO departments (name, description, contact_email, contact_phone, office_location)
SELECT * FROM (
    SELECT 'Phòng Tuyển sinh', 'Tư vấn tuyển sinh và giấy tờ', 'tuyensinh@sv.hcmunre.edu.vn', '028-1234-3333', 'Tòa A-03'
) AS tmp
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE name = 'Phòng Tuyển sinh');

INSERT INTO departments (name, description, contact_email, contact_phone, office_location)
SELECT * FROM (
    SELECT 'Quản trị kinh doanh', 'Khoa Quản trị kinh doanh - DMT', 'khoa.qtkd@sv.hcmunre.edu.vn', '028-7777-0001', 'DMT - Nhà B1'
) AS tmp
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE name = 'Quản trị kinh doanh');

INSERT INTO departments (name, description, contact_email, contact_phone, office_location)
SELECT * FROM (
    SELECT 'Bất động sản', 'Khoa Bất động sản - DMT', 'khoa.bds@sv.hcmunre.edu.vn', '028-7777-0002', 'DMT - Nhà B2'
) AS tmp
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE name = 'Bất động sản');

INSERT INTO departments (name, description, contact_email, contact_phone, office_location)
SELECT * FROM (
    SELECT 'Địa chất học', 'Khoa Địa chất học - DMT', 'khoa.dch@sv.hcmunre.edu.vn', '028-7777-0003', 'DMT - Nhà B3'
) AS tmp
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE name = 'Địa chất học');

INSERT INTO departments (name, description, contact_email, contact_phone, office_location)
SELECT * FROM (
    SELECT 'Khí tượng và Khí hậu học', 'Khoa Khí tượng & Khí hậu học - DMT', 'khoa.kthh@sv.hcmunre.edu.vn', '028-7777-0004', 'DMT - Nhà B4'
) AS tmp
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE name = 'Khí tượng và Khí hậu học');

INSERT INTO departments (name, description, contact_email, contact_phone, office_location)
SELECT * FROM (
    SELECT 'Thủy văn học', 'Khoa Thủy văn học - DMT', 'khoa.tvh@sv.hcmunre.edu.vn', '028-7777-0005', 'DMT - Nhà B5'
) AS tmp
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE name = 'Thủy văn học');

INSERT INTO departments (name, description, contact_email, contact_phone, office_location)
SELECT * FROM (
    SELECT 'Biến đổi khí hậu', 'Khoa Biến đổi khí hậu - DMT', 'khoa.bdkh@sv.hcmunre.edu.vn', '028-7777-0006', 'DMT - Nhà B6'
) AS tmp
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE name = 'Biến đổi khí hậu');

INSERT INTO departments (name, description, contact_email, contact_phone, office_location)
SELECT * FROM (
    SELECT 'Quản lý đô thị và công trình', 'Khoa Quản lý đô thị và công trình - DMT', 'khoa.qldt@sv.hcmunre.edu.vn', '028-7777-0007', 'DMT - Nhà B7'
) AS tmp
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE name = 'Quản lý đô thị và công trình');

INSERT INTO departments (name, description, contact_email, contact_phone, office_location)
SELECT * FROM (
    SELECT 'Kỹ thuật cấp thoát nước', 'Khoa Kỹ thuật cấp thoát nước - DMT', 'khoa.ctn@sv.hcmunre.edu.vn', '028-7777-0008', 'DMT - Nhà B8'
) AS tmp
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE name = 'Kỹ thuật cấp thoát nước');

INSERT INTO departments (name, description, contact_email, contact_phone, office_location)
SELECT * FROM (
    SELECT 'Hệ thống thông tin', 'Khoa Hệ thống thông tin - DMT', 'khoa.httt@sv.hcmunre.edu.vn', '028-7777-0009', 'DMT - Nhà C1'
) AS tmp
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE name = 'Hệ thống thông tin');

INSERT INTO departments (name, description, contact_email, contact_phone, office_location)
SELECT * FROM (
    SELECT 'Công nghệ thông tin', 'Khoa Công nghệ thông tin - DMT', 'khoa.cntt@sv.hcmunre.edu.vn', '028-7777-0010', 'DMT - Nhà C2'
) AS tmp
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE name = 'Công nghệ thông tin');

INSERT INTO departments (name, description, contact_email, contact_phone, office_location)
SELECT * FROM (
    SELECT 'Công nghệ kỹ thuật hóa học', 'Khoa CNKT Hóa học - DMT', 'khoa.hh@sv.hcmunre.edu.vn', '028-7777-0011', 'DMT - Nhà C3'
) AS tmp
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE name = 'Công nghệ kỹ thuật hóa học');

INSERT INTO departments (name, description, contact_email, contact_phone, office_location)
SELECT * FROM (
    SELECT 'Công nghệ vật liệu', 'Khoa Công nghệ vật liệu - DMT', 'khoa.cnvl@sv.hcmunre.edu.vn', '028-7777-0012', 'DMT - Nhà C4'
) AS tmp
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE name = 'Công nghệ vật liệu');

INSERT INTO departments (name, description, contact_email, contact_phone, office_location)
SELECT * FROM (
    SELECT 'Công nghệ kỹ thuật môi trường', 'Khoa CNKT Môi trường - DMT', 'khoa.moitruong@sv.hcmunre.edu.vn', '028-7777-0013', 'DMT - Nhà C5'
) AS tmp
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE name = 'Công nghệ kỹ thuật môi trường');

INSERT INTO departments (name, description, contact_email, contact_phone, office_location)
SELECT * FROM (
    SELECT 'Kỹ thuật Trắc địa – Bản đồ', 'Khoa Trắc địa – Bản đồ - DMT', 'khoa.tracdia@sv.hcmunre.edu.vn', '028-7777-0014', 'DMT - Nhà C6'
) AS tmp
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE name = 'Kỹ thuật Trắc địa – Bản đồ');

INSERT INTO departments (name, description, contact_email, contact_phone, office_location)
SELECT * FROM (
    SELECT 'Quản lý tài nguyên và môi trường', 'Khoa QLTN&MT - DMT', 'khoa.qltnmt@sv.hcmunre.edu.vn', '028-7777-0015', 'DMT - Nhà C7'
) AS tmp
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE name = 'Quản lý tài nguyên và môi trường');

INSERT INTO departments (name, description, contact_email, contact_phone, office_location)
SELECT * FROM (
    SELECT 'Kinh tế tài nguyên thiên nhiên', 'Khoa Kinh tế TNTN - DMT', 'khoa.kttn@sv.hcmunre.edu.vn', '028-7777-0016', 'DMT - Nhà C8'
) AS tmp
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE name = 'Kinh tế tài nguyên thiên nhiên');

INSERT INTO departments (name, description, contact_email, contact_phone, office_location)
SELECT * FROM (
    SELECT 'Quản lý đất đai', 'Khoa Quản lý đất đai - sv.hcmunre', 'khoa.qldd@sv.hcmunre.edu.vn', '028-7777-0017', 'DMT - Nhà C9'
) AS tmp
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE name = 'Quản lý đất đai');

INSERT INTO departments (name, description, contact_email, contact_phone, office_location)
SELECT * FROM (
    SELECT 'Quản lý tài nguyên nước', 'Khoa Quản lý tài nguyên nước - DMT', 'khoa.qltnn@sv.hcmunre.edu.vn', '028-7777-0018', 'sv.hcmunre - Nhà C10'
) AS tmp
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE name = 'Quản lý tài nguyên nước');

INSERT INTO departments (name, description, contact_email, contact_phone, office_location)
SELECT * FROM (
    SELECT 'Quản lý tài nguyên và môi trường biển đảo', 'Khoa QLTN & MT biển đảo - DMT', 'khoa.biendao@sv.hcmunre.edu.vn', '028-7777-0019', 'DMT - Nhà C11'
) AS tmp
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE name = 'Quản lý tài nguyên và môi trường biển đảo');

INSERT INTO departments (name, description, contact_email, contact_phone, office_location)
SELECT * FROM (
    SELECT 'Logistics và quản lý chuỗi cung ứng', 'Khoa Logistics & QL chuỗi cung ứng - DMT', 'khoa.logistics@sv.hcmunre.edu.vn', '028-7777-0020', 'DMT - Nhà D1'
) AS tmp
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE name = 'Logistics và quản lý chuỗi cung ứng');

INSERT INTO faqs (department_id, question, answer, tags)
SELECT d.id, 'Thông tin liên hệ Phòng Công tác Sinh viên?', 'Phòng CTSV hỗ trợ tại Tòa A-01, email ctsv@sv.hcmunre.edu.vn, hotline 028-1234-1111.', 'liên hệ,ctsv'
FROM departments d
WHERE d.name = 'Phòng Công tác Sinh viên'
AND NOT EXISTS (SELECT 1 FROM faqs WHERE question = 'Thông tin liên hệ Phòng Công tác Sinh viên?');

INSERT INTO faqs (department_id, question, answer, tags)
SELECT d.id, 'Đăng ký cấp giấy xác nhận sinh viên đang học tại Trường?', 'Sinh viên truy cập cổng dịch vụ CTSV, chọn mục “Giấy xác nhận” và điền thông tin. Hồ sơ xử lý sau 02 ngày làm việc.', 'giay xac nhan,ctsv'
FROM departments d
WHERE d.name = 'Phòng Công tác Sinh viên'
AND NOT EXISTS (SELECT 1 FROM faqs WHERE question = 'Đăng ký cấp giấy xác nhận sinh viên đang học tại Trường?');

INSERT INTO faqs (department_id, question, answer, tags)
SELECT d.id, 'Học bổng dành cho sinh viên đang học tại Trường?', 'DMT có các học bổng Khuyến khích học tập, Doanh nghiệp tài trợ và DMT Talent. Xem chi tiết tại finance.sv.hcmunre.edu.vn.', 'hoc bong,tai chinh'
FROM departments d
WHERE d.name = 'Phòng Tài chính'
AND NOT EXISTS (SELECT 1 FROM faqs WHERE question = 'Học bổng dành cho sinh viên đang học tại Trường?');

INSERT INTO quick_questions (faq_id, title, display_order)
SELECT f.id, 'Thông tin liên hệ Phòng CTSV?', 1
FROM faqs f
WHERE f.question = 'Thông tin liên hệ Phòng Công tác Sinh viên?'
AND NOT EXISTS (SELECT 1 FROM quick_questions WHERE title = 'Thông tin liên hệ Phòng CTSV?');

INSERT INTO quick_questions (faq_id, title, display_order)
SELECT f.id, 'Giấy xác nhận sinh viên', 2
FROM faqs f
WHERE f.question = 'Đăng ký cấp giấy xác nhận sinh viên đang học tại Trường?'
AND NOT EXISTS (SELECT 1 FROM quick_questions WHERE title = 'Giấy xác nhận sinh viên');

INSERT INTO quick_questions (faq_id, title, display_order)
SELECT f.id, 'Học bổng DMT', 3
FROM faqs f
WHERE f.question = 'Học bổng dành cho sinh viên đang học tại Trường?'
AND NOT EXISTS (SELECT 1 FROM quick_questions WHERE title = 'Học bổng DMT');

INSERT INTO faqs (department_id, question, answer, tags)
SELECT d.id,
       'Đăng ký và đóng tiền mua Bảo hiểm y tế tại Trường?',
       'Sinh viên truy cập hệ thống CTSV, chọn mục "Bảo hiểm y tế" và hoàn tất đơn đăng ký. Sau khi được duyệt, thanh toán trực tuyến hoặc tại quầy tài chính trong vòng 03 ngày làm việc.',
       'bao hiem y te,ctsv'
FROM departments d
WHERE d.name = 'Phòng Công tác Sinh viên'
AND NOT EXISTS (SELECT 1 FROM faqs WHERE question = 'Đăng ký và đóng tiền mua Bảo hiểm y tế tại Trường?');

INSERT INTO faqs (department_id, question, answer, tags)
SELECT d.id,
       'Đăng ký tìm Nhà trọ, Ký túc xá tư nhân, Ký túc xá Đại học Quốc Gia Tp. HCM?',
       'Vui lòng điền form "Hỗ trợ chỗ ở" trên cổng CTSV, lựa chọn nhu cầu (nhà trọ, KTX tư nhân, KTX ĐHQG). Nhân sự phụ trách sẽ gửi danh sách phù hợp trong 2-3 ngày.',
       'ky tuc xa,cho o'
FROM departments d
WHERE d.name = 'Phòng Công tác Sinh viên'
AND NOT EXISTS (SELECT 1 FROM faqs WHERE question = 'Đăng ký tìm Nhà trọ, Ký túc xá tư nhân, Ký túc xá Đại học Quốc Gia Tp. HCM?');

INSERT INTO faqs (department_id, question, answer, tags)
SELECT d.id,
       'Hướng dẫn mua thêm đồng phục, áo thể dục, ba lô DMT?',
       'Sinh viên đến cửa hàng Dịch vụ sinh viên (tầng trệt Tòa A) hoặc đặt online tại shop.ctsv.sv.hcmunre.edu.vn, cung cấp MSSV để đặt size và thanh toán.',
       'dong phuc,ctsv'
FROM departments d
WHERE d.name = 'Phòng Công tác Sinh viên'
AND NOT EXISTS (SELECT 1 FROM faqs WHERE question = 'Hướng dẫn mua thêm đồng phục, áo thể dục, ba lô DMT?');

INSERT INTO faqs (department_id, question, answer, tags)
SELECT d.id,
       'Hướng dẫn làm lại thẻ Sinh viên?',
       'Truy cập mục "Dịch vụ thẻ" trên cổng CTSV, nộp đơn mất thẻ và lệ phí 50.000đ. Thẻ mới sẽ sẵn sàng sau 05 ngày làm việc.',
       'the sinh vien,ctsv'
FROM departments d
WHERE d.name = 'Phòng Công tác Sinh viên'
AND NOT EXISTS (SELECT 1 FROM faqs WHERE question = 'Hướng dẫn làm lại thẻ Sinh viên?');

INSERT INTO faqs (department_id, question, answer, tags)
SELECT d.id,
       'Điều kiện xét tốt nghiệp?',
       'Sinh viên tích lũy đủ tín chỉ theo chương trình đào tạo, đạt chuẩn ngoại ngữ/tin học theo quy định và hoàn tất nghĩa vụ tài chính sẽ được xét tốt nghiệp.',
       'tot nghiep,dao tao'
FROM departments d
WHERE d.name = 'Phòng Tuyển sinh'
AND NOT EXISTS (SELECT 1 FROM faqs WHERE question = 'Điều kiện xét tốt nghiệp?');

INSERT INTO faqs (department_id, question, answer, tags)
SELECT d.id,
       'Hướng dẫn thủ tục vay vốn ngân hàng, vay vốn học tập?',
       'Nhà trường hỗ trợ xác nhận hồ sơ vay vốn tại Ngân hàng Chính sách. Sinh viên chuẩn bị CMND, hộ khẩu, giấy xác nhận hoàn cảnh và liên hệ CTSV để đóng dấu.',
       'vay von,ho tro'
FROM departments d
WHERE d.name = 'Phòng Công tác Sinh viên'
AND NOT EXISTS (SELECT 1 FROM faqs WHERE question = 'Hướng dẫn thủ tục vay vốn ngân hàng, vay vốn học tập?');

INSERT INTO faqs (department_id, question, answer, tags)
SELECT d.id,
       'Hướng dẫn sinh viên hưởng các chế độ chính sách theo quy định của Nhà nước?',
       'Sinh viên thuộc diện chính sách nộp hồ sơ tại CTSV (bao gồm giấy tờ chứng minh đối tượng). Phòng sẽ thẩm định và giải quyết trong 07 ngày làm việc.',
       'che do,chinh sach'
FROM departments d
WHERE d.name = 'Phòng Công tác Sinh viên'
AND NOT EXISTS (SELECT 1 FROM faqs WHERE question = 'Hướng dẫn sinh viên hưởng các chế độ chính sách theo quy định của Nhà nước?');

INSERT INTO faqs (department_id, question, answer, tags)
SELECT d.id,
       'Đăng ký tham gia các CLB/ Đội/ Nhóm sở thích cấp Trường?',
       'Truy cập cổng CLB tại club.sv.hcmunre.edu.vn, chọn CLB mong muốn và nhấn "Tham gia". Ban chủ nhiệm sẽ phản hồi lịch sinh hoạt trong tuần.',
       'clb,doi nhom'
FROM departments d
WHERE d.name = 'Phòng Công tác Sinh viên'
AND NOT EXISTS (SELECT 1 FROM faqs WHERE question = 'Đăng ký tham gia các CLB/ Đội/ Nhóm sở thích cấp Trường?');

INSERT INTO quick_questions (faq_id, title, display_order)
SELECT f.id, 'Bảo hiểm y tế', 4
FROM faqs f
WHERE f.question = 'Đăng ký và đóng tiền mua Bảo hiểm y tế tại Trường?'
AND NOT EXISTS (SELECT 1 FROM quick_questions WHERE title = 'Bảo hiểm y tế');

INSERT INTO quick_questions (faq_id, title, display_order)
SELECT f.id, 'Hỗ trợ chỗ ở', 5
FROM faqs f
WHERE f.question = 'Đăng ký tìm Nhà trọ, Ký túc xá tư nhân, Ký túc xá Đại học Quốc Gia Tp. HCM?'
AND NOT EXISTS (SELECT 1 FROM quick_questions WHERE title = 'Hỗ trợ chỗ ở');

INSERT INTO quick_questions (faq_id, title, display_order)
SELECT f.id, 'Mua đồng phục', 6
FROM faqs f
WHERE f.question = 'Hướng dẫn mua thêm đồng phục, áo thể dục, ba lô DMT?'
AND NOT EXISTS (SELECT 1 FROM quick_questions WHERE title = 'Mua đồng phục');

INSERT INTO quick_questions (faq_id, title, display_order)
SELECT f.id, 'Làm lại thẻ SV', 7
FROM faqs f
WHERE f.question = 'Hướng dẫn làm lại thẻ Sinh viên?'
AND NOT EXISTS (SELECT 1 FROM quick_questions WHERE title = 'Làm lại thẻ SV');

INSERT INTO quick_questions (faq_id, title, display_order)
SELECT f.id, 'Điều kiện tốt nghiệp', 8
FROM faqs f
WHERE f.question = 'Điều kiện xét tốt nghiệp?'
AND NOT EXISTS (SELECT 1 FROM quick_questions WHERE title = 'Điều kiện tốt nghiệp');

INSERT INTO quick_questions (faq_id, title, display_order)
SELECT f.id, 'Vay vốn học tập', 9
FROM faqs f
WHERE f.question = 'Hướng dẫn thủ tục vay vốn ngân hàng, vay vốn học tập?'
AND NOT EXISTS (SELECT 1 FROM quick_questions WHERE title = 'Vay vốn học tập');

INSERT INTO quick_questions (faq_id, title, display_order)
SELECT f.id, 'Chế độ chính sách', 10
FROM faqs f
WHERE f.question = 'Hướng dẫn sinh viên hưởng các chế độ chính sách theo quy định của Nhà nước?'
AND NOT EXISTS (SELECT 1 FROM quick_questions WHERE title = 'Chế độ chính sách');

INSERT INTO quick_questions (faq_id, title, display_order)
SELECT f.id, 'Đăng ký CLB', 11
FROM faqs f
WHERE f.question = 'Đăng ký tham gia các CLB/ Đội/ Nhóm sở thích cấp Trường?'
AND NOT EXISTS (SELECT 1 FROM quick_questions WHERE title = 'Đăng ký CLB');


const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { body, validationResult } = require("express-validator");
const { v4: uuidv4 } = require("uuid");
const db = require("./db");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || "dev_secret_key";

app.use(cors());
app.use(express.json());
app.use(express.static("public"));

const query = (sql, params = []) =>
    new Promise((resolve, reject) => {
        db.query(sql, params, (err, results) => {
            if (err) {
                return reject(err);
            }
            resolve(results);
        });
    });

const asyncHandler = (fn) => (req, res, next) =>
    Promise.resolve(fn(req, res, next)).catch(next);

function generateToken(user) {
    return jwt.sign(
        { id: user.id, role: user.role, fullName: user.full_name },
        JWT_SECRET,
        { expiresIn: "7d" }
    );
}

function authenticate(required = true) {
    return (req, res, next) => {
        const header = req.headers.authorization;
        if (!header) {
            if (required) {
                return res.status(401).json({ message: "Thiếu token xác thực." });
            }
            return next();
        }

        try {
            const token = header.split(" ")[1];
            req.user = jwt.verify(token, JWT_SECRET);
            next();
        } catch (err) {
            if (required) {
                return res.status(401).json({ message: "Token không hợp lệ." });
            }
            next();
        }
    };
}

function requireRole(...roles) {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({ message: "Bạn không có quyền truy cập." });
        }
        next();
    };
}

async function findBestAnswer(question, departmentId) {
    const normalized = question.toLowerCase();

    const params = [];
    let where = "LOWER(question) LIKE ?";
    params.push(`%${normalized}%`);

    if (departmentId) {
        where += " AND department_id = ?";
        params.push(departmentId);
    }

    const faqs = await query(
        `SELECT id, question, answer, tags FROM faqs WHERE ${where} ORDER BY updated_at DESC LIMIT 5`,
        params
    );

    if (faqs.length > 0) {
        return faqs[0].answer;
    }

    const fallback = await query(
        `SELECT answer FROM faqs WHERE tags IS NOT NULL AND LOWER(tags) LIKE ? LIMIT 1`,
        [`%${normalized}%`]
    );

    if (fallback.length > 0) {
        return fallback[0].answer;
    }

    return "Xin lỗi, tôi chưa có thông tin này. Bạn vui lòng liên hệ phòng ban liên quan để được hỗ trợ thêm.";
}

// AUTH ROUTES
app.post(
    "/api/auth/register",
    [
        body("fullName").notEmpty().withMessage("Vui lòng nhập họ tên."),
        body("email").isEmail().withMessage("Email không hợp lệ."),
        body("phone").isMobilePhone("vi-VN").withMessage("Số điện thoại không hợp lệ."),
        body("password").isLength({ min: 6 }).withMessage("Mật khẩu tối thiểu 6 ký tự."),
        body("departmentId").optional({ checkFalsy: true }).isInt().toInt()
    ],
    asyncHandler(async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { fullName, email, phone, password, departmentId } = req.body;

        const existing = await query(
            "SELECT id FROM users WHERE email = ? OR phone = ? LIMIT 1",
            [email, phone]
        );

        if (existing.length > 0) {
            return res.status(409).json({ message: "Email hoặc số điện thoại đã được sử dụng." });
        }

        const passwordHash = await bcrypt.hash(password, 10);

        const result = await query(
            "INSERT INTO users (full_name, email, phone, password_hash, department_id) VALUES (?, ?, ?, ?, ?)",
            [fullName, email, phone, passwordHash, departmentId || null]
        );

        const user = {
            id: result.insertId,
            full_name: fullName,
            role: "student"
        };

        res.status(201).json({
            token: generateToken(user),
            user: { id: user.id, fullName, email, phone, role: "student", departmentId: departmentId || null }
        });
    })
);

app.post(
    "/api/auth/login",
    [
        body("identifier").notEmpty().withMessage("Vui lòng nhập email hoặc số điện thoại."),
        body("password").notEmpty().withMessage("Vui lòng nhập mật khẩu.")
    ],
    asyncHandler(async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { identifier, password } = req.body;
        const users = await query(
            "SELECT * FROM users WHERE email = ? OR phone = ? LIMIT 1",
            [identifier, identifier]
        );

        if (users.length === 0) {
            return res.status(401).json({ message: "Thông tin đăng nhập không chính xác." });
        }

        const user = users[0];

        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) {
            return res.status(401).json({ message: "Thông tin đăng nhập không chính xác." });
        }

        res.json({
            token: generateToken(user),
            user: {
                id: user.id,
                fullName: user.full_name,
                email: user.email,
                phone: user.phone,
                role: user.role,
                departmentId: user.department_id
            }
        });
    })
);

app.post(
    "/api/auth/forgot-password",
    [body("email").isEmail().withMessage("Email không hợp lệ.")],
    asyncHandler(async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { email } = req.body;
        const users = await query("SELECT id FROM users WHERE email = ? LIMIT 1", [email]);

        if (users.length === 0) {
            return res.status(200).json({ message: "Nếu email tồn tại, chúng tôi đã gửi hướng dẫn đặt lại mật khẩu." });
        }

        const token = uuidv4();
        const expires = new Date(Date.now() + 1000 * 60 * 30); // 30 phút

        await query(
            "INSERT INTO password_resets (user_id, token, expires_at) VALUES (?, ?, ?)",
            [users[0].id, token, expires]
        );

        res.json({
            message: "Đã tạo yêu cầu đặt lại mật khẩu. Vui lòng kiểm tra email.",
            resetToken: token
        });
    })
);

app.post(
    "/api/auth/reset-password",
    [
        body("token").notEmpty(),
        body("newPassword").isLength({ min: 6 })
    ],
    asyncHandler(async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { token, newPassword } = req.body;

        const resetRows = await query(
            "SELECT * FROM password_resets WHERE token = ? AND used = 0 ORDER BY created_at DESC LIMIT 1",
            [token]
        );

        if (
            resetRows.length === 0 ||
            new Date(resetRows[0].expires_at) < new Date()
        ) {
            return res.status(400).json({ message: "Token không hợp lệ hoặc đã hết hạn." });
        }

        const passwordHash = await bcrypt.hash(newPassword, 10);
        await query("UPDATE users SET password_hash = ? WHERE id = ?", [passwordHash, resetRows[0].user_id]);
        await query("UPDATE password_resets SET used = 1 WHERE id = ?", [resetRows[0].id]);

        res.json({ message: "Đã cập nhật mật khẩu mới." });
    })
);

app.get("/api/auth/me", authenticate(true), asyncHandler(async (req, res) => {
    const users = await query("SELECT id, full_name, email, phone, role, department_id FROM users WHERE id = ?", [
        req.user.id
    ]);
    if (users.length === 0) {
        return res.status(404).json({ message: "Không tìm thấy người dùng." });
    }
    res.json({ user: users[0] });
}));

// PUBLIC DATA
app.get("/api/departments", asyncHandler(async (_req, res) => {
    const departments = await query("SELECT * FROM departments ORDER BY name ASC");
    res.json({ departments });
}));

app.get("/api/faqs", asyncHandler(async (req, res) => {
    const { departmentId } = req.query;
    const faqs = await query(
        `SELECT f.*, d.name AS department_name
         FROM faqs f
         LEFT JOIN departments d ON d.id = f.department_id
         WHERE (? IS NULL OR f.department_id = ?)
         ORDER BY f.updated_at DESC`,
        [departmentId || null, departmentId || null]
    );
    res.json({ faqs });
}));

app.get("/api/quick-questions", asyncHandler(async (_req, res) => {
    const quick = await query(
        `SELECT qq.id, qq.title, qq.display_order, f.question, f.answer, f.department_id
         FROM quick_questions qq
         INNER JOIN faqs f ON f.id = qq.faq_id
         ORDER BY qq.display_order ASC`
    );
    res.json({ quickQuestions: quick });
}));

// CONVERSATIONS & CHAT
app.post(
    "/api/conversations",
    authenticate(false),
    [
        body("subject").optional().isLength({ min: 3 }),
        body("departmentId").optional({ checkFalsy: true }).isInt().toInt()
    ],
    asyncHandler(async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { subject, departmentId } = req.body;
        const result = await query(
            "INSERT INTO conversations (user_id, department_id, subject) VALUES (?, ?, ?)",
            [req.user ? req.user.id : null, departmentId || null, subject || null]
        );

        res.status(201).json({ conversationId: result.insertId });
    })
);

app.get(
    "/api/conversations",
    authenticate(true),
    asyncHandler(async (req, res) => {
        const conversations = await query(
            `SELECT c.*, d.name AS department_name
             FROM conversations c
             LEFT JOIN departments d ON d.id = c.department_id
             WHERE c.user_id = ?
             ORDER BY c.updated_at DESC`,
            [req.user.id]
        );
        res.json({ conversations });
    })
);

app.get(
    "/api/conversations/:id/messages",
    authenticate(true),
    asyncHandler(async (req, res) => {
        const conversationId = req.params.id;
        const messages = await query(
            "SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC",
            [conversationId]
        );
        res.json({ messages });
    })
);

app.post(
    "/api/chat",
    authenticate(false),
    [
        body("question").notEmpty().withMessage("Nội dung câu hỏi không được bỏ trống."),
        body("conversationId").optional({ checkFalsy: true }).isInt().toInt(),
        body("departmentId").optional({ checkFalsy: true }).isInt().toInt()
    ],
    asyncHandler(async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { question, conversationId, departmentId } = req.body;
        let convoId = conversationId;

        if (!convoId) {
            const convo = await query(
                "INSERT INTO conversations (user_id, department_id, subject) VALUES (?, ?, ?)",
                [req.user ? req.user.id : null, departmentId || null, question.slice(0, 80)]
            );
            convoId = convo.insertId;
        }

        await query(
            "INSERT INTO messages (conversation_id, sender, content) VALUES (?, 'user', ?)",
            [convoId, question]
        );

        const answer = await findBestAnswer(question, departmentId);

        await query(
            "INSERT INTO messages (conversation_id, sender, content) VALUES (?, 'bot', ?)",
            [convoId, answer]
        );

        await query("UPDATE conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = ?", [convoId]);

        res.json({ answer, conversationId: convoId });
    })
);

// TICKETS
app.get(
    "/api/tickets",
    authenticate(true),
    asyncHandler(async (req, res) => {
        const { role, id } = req.user;
        let sql = `SELECT t.*, d.name AS department_name FROM tickets t LEFT JOIN departments d ON d.id = t.department_id`;
        const params = [];

        if (role === "student") {
            sql += " WHERE t.user_id = ?";
            params.push(id);
        }

        sql += " ORDER BY t.updated_at DESC";
        const tickets = await query(sql, params);
        res.json({ tickets });
    })
);

app.post(
    "/api/tickets",
    authenticate(true),
    [
        body("subject").isLength({ min: 5 }),
        body("description").isLength({ min: 10 }),
        body("departmentId").optional({ checkFalsy: true }).isInt().toInt(),
        body("priority").optional().isIn(["low", "normal", "high", "urgent"]),
        body("category").optional().isString()
    ],
    asyncHandler(async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { subject, description, departmentId, priority = "normal", category } = req.body;
        const result = await query(
            `INSERT INTO tickets (user_id, department_id, subject, description, priority, category)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [req.user.id, departmentId || null, subject, description, priority, category || null]
        );

        res.status(201).json({ ticketId: result.insertId });
    })
);

app.patch(
    "/api/tickets/:id/status",
    authenticate(true),
    requireRole("staff", "admin"),
    [
        body("status").isIn(["open", "in_progress", "resolved", "closed"])
    ],
    asyncHandler(async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { status } = req.body;
        const ticketId = req.params.id;

        await query(
            `UPDATE tickets
             SET status = ?, resolved_at = CASE WHEN ? IN ('resolved','closed') THEN CURRENT_TIMESTAMP ELSE resolved_at END
             WHERE id = ?`,
            [status, status, ticketId]
        );

        res.json({ message: "Đã cập nhật trạng thái ticket." });
    })
);

// ADMIN
app.get(
    "/api/admin/users",
    authenticate(true),
    requireRole("admin"),
    asyncHandler(async (_req, res) => {
        const users = await query(
            `SELECT u.id, u.full_name, u.email, u.phone, u.role, u.status, u.created_at, d.name AS department_name
             FROM users u
             LEFT JOIN departments d ON d.id = u.department_id
             ORDER BY u.created_at DESC`
        );
        res.json({ users });
    })
);

// ERROR HANDLER
app.use((err, _req, res, _next) => {
    console.error("API Error:", err);
    res.status(500).json({ message: "Đã có lỗi xảy ra, vui lòng thử lại sau." });
});

app.listen(PORT, () => {
    console.log(`Server chạy tại: http://localhost:${PORT}`);
});

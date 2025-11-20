const API_BASE = "";
const pageType = document.body.dataset.page || "landing";
const isDashboardPage = pageType === "dashboard";

const chatHistory = document.getElementById("chat-history");
const chatForm = document.getElementById("chat-form");
const chatInput = document.getElementById("chat-input");
const charCount = document.getElementById("char-count");
const departmentSelect = document.getElementById("department-select");
const registerDepartmentSelect = document.getElementById("register-department");
const quickQuestionTrack = document.getElementById("quick-question-track");
const sliderContainer = document.getElementById("quick-slider");
const sliderThumb = document.getElementById("slider-thumb");
const sliderPrevBtn = document.getElementById("slider-prev");
const sliderNextBtn = document.getElementById("slider-next");
const loginBtn = document.getElementById("login-btn");
const newChatBtn = document.getElementById("new-chat-btn");
const logoutBtn = document.getElementById("logout-btn");
const modal = document.getElementById("auth-modal");
const modalCloseBtn = document.getElementById("modal-close");
const tabButtons = document.querySelectorAll(".tab");
const tabContents = document.querySelectorAll(".tab-content");
const userNameLabel = document.getElementById("user-name");
const loginForm = document.getElementById("login-form");
const registerForm = document.getElementById("register-form");
const forgotForm = document.getElementById("forgot-form");
const resetForm = document.getElementById("reset-form");

const fallbackDepartments = [
    "Quản trị kinh doanh",
    "Bất động sản",
    "Địa chất học",
    "Khí tượng và Khí hậu học",
    "Thủy văn học",
    "Biến đổi khí hậu",
    "Quản lý đô thị và công trình",
    "Kỹ thuật cấp thoát nước",
    "Hệ thống thông tin",
    "Công nghệ thông tin",
    "Công nghệ kỹ thuật hóa học",
    "Công nghệ vật liệu",
    "Công nghệ kỹ thuật môi trường",
    "Kỹ thuật Trắc địa – Bản đồ",
    "Quản lý tài nguyên và môi trường",
    "Kinh tế tài nguyên thiên nhiên",
    "Quản lý đất đai",
    "Quản lý tài nguyên nước",
    "Quản lý tài nguyên và môi trường biển đảo",
    "Logistics và quản lý chuỗi cung ứng"
];

const state = {
    token: localStorage.getItem("token"),
    user: JSON.parse(localStorage.getItem("user") || "null"),
    conversationId: null,
    loading: false
};

if (isDashboardPage && !state.token) {
    window.location.replace("/");
}

if (!isDashboardPage && state.token) {
    window.location.replace("/dashboard.html");
}

function sanitizeDepartmentValue(value) {
    return value && /^\d+$/.test(value) ? Number(value) : null;
}

function clearSession() {
    state.token = null;
    state.user = null;
    localStorage.removeItem("token");
    localStorage.removeItem("user");
}

function setSession(data) {
    state.token = data.token;
    state.user = data.user;
    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data.user));
    if (userNameLabel && data.user?.fullName) {
        userNameLabel.textContent = data.user.fullName;
    }
    closeModal();
}

function updateCharCount() {
    if (!charCount) return;
    charCount.textContent = `${chatInput.value.length} / 3000`;
}

if (chatInput) {
    chatInput.addEventListener("input", updateCharCount);
}

function appendMessage(content, sender = "bot") {
    if (!chatHistory) return;
    const messageEl = document.createElement("div");
    messageEl.className = `message ${sender}`;
    messageEl.textContent = content;
    chatHistory.appendChild(messageEl);
    chatHistory.scrollTop = chatHistory.scrollHeight;
}

async function fetchJSON(url, options = {}) {
    const headers = options.headers || {};
    if (state.token) {
        headers.Authorization = `Bearer ${state.token}`;
    }
    headers["Content-Type"] = "application/json";
    const response = await fetch(`${API_BASE}${url}`, {
        ...options,
        headers,
        body: options.body ? JSON.stringify(options.body) : undefined
    });
    if (!response.ok) {
        const error = await response.json().catch(() => ({ message: "Đã có lỗi xảy ra" }));
        const firstValidationMessage = Array.isArray(error.errors) && error.errors.length > 0
            ? error.errors.map((err) => err.msg).join("\n")
            : null;
        throw new Error(firstValidationMessage || error.message || "Đã có lỗi xảy ra");
    }
    return response.json();
}

function resetDepartmentSelects() {
    if (departmentSelect) {
        const placeholder = departmentSelect.dataset.placeholder || "Tất cả phòng ban";
        departmentSelect.innerHTML = `<option value="">${placeholder}</option>`;
    }
    if (registerDepartmentSelect) {
        const placeholder = registerDepartmentSelect.dataset.placeholder || "Chọn phòng ban";
        registerDepartmentSelect.innerHTML = `<option value="">${placeholder}</option>`;
    }
}

resetDepartmentSelects();

if (chatForm) {
    chatForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        const question = chatInput.value.trim();
        if (!question || state.loading) return;

        state.loading = true;
        appendMessage(question, "user");
        chatInput.value = "";
        updateCharCount();

        try {
            const payload = await fetchJSON("/api/chat", {
                method: "POST",
                body: {
                    question,
                    departmentId: sanitizeDepartmentValue(departmentSelect.value),
                    conversationId: state.conversationId
                }
            });
            state.conversationId = payload.conversationId;
            appendMessage(payload.answer, "bot");
        } catch (error) {
            appendMessage(error.message, "bot");
        } finally {
            state.loading = false;
        }
    });
}

async function loadDepartments() {
    resetDepartmentSelects();
    try {
        const { departments } = await fetchJSON("/api/departments");
        const sorted = departments.sort((a, b) => a.name.localeCompare(b.name));
        const options = sorted.map((dept) => `<option value="${dept.id}">${dept.name}</option>`).join("");
        if (departmentSelect) {
            departmentSelect.insertAdjacentHTML("beforeend", options);
        }
        if (registerDepartmentSelect) {
            registerDepartmentSelect.insertAdjacentHTML("beforeend", options);
        }
    } catch (error) {
        console.error("Không thể tải danh sách khoa từ server:", error);
        const fallbackOptions = fallbackDepartments
            .map((name) => `<option value="">${name}</option>`)
            .join("");
        if (departmentSelect) {
            departmentSelect.insertAdjacentHTML("beforeend", fallbackOptions);
        }
        if (registerDepartmentSelect) {
            registerDepartmentSelect.insertAdjacentHTML("beforeend", fallbackOptions);
        }
    }
}

async function loadQuickQuestions() {
    if (!quickQuestionTrack) return;
    try {
        const { quickQuestions } = await fetchJSON("/api/quick-questions");
        quickQuestionTrack.innerHTML = "";
        quickQuestions.forEach((item) => {
            const card = document.createElement("div");
            card.className = "quick-card";
            card.textContent = item.title || item.question;
            card.addEventListener("click", () => handleQuickQuestion(item));
            quickQuestionTrack.appendChild(card);
        });
        syncSliderThumb();
    } catch (error) {
        console.error(error);
    }
}

function scrollQuickQuestions(offset) {
    if (!sliderContainer) return;
    sliderContainer.scrollBy({ left: offset, behavior: "smooth" });
}

function syncSliderThumb() {
    if (!sliderContainer || !sliderThumb) return;
    const track = sliderThumb.parentElement;
    if (!track) return;

    const scrollWidth = sliderContainer.scrollWidth;
    const visibleWidth = sliderContainer.clientWidth;
    const maxScroll = scrollWidth - visibleWidth;
    const trackWidth = track.clientWidth;
    const widthRatio = scrollWidth > 0 ? visibleWidth / scrollWidth : 1;
    const thumbWidth = Math.max(trackWidth * widthRatio, 40);
    sliderThumb.style.width = `${thumbWidth}px`;

    const maxThumbTravel = trackWidth - thumbWidth;
    const scrollRatio = maxScroll > 0 ? sliderContainer.scrollLeft / maxScroll : 0;
    sliderThumb.style.transform = `translateX(${maxThumbTravel * scrollRatio}px)`;
}

if (sliderPrevBtn && sliderNextBtn) {
    sliderPrevBtn.addEventListener("click", () => scrollQuickQuestions(-320));
    sliderNextBtn.addEventListener("click", () => scrollQuickQuestions(320));
}

if (sliderContainer) {
    sliderContainer.addEventListener("scroll", syncSliderThumb);
    window.addEventListener("resize", syncSliderThumb);
}

function openModal() {
    if (modal) {
        modal.classList.remove("hidden");
    }
}

function closeModal() {
    if (modal) {
        modal.classList.add("hidden");
    }
}

if (loginBtn) {
    loginBtn.addEventListener("click", openModal);
}

if (modalCloseBtn) {
    modalCloseBtn.addEventListener("click", closeModal);
}

if (modal) {
    modal.addEventListener("click", (event) => {
        if (event.target === modal) {
            closeModal();
        }
    });
}

tabButtons.forEach((button) => {
    button.addEventListener("click", () => {
        tabButtons.forEach((btn) => btn.classList.remove("active"));
        tabContents.forEach((content) => content.classList.remove("active"));
        button.classList.add("active");
        const tabContent = document.getElementById(`tab-${button.dataset.tab}`);
        if (tabContent) {
            tabContent.classList.add("active");
        }
    });
});

if (loginForm) {
    loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(event.target);
    const identifier = formData.get("identifier");
    const password = formData.get("password");
    try {
        const data = await fetchJSON("/api/auth/login", {
            method: "POST",
            body: { identifier, password }
        });
        setSession(data);
        alert("Đăng nhập thành công!");
        window.location.replace("/dashboard.html");
    } catch (error) {
        alert(error.message);
    }
    });
}

if (registerForm) {
    registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(event.target);
    const payload = Object.fromEntries(formData.entries());
    const departmentId = sanitizeDepartmentValue(payload.departmentId);
    if (departmentId) {
        payload.departmentId = departmentId;
    } else {
        delete payload.departmentId;
    }

    try {
        const data = await fetchJSON("/api/auth/register", {
            method: "POST",
            body: payload
        });
        setSession(data);
        alert("Đăng ký thành công!");
        window.location.replace("/dashboard.html");
    } catch (error) {
        alert(error.message);
    }
    });
}

if (forgotForm) {
    forgotForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(event.target);
    try {
        const data = await fetchJSON("/api/auth/forgot-password", {
            method: "POST",
            body: { email: formData.get("email") }
        });
        alert(`${data.message}\nToken: ${data.resetToken}`);
    } catch (error) {
        alert(error.message);
    }
    });
}

if (resetForm) {
    resetForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(event.target);
    try {
        const data = await fetchJSON("/api/auth/reset-password", {
            method: "POST",
            body: {
                token: formData.get("token"),
                newPassword: formData.get("newPassword")
            }
        });
        alert(data.message);
    } catch (error) {
        alert(error.message);
    }
    });
}

async function handleQuickQuestion(item) {
    if (state.loading) return;
    state.loading = true;
    appendMessage(item.question, "user");
    try {
        const payload = await fetchJSON("/api/chat", {
            method: "POST",
            body: {
                question: item.question,
                conversationId: state.conversationId,
                departmentId: sanitizeDepartmentValue(String(item.department_id || ""))
            }
        });
        state.conversationId = payload.conversationId;
        appendMessage(payload.answer, "bot");
    } catch (error) {
        appendMessage(error.message, "bot");
    } finally {
        state.loading = false;
    }
}

if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
        clearSession();
        window.location.replace("/");
    });
}

if (newChatBtn && chatHistory) {
    newChatBtn.addEventListener("click", () => {
        state.conversationId = null;
        chatHistory.innerHTML = "";
        appendMessage("Chatbot sẵn sàng hỗ trợ bạn. Hãy nhập câu hỏi ở bên dưới!", "bot");
        updateCharCount();
    });
}

async function loadCurrentUser() {
    if (!state.token) return;
    try {
        const { user } = await fetchJSON("/api/auth/me");
        state.user = user;
        localStorage.setItem("user", JSON.stringify(user));
        if (userNameLabel && user) {
            userNameLabel.textContent = user.full_name || user.fullName || "Sinh viên";
        }
    } catch (error) {
        console.error(error);
        clearSession();
        if (isDashboardPage) {
            window.location.replace("/");
        }
    }
}

async function bootstrap() {
    if (isDashboardPage) {
        await loadCurrentUser();
    }

    if (chatHistory) {
        appendMessage("DMT AI xin chào! Hãy đặt câu hỏi để được hỗ trợ.", "bot");
        loadDepartments();
        loadQuickQuestions();
    }
}

bootstrap();


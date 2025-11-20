function sendMessage() {
    let msg = document.getElementById("message").value;
    if (msg.trim() === "") return;

    showMessage(msg, "user");
    document.getElementById("message").value = "";

    fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: msg })
    })
    .then(res => res.json())
    .then(data => showMessage(data.answer, "bot"));
}

function showMessage(text, sender) {
    let box = document.getElementById("chat-box");
    let message = document.createElement("div");
    message.className = `message ${sender}`;
    message.textContent = text;
    box.appendChild(message);
    box.scrollTop = box.scrollHeight;
}

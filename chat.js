/* ================= USER ================= */

let name = localStorage.getItem("username") || "User";
let phone = localStorage.getItem("userphone") || "0000000000";

/* ================= DOM ================= */

const chatList = document.querySelector(".chat-list");
const messagesContainer = document.querySelector(".messages");
const messageInput = document.getElementById("messageInput");
const sendBtn = document.getElementById("sendBtn");
const chatName = document.getElementById("chatName");
const userphoneEl = document.getElementById("userphone");
const deleteBtn = document.getElementById("deleteBtn");

let currentChat = null;

/* ================= SOCKET ================= */

const socket = io("http://localhost:4000");

socket.on("connect", () => {
  socket.emit("join", phone);
});

/* ================= CONTACTS ================= */

let contacts = JSON.parse(localStorage.getItem("contacts")) || [];

contacts = contacts.filter(
  c => c && c.phone && c.name && c.phone !== phone
);

localStorage.setItem("contacts", JSON.stringify(contacts));

document.getElementById("addBtn").addEventListener("click", async () => {

  const input = document.getElementById("newContact");
  const contactNumber = input.value.trim();

  if (!contactNumber) return;

  if (contactNumber === phone) {
    alert("You cannot add yourself");
    return;
  }

  const res = await fetch("http://localhost:4000/checkuser", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phone: contactNumber })
  });

  const data = await res.json();

  if (data.message === "user not found") {
    alert("User not found");
    return;
  }

  contacts.push({
    name: data.name,
    phone: contactNumber
  });

  localStorage.setItem("contacts", JSON.stringify(contacts));

  renderContacts();
  input.value = "";
});

/* ================= RENDER CONTACTS ================= */

async function renderContacts() {

  chatList.innerHTML = "";

  const displayContacts = [
    { name: name + " (You)", phone: phone },
    ...contacts
  ];

  displayContacts.forEach(contact => {

    const div = document.createElement("div");
    div.classList.add("chat-item");

    div.innerHTML = `
      <div class="chat-info">
        <h4>${contact.name}</h4>
        <p>Open chat</p>
      </div>
    `;

    div.addEventListener("click", async () => {

      currentChat = contact.phone;

      chatName.textContent = contact.name;
      userphoneEl.textContent = contact.phone;

      await loadMessages();
    });

    chatList.appendChild(div);
  });
}

/* ================= SEND MESSAGE ================= */

function sendMessage() {

  if (!currentChat) {
    alert("Select a contact first");
    return;
  }

  const text = messageInput.value.trim();
  if (!text) return;

  socket.emit("send-message", {
    sender: phone,
    receiver: currentChat,
    text: text
  });

  messageInput.value = "";
}

/* ================= RECEIVE MESSAGE ================= */

socket.on("receive-message", async (msg) => {

  const otherUser = msg.sender === phone ? msg.receiver : msg.sender;

  // Add new contact automatically
  if (!contacts.find(c => c.phone === otherUser) && otherUser !== phone) {

    contacts.push({
      name: otherUser,
      phone: otherUser
    });

    localStorage.setItem("contacts", JSON.stringify(contacts));
    renderContacts();
  }

  // Auto open if none selected
  if (!currentChat) {
    currentChat = otherUser;
    chatName.textContent = otherUser;
    userphoneEl.textContent = otherUser;
    await loadMessages();
  }

  if (
    (msg.sender === phone && msg.receiver === currentChat) ||
    (msg.sender === currentChat && msg.receiver === phone)
  ) {

    appendMessage(msg);
  }
});

/* ================= LOAD OLD MESSAGES ================= */

async function loadMessages() {

  if (!currentChat) return;

  const res = await fetch(
    `http://localhost:4000/getMessages?user1=${phone}&user2=${currentChat}`
  );

  const messages = await res.json();

  messagesContainer.innerHTML = "";

  messages.forEach(msg => {
    appendMessage(msg);
  });

  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

/* ================= APPEND MESSAGE FUNCTION ================= */

function appendMessage(msg) {

  const div = document.createElement("div");

  div.classList.add("msg");
  div.classList.add(msg.sender === phone ? "sent" : "received");

  div.innerHTML = `
    ${msg.text}
    <span>${new Date(msg.createdAt).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    })}</span>
  `;

  messagesContainer.appendChild(div);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

/* ================= DELETE FOR ME ================= */

deleteBtn.addEventListener("click", async () => {

  if (!currentChat) {
    alert("Select a chat first");
    return;
  }

  const confirmDelete = confirm("Delete this chat for you?");
  if (!confirmDelete) return;

  await fetch("http://localhost:4000/deleteforme", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      userPhone: phone,
      otherUser: currentChat
    })
  });

  loadMessages();
});

/* ================= EVENTS ================= */

messageInput.addEventListener("keypress", function (e) {
  if (e.key === "Enter") sendMessage();
});

sendBtn.addEventListener("click", sendMessage);

/* ================= INIT ================= */

renderContacts();

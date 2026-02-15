const express = require("express");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const sequelize = require("./connection/dbconnection");

const sigincontroller = require("./controllers/sigincontroller");
const logincontroller = require("./controllers/logincontroller");
const messagecontroller = require("./controllers/messagecontroller");
const Message = require("./models/message");

app.use(cors());
app.use(express.json());

/* ================= ROUTES ================= */

app.post("/signup", sigincontroller.signup);
app.post("/login", logincontroller.login);
app.post("/checkuser", logincontroller.checkuser);
app.post("/sendMessage", messagecontroller.sendmessage);
app.get("/getMessages", messagecontroller.getmessage);
app.get("/getChatUsers", messagecontroller.getchatusers);
app.post("/deleteforme",messagecontroller.deleteforme)

/* ================= SOCKET SETUP ================= */

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

io.on("connection", (socket) => {

  console.log("User connected:", socket.id);

  socket.on("join", (phone) => {
    socket.join(phone);
  });

  socket.on("send-message", async (data) => {

    const { sender, receiver, text } = data;

    try {
      const savedMessage = await Message.create({
        sender,
        receiver,
        text
      });

      io.to(receiver).emit("receive-message", savedMessage);

      io.to(sender).emit("receive-message", savedMessage);

    } catch (err) {
      console.error("Message save error:", err);
    }
  });

  socket.on("disconnect", () => {
    console.log("User disconnected");
  });
});



sequelize.sync().then(() => {
  server.listen(4000,() => {
    console.log("Server running on port 3000");
  });
});

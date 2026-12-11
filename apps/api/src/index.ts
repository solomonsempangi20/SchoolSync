import "dotenv/config";
import cors from "cors";
import express from "express";
import http from "node:http";
import { Server } from "socket.io";
import { timetableRouter } from "./routes/timetable.js";

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: process.env.CORS_ORIGIN ?? "http://localhost:5173" },
});

app.use(cors({ origin: process.env.CORS_ORIGIN ?? "http://localhost:5173" }));
app.use(express.json());

app.get("/api/health", (_request, response) => {
  response.json({ status: "ok", service: "schoolsync-api" });
});

app.use("/api/timetable", timetableRouter);

io.on("connection", (socket) => {
  socket.on("chat:join", (conversationId: string) => {
    socket.join(conversationId);
  });

  socket.on("chat:send", (message: { conversationId: string; body: string }) => {
    io.to(message.conversationId).emit("chat:new-message", {
      ...message,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    });
  });
});

const port = Number(process.env.PORT ?? 3001);
server.listen(port, () => {
  console.log(`SchoolSync API listening on port ${port}`);
});

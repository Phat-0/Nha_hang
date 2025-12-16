// server.js
import express from "express";
import http from "http";
import { Server as SocketServer } from "socket.io";
import bodyParser from "body-parser";
import cors from "cors";

import BanRoutes from "./routes/BanRoutes.js";
import pool from "./db/connect.js";
import NguoiDungRoutes from "./routes/NguoiDungRoutes.js";
import ThucDonRoutes from "./routes/ThucDonRoutes.js";
import AuthRoutes from "./routes/AuthRoutes.js";
import KhoRoutes from "./routes/KhoRoutes.js";
import banDatRoutes from "./routes/banDatRoutes.js";
import DonMonRoutes from "./routes/DonMonRoutes.js";
import chiTietDonRoutes from "./routes/chiTietDonRoutes.js";
import BanLichSuRoutes from "./routes/BanLichSuRoutes.js";
import SettingsRoutes from "./routes/settingsRoutes.js";
import CongThucRoutes from "./routes/CongThucRoutes.js";

const app = express();
app.use(cors());
app.use(bodyParser.json());

// 🔹 Serve ảnh món ăn (cũ)
app.use("/images", express.static("images"));

// 🔹 Serve ảnh QR đã upload: http://localhost:3001/uploads/qr/momo-qr.png
app.use("/uploads", express.static("uploads"));

// Routes
app.use("/api/bans", BanRoutes);
app.use("/api/nguoidung", NguoiDungRoutes);
app.use("/api/thucdon", ThucDonRoutes);
app.use("/api/auth", AuthRoutes);
app.use("/api/kho", KhoRoutes);
app.use("/api/bandat", banDatRoutes);
app.use("/api/donmon", DonMonRoutes);
app.use("/api/chitietdon", chiTietDonRoutes);
app.use("/api/banlichsu", BanLichSuRoutes);
app.use("/api/settings", SettingsRoutes); // ✅ route QR
app.use("/api/congthuc", CongThucRoutes);

app.get("/", (req, res) => {
  res.send("🍽️ Hệ thống quản lý nhà hàng đang hoạt động!");
});

// Socket.io
const server = http.createServer(app);
const io = new SocketServer(server, {
  cors: { origin: "http://localhost:3000", methods: ["GET", "POST", "PUT", "DELETE"] },
});

io.on("connection", (socket) => {
  console.log(`📡 Client kết nối: ${socket.id}`);
  socket.on("disconnect", () => console.log(`❌ Client ngắt kết nối: ${socket.id}`));
});

const PORT = 3001;
server.listen(PORT, () =>
  console.log(`🚀 Backend đang chạy tại: http://localhost:${PORT}`)
);

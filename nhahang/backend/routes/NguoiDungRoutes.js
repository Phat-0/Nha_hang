// routes/NguoiDungRoutes.js
import express from "express";
import {
  getNguoiDung,
  createNguoiDung,
  updateNguoiDung,
  deleteNguoiDung,
  dangKyBangSdt,
} from "../controllers/NguoiDungController.js";

const router = express.Router();

// LẤY DANH SÁCH / LỌC THEO vai_tro
router.get("/", getNguoiDung);

// THÊM MỚI
router.post("/", createNguoiDung);

// SỬA
router.put("/:tai_khoan", updateNguoiDung);

// XOÁ
router.delete("/:tai_khoan", deleteNguoiDung);
router.post("/dangky-sdt", dangKyBangSdt);
export default router;

// routes/chiTietDonRoutes.js
import express from "express";
import {
  getChiTietByDon,
  createChiTiet,
  updateChiTiet,
  deleteChiTiet,
  createBulkChiTiet,   // ✅ tên trùng với controller
  cancelOrderItem,     // ✅ huỷ 1 món trong đơn (<= 5')
} from "../controllers/ChiTietDonController.js";

const router = express.Router();

// ⭐ Đồng bộ toàn bộ chi tiết của 1 đơn (Android & Web đang dùng)
// + nếu đơn đã 'confirmed' thì trừ kho
router.post("/bulk", createBulkChiTiet);

// Lấy toàn bộ chi tiết theo mã đơn
router.get("/:ma_don", getChiTietByDon);

// Tạo 1 chi tiết đơn
router.post("/", createChiTiet);

// Cập nhật 1 chi tiết đơn
router.put("/:id", updateChiTiet);

// Xoá 1 chi tiết đơn
router.delete("/:id", deleteChiTiet);

// Huỷ 1 món trong đơn (hoàn tác món – hiện tại chỉ xoá chi tiết, không cộng kho)
router.post("/:ma_don/:ma_mon/cancel", cancelOrderItem);

export default router;

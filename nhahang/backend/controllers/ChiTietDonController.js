// controllers/ChiTietDonController.js
import pool from "../db/connect.js";
import ChiTietDonModel from "../models/ChiTietDonModel.js";
import DonMonModel from "../models/DonMonModel.js";
import { applyOrderToInventory } from "../services/InventoryService.js";

// ========== GET CHI TIẾT THEO ĐƠN ==========
export const getChiTietByDon = async (req, res) => {
  try {
    const { ma_don } = req.params;

    if (!ma_don) {
      return res.status(400).json({ message: "Thiếu ma_don" });
    }

    const rows = await ChiTietDonModel.getByDon(ma_don);
    return res.status(200).json(rows);
  } catch (err) {
    console.error("❌ Lỗi getChiTietByDon:", err);
    return res
      .status(500)
      .json({ message: "Lỗi lấy chi tiết đơn", detail: err.message });
  }
};

// ========== TẠO 1 CHI TIẾT ==========
export const createChiTiet = async (req, res) => {
  try {
    const { ma_don, ma_mon, so_luong, gia, ghi_chu = null } = req.body;

    if (!ma_don || !ma_mon || !so_luong || !gia) {
      return res.status(400).json({
        message: "ma_don, ma_mon, so_luong, gia là bắt buộc",
      });
    }

    const row = await ChiTietDonModel.create({
      ma_don,
      ma_mon,
      so_luong,
      gia,
      ghi_chu,
    });

    return res.status(201).json(row);
  } catch (err) {
    console.error("❌ Lỗi createChiTiet:", err);
    return res
      .status(500)
      .json({ message: "Lỗi tạo chi tiết đơn", detail: err.message });
  }
};

// ========== UPDATE 1 CHI TIẾT ==========
export const updateChiTiet = async (req, res) => {
  try {
    const { id } = req.params;
    const { ma_mon, so_luong, gia, ghi_chu = null } = req.body;

    const updated = await ChiTietDonModel.update(id, {
      ma_mon,
      so_luong,
      gia,
      ghi_chu,
    });

    if (!updated) {
      return res
        .status(404)
        .json({ message: "Không tìm thấy chi tiết đơn để cập nhật" });
    }

    return res.status(200).json(updated);
  } catch (err) {
    console.error("❌ Lỗi updateChiTiet:", err);
    return res
      .status(500)
      .json({ message: "Lỗi cập nhật chi tiết đơn", detail: err.message });
  }
};

// ========== DELETE 1 CHI TIẾT ==========
export const deleteChiTiet = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await ChiTietDonModel.delete(id);

    if (!deleted) {
      return res
        .status(404)
        .json({ message: "Không tìm thấy chi tiết đơn để xoá" });
    }

    return res.status(200).json({ message: "Đã xoá chi tiết đơn" });
  } catch (err) {
    console.error("❌ Lỗi deleteChiTiet:", err);
    return res
      .status(500)
      .json({ message: "Lỗi xoá chi tiết đơn", detail: err.message });
  }
};

// ========== BULK CHI TIẾT + TRỪ KHO ==========
export const createBulkChiTiet = async (req, res) => {
  try {
    const { ma_don, items } = req.body;

    if (!ma_don || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "Thiếu ma_don hoặc items" });
    }

    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      // 1️⃣ Insert toàn bộ chi tiết đơn
      for (const it of items) {
        await client.query(
          `
          INSERT INTO ChiTietDon (ma_don, ma_mon, so_luong, gia, ghi_chu)
          VALUES ($1, $2, $3, $4, $5)
          `,
          [
            ma_don,
            it.ma_mon,
            it.so_luong,
            it.gia,
            it.ghi_chu || null,
          ]
        );
      }

      // 2️⃣ Lấy thông tin đơn: loại & trạng thái
      const donRes = await client.query(
        "SELECT loai, trang_thai FROM DonMon WHERE ma_don = $1",
        [ma_don]
      );
      const don = donRes.rows[0] || null;

      await client.query("COMMIT");

      // 3️⃣ Sau khi COMMIT mới trừ kho (tránh lồng nhiều transaction)
      //    Điều kiện: đơn đã ở trạng thái 'confirmed'
      if (don && don.trang_thai === "confirmed") {
        try {
          // 🔥 Trừ kho theo công thức + chi tiết trong đơn
          await applyOrderToInventory(ma_don, 1); // 1 = trừ
        } catch (errInv) {
          console.error("❌ Lỗi applyOrderToInventory:", errInv);
          // Không rollback đơn nữa, chỉ log để debug
        }
      }

      return res
        .status(201)
        .json({ message: "Tạo chi tiết đơn thành công, đã trừ kho nếu đơn confirmed" });
    } catch (err) {
      await client.query("ROLLBACK");
      console.error("❌ Lỗi createBulkChiTiet:", err);
      return res
        .status(500)
        .json({ message: "Lỗi tạo chi tiết đơn", detail: err.message });
    } finally {
      client.release();
    }
  } catch (err) {
    console.error("❌ Lỗi createBulkChiTiet (outer):", err);
    return res.status(500).json({ message: "Lỗi server" });
  }
};

// ========== HUỶ 1 MÓN TRONG ĐƠN (TRONG 5 PHÚT) ==========
export const cancelOrderItem = async (req, res) => {
  try {
    const { ma_don, ma_mon } = req.params; // /chitietdon/:ma_don/:ma_mon/cancel

    // 1️⃣ Kiểm tra đơn tồn tại + trong 5 phút
    const rsDon = await pool.query(
      "SELECT thoi_gian, trang_thai FROM DonMon WHERE ma_don = $1",
      [ma_don]
    );

    if (rsDon.rowCount === 0) {
      return res.status(404).json({ message: "Không tìm thấy đơn" });
    }

    const don = rsDon.rows[0];

    if (don.trang_thai === "cancelled") {
      return res.status(400).json({ message: "Đơn này đã bị huỷ" });
    }

    const createdAt = don.thoi_gian; // kiểu Date từ Postgres
    const now = new Date();
    const diffMs = now.getTime() - createdAt.getTime();
    const diffMin = diffMs / 60000;

    if (diffMin > 5) {
      return res.status(400).json({
        message: "Đơn đã quá thời gian cho phép huỷ (5 phút)",
      });
    }

    // 2️⃣ Kiểm tra chi tiết đơn có món này không
    const rsCt = await pool.query(
      "SELECT ma_ct FROM ChiTietDon WHERE ma_don = $1 AND ma_mon = $2",
      [ma_don, ma_mon]
    );

    if (rsCt.rowCount === 0) {
      return res.status(404).json({ message: "Không tìm thấy món trong đơn" });
    }

    // 3️⃣ Xoá chi tiết đơn (tuỳ design: bạn có thể đổi thành set is_cancelled = true)
    await pool.query(
      "DELETE FROM ChiTietDon WHERE ma_don = $1 AND ma_mon = $2",
      [ma_don, ma_mon]
    );

    // 4️⃣ Nếu đơn không còn món nào → set trạng thái đơn = cancelled
    const rsRemain = await pool.query(
      "SELECT COUNT(*) AS cnt FROM ChiTietDon WHERE ma_don = $1",
      [ma_don]
    );

    if (parseInt(rsRemain.rows[0].cnt, 10) === 0) {
      await pool.query(
        "UPDATE DonMon SET trang_thai = 'cancelled' WHERE ma_don = $1",
        [ma_don]
      );
    }

    return res.status(200).json({ message: "Huỷ món trong đơn thành công" });
  } catch (err) {
    console.error("❌ Lỗi cancelOrderItem:", err);
    return res.status(500).json({
      message: "Không thể huỷ món",
      detail: err.message,
    });
  }
};

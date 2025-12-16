// controllers/BanLichSuController.js
import BanLichSuModel from "../models/BanLichSuModel.js";

// GET /api/banlichsu?so_ban=5&from=2025-01-01&to=2025-01-31&page=1&pageSize=10
export const getAllBanLichSu = async (req, res) => {
  try {
    const { so_ban, from, to, page, pageSize } = req.query;

    const data = await BanLichSuModel.getAll({
      so_ban: so_ban || null,
      from: from || null,
      to: to || null,
      page,
      pageSize,
    });

    res.status(200).json(data);
  } catch (err) {
    console.error("❌ Lỗi getAllBanLichSu:", err);
    res.status(500).json({ message: "Lỗi lấy lịch sử bàn" });
  }
};

// GET /api/banlichsu/:id
export const getBanLichSuById = async (req, res) => {
  try {
    const { id } = req.params;
    const row = await BanLichSuModel.getById(id);
    if (!row) {
      return res.status(404).json({ message: "Không tìm thấy lịch sử" });
    }
    res.status(200).json(row);
  } catch (err) {
    console.error("❌ Lỗi getBanLichSuById:", err);
    res.status(500).json({ message: "Lỗi lấy lịch sử bàn" });
  }
};

// POST /api/banlichsu
export const createBanLichSu = async (req, res) => {
  try {
    const {
      so_ban,
      thoi_gian_vao = null,
      thoi_gian_ra = null,
      gio_dat = null,
    } = req.body;

    if (!so_ban) {
      return res.status(400).json({ message: "so_ban là bắt buộc" });
    }

    const row = await BanLichSuModel.create({
      so_ban,
      thoi_gian_vao,
      thoi_gian_ra,
      gio_dat,
    });

    res.status(201).json(row);
  } catch (err) {
    console.error("❌ Lỗi createBanLichSu:", err);
    res.status(500).json({
      message: "Không thể tạo lịch sử bàn",
      detail: err.message,
    });
  }
};

// PUT /api/banlichsu/:id
export const updateBanLichSu = async (req, res) => {
  try {
    const { id } = req.params;
    const { so_ban, thoi_gian_vao, thoi_gian_ra, gio_dat } = req.body;

    const updated = await BanLichSuModel.update(id, {
      so_ban,
      thoi_gian_vao,
      thoi_gian_ra,
      gio_dat,
    });

    if (!updated) {
      return res
        .status(404)
        .json({ message: "Không tìm thấy lịch sử để cập nhật" });
    }

    res.status(200).json(updated);
  } catch (err) {
    console.error("❌ Lỗi updateBanLichSu:", err);
    res.status(500).json({
      message: "Lỗi cập nhật lịch sử bàn",
      detail: err.message,
    });
  }
};

// DELETE /api/banlichsu/:id
export const deleteBanLichSu = async (req, res) => {
  try {
    const { id } = req.params;
    const del = await BanLichSuModel.delete(id);

    if (!del) {
      return res.status(404).json({ message: "Không tìm thấy lịch sử để xoá" });
    }

    res.status(200).json({ message: "Đã xoá lịch sử bàn" });
  } catch (err) {
    console.error("❌ Lỗi deleteBanLichSu:", err);
    res.status(500).json({ message: "Lỗi xoá lịch sử bàn" });
  }
};

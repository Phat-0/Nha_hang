// controllers/CongThucController.js
import CongThucModel from "../models/CongThucModel.js";

// GET /api/congthuc/:ma_mon
export const getCongThucByMon = async (req, res) => {
  try {
    const { ma_mon } = req.params;
    if (!ma_mon) {
      return res.status(400).json({ message: "Thiếu ma_mon" });
    }

    const rows = await CongThucModel.getByMon(ma_mon);
    return res.status(200).json(rows);
  } catch (err) {
    console.error("❌ Lỗi getCongThucByMon:", err);
    return res
      .status(500)
      .json({ message: "Lỗi lấy công thức món", detail: err.message });
  }
};

// POST /api/congthuc
export const createCongThuc = async (req, res) => {
  try {
    const { ma_mon, ma_nl, so_luong, don_vi_ct } = req.body;

    if (!ma_mon || !ma_nl || !so_luong) {
      return res
        .status(400)
        .json({ message: "ma_mon, ma_nl, so_luong là bắt buộc" });
    }

    const row = await CongThucModel.create({
      ma_mon,
      ma_nl,
      so_luong,
      don_vi_ct: don_vi_ct || null,
    });

    return res.status(201).json(row);
  } catch (err) {
    console.error("❌ Lỗi createCongThuc:", err);
    return res
      .status(500)
      .json({ message: "Lỗi tạo dòng công thức", detail: err.message });
  }
};

// PUT /api/congthuc/:ma_ct
export const updateCongThuc = async (req, res) => {
  try {
    const { ma_ct } = req.params;
    const { ma_nl, so_luong, don_vi_ct } = req.body;

    if (!ma_ct) {
      return res.status(400).json({ message: "Thiếu ma_ct" });
    }
    if (!ma_nl || !so_luong) {
      return res
        .status(400)
        .json({ message: "ma_nl, so_luong là bắt buộc" });
    }

    const updated = await CongThucModel.update(ma_ct, {
      ma_nl,
      so_luong,
      don_vi_ct: don_vi_ct || null,
    });

    if (!updated) {
      return res
        .status(404)
        .json({ message: "Không tìm thấy dòng công thức để cập nhật" });
    }

    return res.status(200).json(updated);
  } catch (err) {
    console.error("❌ Lỗi updateCongThuc:", err);
    return res
      .status(500)
      .json({ message: "Lỗi cập nhật dòng công thức", detail: err.message });
  }
};

// DELETE /api/congthuc/:ma_ct
export const deleteCongThuc = async (req, res) => {
  try {
    const { ma_ct } = req.params;

    if (!ma_ct) {
      return res.status(400).json({ message: "Thiếu ma_ct" });
    }

    const ok = await CongThucModel.delete(ma_ct);
    if (!ok) {
      return res
        .status(404)
        .json({ message: "Không tìm thấy dòng công thức để xoá" });
    }

    return res.status(200).json({ message: "Đã xoá dòng công thức" });
  } catch (err) {
    console.error("❌ Lỗi deleteCongThuc:", err);
    return res
      .status(500)
      .json({ message: "Lỗi xoá dòng công thức", detail: err.message });
  }
};

import BanModel from "../models/BanModel.js";

export const getAllBans = async (req, res) => {
  try {
    const { sort } = req.query; // 'number' | 'latest'
    const data = await BanModel.getAll({ sort });
    res.status(200).json(data);
  } catch (err) {
    console.error("❌ Lỗi getAllBans:", err.message);
    res.status(500).json({ error: "Lỗi khi lấy danh sách bàn" });
  }
};

export const getBanById = async (req, res) => {
  try {
    const data = await BanModel.getById(req.params.id);
    if (!data) return res.status(404).json({ message: "Không tìm thấy bàn" });
    res.status(200).json(data);
  } catch (err) {
    console.error("❌ Lỗi getBanById:", err.message);
    res.status(500).json({ error: "Lỗi khi lấy thông tin bàn" });
  }
};

export const createBan = async (req, res) => {
  try {
    const data = await BanModel.create(req.body);
    res.status(201).json(data);
  } catch (err) {
    console.error("❌ Lỗi createBan:", err.message);
    res.status(500).json({ error: "Không thể thêm bàn" });
  }
};

export const updateBan = async (req, res) => {
  try {
    const data = await BanModel.update(req.params.id, req.body);
    if (!data)
      return res
        .status(404)
        .json({ message: "Không tìm thấy bàn để cập nhật" });
    res.status(200).json(data);
  } catch (err) {
    console.error("❌ Lỗi updateBan:", err.message);
    res.status(500).json({ error: "Không thể cập nhật bàn" });
  }
};

export const deleteBan = async (req, res) => {
  try {
    const data = await BanModel.delete(req.params.id);
    if (!data)
      return res
        .status(404)
        .json({ message: "Không tìm thấy bàn để xoá" });
    res.status(200).json(data);
  } catch (err) {
    console.error("❌ Lỗi deleteBan:", err.message);
    res.status(500).json({ error: "Không thể xoá bàn" });
  }
};

export const searchBan = async (req, res) => {
  try {
    const { q } = req.query;
    const data = await BanModel.search(q || "");
    res.status(200).json(data);
  } catch (err) {
    console.error("❌ Lỗi searchBan:", err.message);
    res.status(500).json({ error: "Không thể tìm kiếm bàn" });
  }
};

// ============= LỊCH SỬ BÀN =============

export const getBanHistory = async (req, res) => {
  try {
    const { id } = req.params;
    const { limit } = req.query;

    const data = await BanModel.getHistoryByBan(id, limit || 20);
    res.status(200).json(data);
  } catch (err) {
    console.error("❌ Lỗi getBanHistory:", err.message);
    res.status(500).json({ error: "Không thể lấy lịch sử bàn" });
  }
};

// (tuỳ chọn) thêm lịch sử bàn từ admin
export const addBanHistory = async (req, res) => {
  try {
    const { so_ban, thoi_gian_vao, thoi_gian_ra, ghi_chu } = req.body;
    const data = await BanModel.addHistory({
      so_ban,
      thoi_gian_vao,
      thoi_gian_ra,
      ghi_chu,
    });
    res.status(201).json(data);
  } catch (err) {
    console.error("❌ Lỗi addBanHistory:", err.message);
    res.status(500).json({ error: "Không thể thêm lịch sử bàn" });
  }
};
export const checkoutBan = async (req, res) => {
  try {
    const { so_ban, gio_ra } = req.body;

    if (!so_ban || !gio_ra) {
      return res.status(400).json({ error: "Thiếu so_ban hoặc gio_ra" });
    }

    const ok = await BanModel.checkout(so_ban, gio_ra);
    if (!ok) {
      return res.status(400).json({ error: "Không thể checkout bàn" });
    }

    return res.status(200).json({ message: "OK" });
  } catch (err) {
    console.error("❌ Lỗi checkoutBan:", err.message);
    res.status(500).json({ error: "Lỗi server khi checkout bàn" });
  }
};
export const closeBanTable = async (req, res) => {
  try {
    const { so_ban } = req.body;

    if (!so_ban) {
      return res.status(400).json({ error: "Thiếu so_ban" });
    }

    const ok = await BanModel.closeTable(so_ban);
    if (!ok) {
      return res.status(400).json({ error: "Không thể đóng bàn" });
    }

    res.status(200).json({ message: "Đóng bàn thành công" });

  } catch (err) {
    console.error("❌ Lỗi closeBanTable:", err.message);
    res.status(500).json({ error: "Lỗi server khi đóng bàn" });
  }
};

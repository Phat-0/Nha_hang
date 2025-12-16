import KhoModel from "../models/KhoModel.js";

export const getAllKho = async (req, res) => {
  try {
    const data = await KhoModel.getAll();
    res.status(200).json(data);
  } catch (err) {
    console.error("❌ Lỗi getAllKho:", err.message);
    res.status(500).json({ error: "Lỗi khi lấy danh sách kho" });
  }
};

export const getKhoById = async (req, res) => {
  try {
    const data = await KhoModel.getById(req.params.id);
    if (!data) return res.status(404).json({ message: "Không tìm thấy nguyên liệu" });
    res.status(200).json(data);
  } catch (err) {
    console.error("❌ Lỗi getKhoById:", err.message);
    res.status(500).json({ error: "Lỗi khi lấy thông tin nguyên liệu" });
  }
};

export const createKho = async (req, res) => {
  try {
    const data = await KhoModel.create(req.body);
    res.status(201).json(data);
  } catch (err) {
    console.error("❌ Lỗi createKho:", err.message);
    res.status(500).json({ error: "Không thể thêm nguyên liệu" });
  }
};

export const updateKho = async (req, res) => {
  try {
    const data = await KhoModel.update(req.params.id, req.body);
    if (!data)
      return res
        .status(404)
        .json({ message: "Không tìm thấy nguyên liệu để cập nhật" });
    res.status(200).json(data);
  } catch (err) {
    console.error("❌ Lỗi updateKho:", err.message);
    res.status(500).json({ error: "Không thể cập nhật nguyên liệu" });
  }
};

export const deleteKho = async (req, res) => {
  try {
    const data = await KhoModel.delete(req.params.id);
    if (!data)
      return res
        .status(404)
        .json({ message: "Không tìm thấy nguyên liệu để xoá" });
    res.status(200).json(data);
  } catch (err) {
    console.error("❌ Lỗi deleteKho:", err.message);
    res.status(500).json({ error: "Không thể xoá nguyên liệu" });
  }
};

export const searchKho = async (req, res) => {
  try {
    const { q } = req.query;
    const data = await KhoModel.search(q || "");
    res.status(200).json(data);
  } catch (err) {
    console.error("❌ Lỗi searchKho:", err.message);
    res.status(500).json({ error: "Không thể tìm kiếm nguyên liệu" });
  }
};

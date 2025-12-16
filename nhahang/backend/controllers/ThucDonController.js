import ThucDonModel from "../models/ThucDonModel.js";

// =============== GET ALL ===============
export const getAllMon = async (req, res) => {
  try {
    const { noi_bat } = req.query;
    const onlyFeatured = noi_bat === "1" || noi_bat === "true";

    const data = await ThucDonModel.getAll({
      noi_bat: onlyFeatured ? true : undefined,
    });

    res.status(200).json(data);
  } catch (err) {
    console.error("❌ Lỗi getAllMon:", err);
    res.status(500).json({ message: "Lỗi lấy danh sách món ăn" });
  }
};

// =============== GET ONE ===============
export const getMonById = async (req, res) => {
  try {
    const { ma_mon } = req.params;
    const data = await ThucDonModel.getById(ma_mon);
    if (!data) {
      return res.status(404).json({ message: "Không tìm thấy món" });
    }
    res.status(200).json(data);
  } catch (err) {
    console.error("❌ Lỗi getMonById:", err);
    res.status(500).json({ message: "Lỗi lấy món ăn" });
  }
};

// =============== CREATE ===============
export const createMon = async (req, res) => {
  try {
    const duong_dan_anh = req.file ? `/images/${req.file.filename}` : null;

    const {
      ten_mon,
      mo_ta,
      gia,
      loai_mon,
      uu_dai,
      noi_bat, // string "true"/"false" hoặc boolean
    } = req.body;

    const flagNoiBat = noi_bat === "true" || noi_bat === true;

    const newMon = await ThucDonModel.create({
      ten_mon,
      mo_ta,
      gia,
      loai_mon,
      uu_dai,
      duong_dan_anh,
      noi_bat: flagNoiBat,
    });

    res.status(201).json(newMon);
  } catch (err) {
    console.error("❌ Lỗi createMon:", err);
    res.status(500).json({ message: "Lỗi tạo món ăn" });
  }
};

// =============== UPDATE ===============
export const updateMon = async (req, res) => {
  try {
    const { ma_mon } = req.params;
    if (!req.body) {
      return res.status(400).json({ message: "Dữ liệu cập nhật bị thiếu" });
    }

    const duong_dan_anh = req.file ? `/images/${req.file.filename}` : null;

    const {
      ten_mon,
      mo_ta,
      gia,
      loai_mon,
      uu_dai,
      noi_bat, // có thể undefined
    } = req.body;

    const flagNoiBat =
      typeof noi_bat === "undefined"
        ? null
        : noi_bat === "true" || noi_bat === true;

    const updated = await ThucDonModel.update(ma_mon, {
      ten_mon,
      mo_ta: mo_ta || null,
      gia,
      loai_mon: loai_mon || null,
      uu_dai: uu_dai || null,
      duong_dan_anh,
      noi_bat: flagNoiBat,
    });

    if (!updated) {
      return res
        .status(404)
        .json({ message: "Không tìm thấy món để cập nhật" });
    }

    res.status(200).json(updated);
  } catch (err) {
    console.error("❌ Lỗi updateMon:", err);
    res.status(500).json({ message: "Lỗi cập nhật món ăn" });
  }
};

// =============== DELETE ===============
export const deleteMon = async (req, res) => {
  try {
    const { ma_mon } = req.params;
    const result = await ThucDonModel.delete(ma_mon);
    if (!result) {
      return res
        .status(404)
        .json({ message: "Không tìm thấy món để xoá" });
    }
    res.status(200).json(result);
  } catch (err) {
    console.error("❌ Lỗi deleteMon:", err);
    res.status(500).json({ message: "Lỗi xoá món ăn" });
  }
};

// =============== TOGGLE NỔI BẬT ===============
export const toggleNoiBat = async (req, res) => {
  try {
    const { ma_mon } = req.params;
    const updated = await ThucDonModel.toggleNoiBat(ma_mon);
    if (!updated) {
      return res.status(404).json({ message: "Không tìm thấy món" });
    }
    res.status(200).json(updated);
  } catch (err) {
    console.error("❌ Lỗi toggleNoiBat:", err);
    res.status(500).json({ message: "Lỗi đổi trạng thái món nổi bật" });
  }
};

// (tuỳ chọn) Search
export const searchMon = async (req, res) => {
  try {
    const { q } = req.query;
    const data = await ThucDonModel.search(q || "");
    res.status(200).json(data);
  } catch (err) {
    console.error("❌ Lỗi searchMon:", err);
    res.status(500).json({ message: "Không thể tìm kiếm món" });
  }
};

// controllers/NguoiDungController.js
import pool from "../db/connect.js";

// GET /api/nguoidung?vai_tro=nhanvien
export const getNguoiDung = async (req, res) => {
  const { vai_tro } = req.query;
  try {
    let query = "SELECT * FROM NguoiDung";
    const params = [];

    if (vai_tro) {
      query += " WHERE vai_tro = $1";
      params.push(vai_tro);
    }

    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    console.error("Lỗi getNguoiDung:", err);
    res.status(500).json({ message: "Lỗi server", detail: err.message });
  }
};

// POST /api/nguoidung
export const createNguoiDung = async (req, res) => {
  const { tai_khoan, ten, mat_khau, email, cccd, sdt, vai_tro } = req.body;

  if (!tai_khoan || !ten || !mat_khau || !email) {
    return res
      .status(400)
      .json({ message: "tai_khoan, ten, mat_khau, email là bắt buộc" });
  }

  try {
    const { rows } = await pool.query(
      `INSERT INTO NguoiDung (tai_khoan, ten, mat_khau, email, cccd, sdt, vai_tro)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       RETURNING *`,
      [
        tai_khoan,
        ten,
        mat_khau, // tuỳ bạn mã hoá bcrypt hay không
        email,
        cccd || null,
        sdt || null,
        vai_tro || "nhanvien", // nếu FE quên gửi vẫn default nhanvien
      ]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error("Lỗi createNguoiDung:", err);

    // 23505 = unique_violation (trùng khoá chính hoặc unique)
    if (err.code === "23505") {
      return res.status(400).json({
        message: "Tài khoản hoặc email đã tồn tại",
        detail: err.detail,
      });
    }

    // 23514 = check_violation (sai vai_tro)
    if (err.code === "23514") {
      return res.status(400).json({
        message: "Giá trị vai_tro không hợp lệ",
        detail: err.detail,
      });
    }

    res.status(500).json({ message: "Lỗi server", detail: err.message });
  }
};

// PUT /api/nguoidung/:tai_khoan
export const updateNguoiDung = async (req, res) => {
  const { tai_khoan } = req.params;
  const { ten, mat_khau, email, cccd, sdt, vai_tro } = req.body;

  try {
    // Build query động: chỉ update những trường có gửi lên
    const fields = [];
    const values = [];
    let idx = 1;

    if (ten !== undefined) {
      fields.push(`ten = $${idx++}`);
      values.push(ten);
    }
    if (email !== undefined) {
      fields.push(`email = $${idx++}`);
      values.push(email);
    }
    if (mat_khau !== undefined) {
      fields.push(`mat_khau = $${idx++}`);
      values.push(mat_khau);
    }
    if (cccd !== undefined) {
      fields.push(`cccd = $${idx++}`);
      values.push(cccd || null);
    }
    if (sdt !== undefined) {
      fields.push(`sdt = $${idx++}`);
      values.push(sdt || null);
    }
    if (vai_tro !== undefined) {
      fields.push(`vai_tro = $${idx++}`);
      values.push(vai_tro);
    }

    if (fields.length === 0) {
      return res.status(400).json({ message: "Không có dữ liệu để cập nhật" });
    }

    values.push(tai_khoan);

    const { rows } = await pool.query(
      `UPDATE NguoiDung
       SET ${fields.join(", ")}
       WHERE tai_khoan = $${idx}
       RETURNING *`,
      values
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "Không tìm thấy người dùng" });
    }

    res.json(rows[0]);
  } catch (err) {
    console.error("Lỗi updateNguoiDung:", err);
    res.status(500).json({ message: "Lỗi server", detail: err.message });
  }
};

// DELETE /api/nguoidung/:tai_khoan
export const deleteNguoiDung = async (req, res) => {
  const { tai_khoan } = req.params;
  try {
    const { rowCount } = await pool.query(
      "DELETE FROM NguoiDung WHERE tai_khoan = $1",
      [tai_khoan]
    );
    if (rowCount === 0) {
      return res.status(404).json({ message: "Không tìm thấy người dùng" });
    }
    res.json({ message: "Đã xoá người dùng" });
  } catch (err) {
    console.error("Lỗi deleteNguoiDung:", err);
    res.status(500).json({ message: "Lỗi server", detail: err.message });
  }
};
export const dangKyBangSdt = async (req, res) => {
  try {
    const { sdt } = req.body;

    if (!sdt) {
      return res.status(400).json({ message: "Số điện thoại là bắt buộc" });
    }

    // 1. Kiểm tra xem số điện thoại này đã tồn tại chưa
    const checkUser = await pool.query(
      "SELECT * FROM NguoiDung WHERE sdt = $1 OR tai_khoan = $2",
      [sdt, sdt]
    );

    if (checkUser.rows.length > 0) {
      // 2. Nếu ĐÃ CÓ -> Trả về thông tin user luôn (Coi như Đăng nhập thành công)
      return res.status(200).json(checkUser.rows[0]);
    }

    // 3. Nếu CHƯA CÓ -> Tiến hành tạo mới (Đăng ký khách vãng lai)
    const tai_khoan = sdt;
    const mat_khau = sdt; // Dùng chính SDT làm pass mặc định
    const ten = `Khách ${sdt.slice(-4)}`;
    const email = `${sdt}@guest.local`;
    const vai_tro = "khach";

    const { rows } = await pool.query(
      `INSERT INTO NguoiDung (tai_khoan, ten, mat_khau, email, sdt, vai_tro)
       VALUES ($1,$2,$3,$4,$5,$6)
       RETURNING *`,
      [tai_khoan, ten, mat_khau, email, sdt, vai_tro]
    );

    // Trả về user mới tạo
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error("Lỗi dangKyBangSdt:", err);
    res.status(500).json({ message: "Lỗi server", detail: err.message });
  }
};
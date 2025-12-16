// backend/controllers/AuthController.js
import jwt from "jsonwebtoken";
import pool from "../db/connect.js";

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-very-long";

/**
 * Đăng ký tài khoản mới (vai_tro mặc định: 'khach')
 */
export const register = async (req, res) => {
  try {
    const { tai_khoan, ten, mat_khau, email, cccd, sdt } = req.body;

    if (!tai_khoan || !ten || !mat_khau || !email) {
      return res.status(400).json({ message: "Thiếu dữ liệu bắt buộc" });
    }

    // kiểm tra tài khoản tồn tại
    const exist = await pool.query(
      "SELECT tai_khoan FROM NguoiDung WHERE tai_khoan = $1 OR email = $2",
      [tai_khoan, email]
    );

    if (exist.rows.length > 0) {
      return res.status(400).json({ message: "Tài khoản hoặc email đã tồn tại" });
    }

    const vai_tro = "khach"; // đăng ký ngoài frontend mặc định là khách

    const result = await pool.query(
      `INSERT INTO NguoiDung (tai_khoan, ten, mat_khau, email, cccd, sdt, vai_tro)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       RETURNING tai_khoan, ten, email, cccd, sdt, vai_tro`,
      [tai_khoan, ten, mat_khau, email, cccd || null, sdt || null, vai_tro]
    );

    const user = result.rows[0];

    const token = jwt.sign(
      { tai_khoan: user.tai_khoan, vai_tro: user.vai_tro },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({ user, token });
  } catch (err) {
    console.error("Lỗi register:", err);
    res.status(500).json({ message: "Lỗi đăng ký" });
  }
};

/**
 * Đăng nhập
 */
export const login = async (req, res) => {
  try {
    const { tai_khoan, mat_khau } = req.body;

    if (!tai_khoan || !mat_khau) {
      return res.status(400).json({ message: "Thiếu tài khoản hoặc mật khẩu" });
    }

    const result = await pool.query(
      `SELECT tai_khoan, ten, mat_khau, email, cccd, sdt, vai_tro
       FROM NguoiDung
       WHERE tai_khoan = $1`,
      [tai_khoan]
    );

    if (result.rows.length === 0) {
      return res.status(400).json({ message: "Sai tài khoản hoặc mật khẩu" });
    }

    const user = result.rows[0];

    // 👉 hiện tại so sánh PLAIN TEXT cho khớp DB sẵn có
    if (user.mat_khau !== mat_khau) {
      return res.status(400).json({ message: "Sai tài khoản hoặc mật khẩu" });
    }

    // xoá mat_khau khỏi object trả về
    delete user.mat_khau;

    const token = jwt.sign(
      { tai_khoan: user.tai_khoan, vai_tro: user.vai_tro },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({ user, token });
  } catch (err) {
    console.error("Lỗi login:", err);
    res.status(500).json({ message: "Lỗi đăng nhập" });
  }
};

/**
 * Lấy thông tin user hiện tại từ token
 */
export const me = async (req, res) => {
  try {
    const { tai_khoan } = req.user; // từ middleware
    const result = await pool.query(
      `SELECT tai_khoan, ten, email, cccd, sdt, vai_tro
       FROM NguoiDung WHERE tai_khoan = $1`,
      [tai_khoan]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Không tìm thấy user" });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error("Lỗi me:", err);
    res.status(500).json({ message: "Lỗi lấy thông tin người dùng" });
  }
};

// backend/models/NguoiDungModel.js
import pool from "../db/connect.js";

// Lấy danh sách theo vai_tro (vd: nhanvien)
export async function getByRole(vai_tro) {
  const { rows } = await pool.query(
    "SELECT * FROM nguoidung WHERE vai_tro = $1 ORDER BY tai_khoan",
    [vai_tro]
  );
  return rows;
}

// Lấy 1 người dùng
export async function getById(tai_khoan) {
  const { rows } = await pool.query(
    "SELECT * FROM nguoidung WHERE tai_khoan = $1",
    [tai_khoan]
  );
  return rows[0];
}

// Thêm
export async function createNguoiDung(data) {
  const { tai_khoan, ten, mat_khau, email, cccd, sdt, vai_tro } = data;
  const { rows } = await pool.query(
    `INSERT INTO nguoidung (tai_khoan, ten, mat_khau, email, cccd, sdt, vai_tro)
     VALUES ($1,$2,$3,$4,$5,$6,$7)
     RETURNING *`,
    [tai_khoan, ten, mat_khau, email, cccd, sdt, vai_tro]
  );
  return rows[0];
}

// Sửa
export async function updateNguoiDung(tai_khoan, data) {
  const { ten, mat_khau, email, cccd, sdt, vai_tro } = data;
  const { rows } = await pool.query(
    `UPDATE nguoidung
     SET ten = $1,
         mat_khau = COALESCE($2, mat_khau),
         email = $3,
         cccd = $4,
         sdt = $5,
         vai_tro = $6
     WHERE tai_khoan = $7
     RETURNING *`,
    [ten, mat_khau || null, email, cccd, sdt, vai_tro, tai_khoan]
  );
  return rows[0];
}

// Xoá
export async function deleteNguoiDung(tai_khoan) {
  await pool.query("DELETE FROM nguoidung WHERE tai_khoan = $1", [tai_khoan]);
}

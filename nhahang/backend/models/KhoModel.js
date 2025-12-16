import pool from "../db/connect.js";

class KhoModel {
  static async getAll() {
    const result = await pool.query(
      "SELECT * FROM Kho ORDER BY ma_nl ASC"
    );
    return result.rows;
  }

  static async getById(id) {
    const result = await pool.query(
      "SELECT * FROM Kho WHERE ma_nl = $1",
      [id]
    );
    return result.rows[0] || null;
  }

  static async create({
    ten_nguyen_lieu,
    don_vi = null,
    so_luong = 0,
    so_luong_toi_thieu = 0,
    vi_tri = null,
  }) {
    const result = await pool.query(
      `
      INSERT INTO Kho
        (ten_nguyen_lieu, don_vi, so_luong, so_luong_toi_thieu, vi_tri)
      VALUES
        ($1, $2, $3, $4, $5)
      RETURNING *;
      `,
      [ten_nguyen_lieu, don_vi, so_luong, so_luong_toi_thieu, vi_tri]
    );
    return result.rows[0];
  }

  static async update(
    id,
    { ten_nguyen_lieu, don_vi, so_luong, so_luong_toi_thieu, vi_tri }
  ) {
    const result = await pool.query(
      `
      UPDATE Kho SET
        ten_nguyen_lieu    = $1,
        don_vi             = $2,
        so_luong           = $3,
        so_luong_toi_thieu = $4,
        vi_tri             = $5
      WHERE ma_nl = $6
      RETURNING *;
      `,
      [ten_nguyen_lieu, don_vi, so_luong, so_luong_toi_thieu, vi_tri, id]
    );
    return result.rows[0] || null;
  }

  static async delete(id) {
    const result = await pool.query(
      "DELETE FROM Kho WHERE ma_nl = $1 RETURNING *",
      [id]
    );
    if (result.rowCount === 0) return null;
    return { message: "Đã xoá nguyên liệu thành công" };
  }

  static async search(keyword) {
    const k = `%${keyword}%`;
    const result = await pool.query(
      `
      SELECT * FROM Kho
      WHERE LOWER(ten_nguyen_lieu) ILIKE LOWER($1)
         OR LOWER(vi_tri) ILIKE LOWER($1)
      ORDER BY ma_nl ASC;
      `,
      [k]
    );
    return result.rows;
  }
}

export default KhoModel;

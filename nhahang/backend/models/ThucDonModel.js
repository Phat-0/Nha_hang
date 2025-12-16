import pool from "../db/connect.js";

class ThucDonModel {
  // Lấy tất cả món (có thể lọc theo noi_bat)
  static async getAll({ noi_bat } = {}) {
    let query = "SELECT * FROM ThucDon";
    const params = [];

    if (noi_bat === true) {
      query += " WHERE noi_bat = TRUE";
    }

    query += " ORDER BY ma_mon ASC";

    const result = await pool.query(query, params);
    return result.rows;
  }

  // Lấy 1 món theo id
  static async getById(id) {
    const result = await pool.query(
      "SELECT * FROM ThucDon WHERE ma_mon = $1",
      [id]
    );
    return result.rows[0] || null;
  }

  // Tạo món mới
  static async create({
    ten_mon,
    mo_ta = null,
    gia,
    loai_mon = null,
    uu_dai = null,
    duong_dan_anh = null,
    noi_bat = false,
  }) {
    const result = await pool.query(
      `
      INSERT INTO ThucDon
        (ten_mon, mo_ta, gia, loai_mon, uu_dai, duong_dan_anh, noi_bat)
      VALUES
        ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *;
      `,
      [ten_mon, mo_ta, gia, loai_mon, uu_dai, duong_dan_anh, noi_bat]
    );
    return result.rows[0];
  }

  // Cập nhật món
  static async update(id, {
    ten_mon,
    mo_ta = null,
    gia,
    loai_mon = null,
    uu_dai = null,
    duong_dan_anh = null,      // nếu null -> giữ ảnh cũ
    noi_bat = null,            // nếu null -> giữ trạng thái cũ
  }) {
    const query = `
      UPDATE ThucDon SET
        ten_mon = $1,
        mo_ta   = $2,
        gia     = $3,
        loai_mon = $4,
        uu_dai  = $5,
        duong_dan_anh = COALESCE($6, duong_dan_anh),
        noi_bat = COALESCE($7, noi_bat)
      WHERE ma_mon = $8
      RETURNING *;
    `;

    const values = [
      ten_mon,
      mo_ta,
      gia,
      loai_mon,
      uu_dai,
      duong_dan_anh,
      noi_bat,
      id,
    ];

    const result = await pool.query(query, values);
    return result.rows[0] || null;
  }

  // Xoá món
  static async delete(id) {
    const result = await pool.query(
      "DELETE FROM ThucDon WHERE ma_mon = $1 RETURNING *",
      [id]
    );
    if (result.rowCount === 0) return null;
    return { message: "Đã xoá món thành công" };
  }

  // Toggle nổi bật
  static async toggleNoiBat(id) {
    const result = await pool.query(
      `
      UPDATE ThucDon
      SET noi_bat = NOT COALESCE(noi_bat, FALSE)
      WHERE ma_mon = $1
      RETURNING *;
      `,
      [id]
    );
    return result.rows[0] || null;
  }

  // (tuỳ chọn) Search theo tên / loại món
  static async search(keyword) {
    const k = `%${keyword}%`;
    const result = await pool.query(
      `
      SELECT * FROM ThucDon
      WHERE LOWER(ten_mon) ILIKE LOWER($1)
         OR LOWER(loai_mon) ILIKE LOWER($1)
      ORDER BY ma_mon ASC;
      `,
      [k]
    );
    return result.rows;
  }
}

export default ThucDonModel;

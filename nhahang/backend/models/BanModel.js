import pool from "../db/connect.js";

class BanModel {
 static async getAll({ sort } = {}) {
  // sort = 'latest' => sắp theo giờ vào gần nhất
  const orderClause =
    sort === "latest"
      ? "ORDER BY gio_vao_gan_nhat DESC NULLS LAST, b.so_ban ASC"
      : "ORDER BY b.so_ban ASC";

  const result = await pool.query(
    `
    SELECT 
      b.*,
      MAX(h.thoi_gian_vao) AS gio_vao_gan_nhat
    FROM Ban b
    LEFT JOIN BanLichSu h ON h.so_ban = b.so_ban
    GROUP BY b.so_ban, b.so_cho, b.trang_thai
    ${orderClause};
    `
  );

  return result.rows;
}


  static async getById(id) {
    const result = await pool.query(
      "SELECT * FROM Ban WHERE so_ban = $1",
      [id]
    );
    return result.rows[0] || null;
  }

  static async create({ so_cho, trang_thai = "trong" }) {
    const result = await pool.query(
      "INSERT INTO Ban (so_cho, trang_thai) VALUES ($1, $2) RETURNING *",
      [so_cho, trang_thai]
    );
    return result.rows[0];
  }

  static async update(id, { so_cho, trang_thai }) {
    const result = await pool.query(
      `
      UPDATE Ban 
      SET so_cho = $1,
          trang_thai = $2
      WHERE so_ban = $3
      RETURNING *;
      `,
      [so_cho, trang_thai, id]
    );
    return result.rows[0] || null;
  }

  static async delete(id) {
    const result = await pool.query(
      "DELETE FROM Ban WHERE so_ban = $1 RETURNING *",
      [id]
    );
    if (result.rowCount === 0) return null;
    return { message: "Đã xoá bàn thành công" };
  }

  static async search(keyword) {
    const result = await pool.query(
      `
      SELECT * FROM Ban
      WHERE CAST(so_ban AS TEXT) ILIKE $1
         OR CAST(so_cho AS TEXT) ILIKE $1
         OR LOWER(trang_thai) ILIKE LOWER($1)
      ORDER BY so_ban ASC;
      `,
      [`%${keyword}%`]
    );
    return result.rows;
  }

  // ================== HISTORY ==================

  static async getHistoryByBan(so_ban, limit = 20) {
    const result = await pool.query(
      `
      SELECT *
      FROM BanLichSu
      WHERE so_ban = $1
      ORDER BY thoi_gian_vao DESC
      LIMIT $2;
      `,
      [so_ban, limit]
    );
    return result.rows;
  }

  // (tuỳ chọn) thêm 1 bản ghi lịch sử
  static async addHistory({ so_ban, thoi_gian_vao, thoi_gian_ra, ghi_chu }) {
    const result = await pool.query(
      `
      INSERT INTO BanLichSu (so_ban, thoi_gian_vao, thoi_gian_ra, ghi_chu)
      VALUES ($1, $2, $3, $4)
      RETURNING *;
      `,
      [so_ban, thoi_gian_vao, thoi_gian_ra, ghi_chu]
    );
    return result.rows[0];
  }
static async checkout(so_ban, gio_ra) {
  try {
    // cập nhật giờ ra vào lịch sử
    await pool.query(
      `UPDATE BanLichSu
       SET thoi_gian_ra = $2
       WHERE so_ban = $1 AND thoi_gian_ra IS NULL`,
      [so_ban, gio_ra]
    );

    return true;

  } catch (err) {
    console.error("❌ Lỗi checkout model:", err.message);
    return false;
  }
}
static async closeTable(so_ban) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1) Set bàn về trạng thái 'trong'
    await client.query(
      `
      UPDATE Ban
      SET trang_thai = 'trong'
      WHERE so_ban = $1;
      `,
      [so_ban]
    );

    // 2) Đóng phiên lịch sử bàn (set thoi_gian_ra)
    await client.query(
      `
      UPDATE BanLichSu
      SET thoi_gian_ra = NOW()
      WHERE so_ban = $1
        AND thoi_gian_ra IS NULL;
      `,
      [so_ban]
    );

    await client.query("COMMIT");
    return true;
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("❌ Lỗi closeTable:", err.message);
    return false;
  } finally {
    client.release();
  }
}
}

export default BanModel;

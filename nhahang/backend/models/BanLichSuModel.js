// models/BanLichSuModel.js
import pool from "../db/connect.js";

class BanLichSuModel {
  // Lấy danh sách lịch sử (có lọc + phân trang)
  static async getAll({
    so_ban = null,
    from = null,      // thoi_gian_vao >= from
    to = null,        // thoi_gian_vao <= to
    page = 1,
    pageSize = 10,
  } = {}) {
    const p = Math.max(1, parseInt(page));
    const ps = Math.max(1, parseInt(pageSize));
    const offset = (p - 1) * ps;

    let whereClause = "WHERE 1=1";
    const params = [];
    let idx = 1;

    if (so_ban) {
      params.push(Number(so_ban));
      whereClause += ` AND so_ban = $${idx++}`;
    }

    if (from) {
      params.push(from);
      whereClause += ` AND thoi_gian_vao >= $${idx++}`;
    }

    if (to) {
      params.push(to);
      whereClause += ` AND thoi_gian_vao <= $${idx++}`;
    }

    // Đếm tổng
    const countQuery = `SELECT COUNT(*) FROM BanLichSu ${whereClause}`;
    const countRes = await pool.query(countQuery, params);
    const total = parseInt(countRes.rows[0].count, 10) || 0;
    const totalPages = Math.max(1, Math.ceil(total / ps));

    // Lấy dữ liệu 1 trang
    params.push(ps);
    params.push(offset);

    const dataQuery = `
      SELECT *
      FROM BanLichSu
      ${whereClause}
      ORDER BY thoi_gian_vao DESC
      LIMIT $${idx} OFFSET $${idx + 1};
    `;

    const dataRes = await pool.query(dataQuery, params);

    return {
      data: dataRes.rows,
      pagination: {
        page: p,
        pageSize: ps,
        total,
        totalPages,
      },
    };
  }

  static async getById(id) {
    const res = await pool.query(
      "SELECT * FROM BanLichSu WHERE id = $1",
      [id]
    );
    return res.rows[0] || null;
  }

  static async create({
    so_ban,
    thoi_gian_vao = null,
    thoi_gian_ra = null,
    gio_dat = null,
  }) {
    if (!so_ban) {
      throw new Error("so_ban là bắt buộc");
    }

    const res = await pool.query(
      `
      INSERT INTO BanLichSu (
        so_ban,
        thoi_gian_vao,
        thoi_gian_ra,
        gio_dat
      )
      VALUES (
        $1,
        COALESCE($2, NOW()),  -- nếu không gửi thì lấy thời điểm hiện tại
        $3,
        $4
      )
      RETURNING *;
      `,
      [so_ban, thoi_gian_vao, thoi_gian_ra, gio_dat]
    );

    return res.rows[0];
  }

  static async update(
    id,
    { so_ban = null, thoi_gian_vao = null, thoi_gian_ra = null, gio_dat = null }
  ) {
    const res = await pool.query(
      `
      UPDATE BanLichSu SET
        so_ban        = COALESCE($1, so_ban),
        thoi_gian_vao = COALESCE($2, thoi_gian_vao),
        thoi_gian_ra  = COALESCE($3, thoi_gian_ra),
        gio_dat       = COALESCE($4, gio_dat)
      WHERE id = $5
      RETURNING *;
      `,
      [so_ban, thoi_gian_vao, thoi_gian_ra, gio_dat, id]
    );

    return res.rows[0] || null;
  }

  static async delete(id) {
    const res = await pool.query(
      "DELETE FROM BanLichSu WHERE id = $1 RETURNING *",
      [id]
    );
    return res.rows[0] || null;
  }
}

export default BanLichSuModel;

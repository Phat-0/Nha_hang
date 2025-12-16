import pool from "../db/connect.js";

class BanDatModel {
  static async getAll({
    page = 1,
    limit = 10,
    search = "",
    sort = "desc", // asc | desc
    from,
    to,
  }) {
    // Ép kiểu an toàn
    page = Number(page);
    limit = Number(limit);
    if (!Number.isFinite(page) || page < 1) page = 1;
    if (!Number.isFinite(limit) || limit < 1) limit = 10;

    const offset = (page - 1) * limit;

    let query = `
      SELECT 
        bd.*,
        b.so_cho,
        COUNT(*) OVER() AS total_rows
      FROM BanDat bd
      LEFT JOIN Ban b ON bd.so_ban = b.so_ban
      WHERE 1=1
    `;

    const params = [];
    let idx = 1;

    if (search) {
      query += `
        AND (
          bd.ma_dat::TEXT ILIKE $${idx}
          OR bd.ten ILIKE $${idx}
          OR bd.so_ban::TEXT ILIKE $${idx}
        )
      `;
      params.push(`%${search}%`);
      idx++;
    }

    if (from) {
      query += ` AND bd.thoi_gian >= $${idx}`;
      params.push(from);
      idx++;
    }

    if (to) {
      query += ` AND bd.thoi_gian <= $${idx}`;
      params.push(to);
      idx++;
    }

    const sortSql = sort === "asc" ? "ASC" : "DESC";
    query += ` ORDER BY bd.thoi_gian ${sortSql} `;
    query += ` LIMIT $${idx} OFFSET $${idx + 1}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);
    const rows = result.rows;
    const totalRows = rows.length ? Number(rows[0].total_rows) : 0;
    const totalPages = Math.ceil(totalRows / limit);

    return {
      data: rows,
      pagination: {
        page,
        pageSize: limit,
        total: totalRows,
        totalPages,
      },
    };
  }

  static async getById(id) {
    const result = await pool.query(
      `SELECT * FROM BanDat WHERE ma_dat = $1`,
      [id]
    );
    return result.rows[0] || null;
  }

  static async create({ tai_khoan, ten, thoi_gian, ghi_chu, so_ban }) {
    const result = await pool.query(
      `
      INSERT INTO BanDat (tai_khoan, ten, thoi_gian, ghi_chu, so_ban)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *;
      `,
      [tai_khoan, ten, thoi_gian, ghi_chu, so_ban]
    );
    return result.rows[0];
  }

  static async update(id, { tai_khoan, ten, thoi_gian, ghi_chu, so_ban }) {
    const result = await pool.query(
      `
      UPDATE BanDat
      SET tai_khoan = $1,
          ten = $2,
          thoi_gian = $3,
          ghi_chu = $4,
          so_ban = $5
      WHERE ma_dat = $6
      RETURNING *;
      `,
      [tai_khoan, ten, thoi_gian, ghi_chu, so_ban, id]
    );
    return result.rows[0] || null;
  }

  static async delete(id) {
    const result = await pool.query(
      `DELETE FROM BanDat WHERE ma_dat = $1 RETURNING *`,
      [id]
    );
    return result.rows[0] || null;
  }
}

export default BanDatModel;

// models/DonMonModel.js
import pool from "../db/connect.js";

class DonMonModel {
  // Lấy danh sách đơn (admin/web)
  static async getAll({ search = "", loai = null, page = 1, pageSize = 10 } = {}) {
    const p = Math.max(1, parseInt(page));
    const ps = Math.max(1, parseInt(pageSize));
    const offset = (p - 1) * ps;

    let whereClause = "WHERE 1=1";
    const params = [];
    let paramIndex = 1;

    if (search) {
      params.push(`%${search}%`);
      whereClause += ` AND (
        LOWER(d.ten_nguoi_dat) ILIKE LOWER($${paramIndex})
        OR LOWER(d.tai_khoan) ILIKE LOWER($${paramIndex})
        OR CAST(d.so_ban AS TEXT) ILIKE $${paramIndex}
      )`;
      paramIndex++;
    }

    if (loai) {
      params.push(loai);
      whereClause += ` AND d.loai = $${paramIndex}`;
      paramIndex++;
    }

    // Đếm tổng số đơn
    const countQuery = `
      SELECT COUNT(*) 
      FROM DonMon d
      ${whereClause}
    `;
    const countResult = await pool.query(countQuery, params);
    const total = parseInt(countResult.rows[0].count, 10) || 0;
    const totalPages = Math.max(1, Math.ceil(total / ps));

    // Lấy dữ liệu + tổng tiền (tong_tien) mỗi đơn
    params.push(ps);
    params.push(offset);

    const dataQuery = `
      SELECT 
        d.*,
        COALESCE(SUM(ct.so_luong * ct.gia), 0) AS tong_tien
      FROM DonMon d
      LEFT JOIN ChiTietDon ct ON ct.ma_don = d.ma_don
      ${whereClause}
      GROUP BY d.ma_don
      ORDER BY d.ma_don DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1};
    `;

    const result = await pool.query(dataQuery, params);

    return {
      data: result.rows,
      pagination: {
        page: p,
        pageSize: ps,
        total,
        totalPages,
      },
    };
  }
  static async getById(id) {
    const result = await pool.query(
      "SELECT * FROM DonMon WHERE ma_don = $1",
      [id]
    );
    return result.rows[0] || null;
  }

  static async create({
    tai_khoan = null,
    ma_dat = null,
    so_ban = null,
    loai = "online",
    ten_nguoi_dat = null,
    thoi_gian = null,
    trang_thai = "draft",
  }) {
    const result = await pool.query(
      `
      INSERT INTO DonMon (
        tai_khoan,
        ma_dat,
        so_ban,
        thoi_gian,
        loai,
        ten_nguoi_dat,
        trang_thai
      )
      VALUES ($1, $2, $3, COALESCE($4, NOW()), $5, $6, $7)
      RETURNING *;
      `,
      [tai_khoan, ma_dat, so_ban, thoi_gian, loai, ten_nguoi_dat, trang_thai]
    );
    return result.rows[0];
  }

  static async update(
    id,
    {
      tai_khoan = null,
      ma_dat = null,
      so_ban = null,
      loai = "taicho",
      ten_nguoi_dat = null,
      thoi_gian = null,
      trang_thai = null,
    }
  ) {
    const result = await pool.query(
      `
      UPDATE DonMon SET
        tai_khoan     = $1,
        ma_dat        = $2,
        so_ban        = $3,
        thoi_gian     = COALESCE($4, thoi_gian),
        loai          = $5,
        ten_nguoi_dat = $6,
        trang_thai    = COALESCE($7, trang_thai)
      WHERE ma_don = $8
      RETURNING *;
      `,
      [tai_khoan, ma_dat, so_ban, thoi_gian, loai, ten_nguoi_dat, trang_thai, id]
    );

    return result.rows[0] || null;
  }

  static async delete(id) {
    const result = await pool.query(
      "DELETE FROM DonMon WHERE ma_don = $1 RETURNING *",
      [id]
    );
    return result.rows[0] || null;
  }

  static async search(keyword) {
    console.warn(
      "⚠️ DonMonModel.search đã lỗi thời, hãy dùng getAll({ search: keyword })"
    );
    const data = await this.getAll({
      search: keyword,
      page: 1,
      pageSize: 999999,
    });
    return data.data;
  }

  // 🔥 QUAN TRỌNG: chỉ lấy đơn TẠI CHỖ của PHIÊN BÀN ĐANG MỞ
  static async getByTableTaicho(so_ban) {
    const result = await pool.query(
      `
      SELECT 
        d.ma_don,
        d.so_ban,
        d.thoi_gian,
        d.loai,
        d.trang_thai,
        COALESCE(
          JSON_AGG(
            JSON_BUILD_OBJECT(
              'ma_mon', ct.ma_mon,
              'so_luong', ct.so_luong,
              'gia', ct.gia,
              'ghi_chu', ct.ghi_chu,
              'ten_mon', td.ten_mon
            )
          ) FILTER (WHERE ct.ma_don IS NOT NULL),
          '[]'
        ) AS items
      FROM DonMon d
      -- 🔗 Chỉ join với phiên lịch sử đang mở của bàn
      JOIN BanLichSu bls
        ON bls.so_ban = d.so_ban
       AND bls.thoi_gian_ra IS NULL
       AND d.thoi_gian >= bls.thoi_gian_vao
      LEFT JOIN ChiTietDon ct ON ct.ma_don = d.ma_don
      LEFT JOIN ThucDon td ON td.ma_mon = ct.ma_mon
      WHERE d.so_ban = $1
        AND d.loai = 'taicho'
      GROUP BY d.ma_don, d.so_ban, d.thoi_gian, d.loai, d.trang_thai
      ORDER BY d.ma_don ASC;
      `,
      [so_ban]
    );

    return result.rows;
  }
}

export default DonMonModel;

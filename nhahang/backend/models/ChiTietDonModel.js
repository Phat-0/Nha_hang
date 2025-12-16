// models/ChiTietDonModel.js
import pool from "../db/connect.js";

class ChiTietDonModel {
  // Lấy tất cả chi tiết của 1 đơn (kèm tên món)
  static async getByDon(ma_don) {
    const result = await pool.query(
      `
      SELECT 
        c.ma_ct AS id,        -- alias cho frontend
        c.ma_ct,
        c.ma_don,
        c.ma_mon,
        c.so_luong,
        c.gia,
        c.ghi_chu,
        t.ten_mon
      FROM ChiTietDon c
      JOIN ThucDon t ON t.ma_mon = c.ma_mon
      WHERE c.ma_don = $1
      ORDER BY c.ma_ct
      `,
      [ma_don]
    );
    return result.rows;
  }

  // Tạo 1 chi tiết đơn
  static async create({ ma_don, ma_mon, so_luong, gia, ghi_chu = null }) {
    const result = await pool.query(
      `
      INSERT INTO ChiTietDon (ma_don, ma_mon, so_luong, gia, ghi_chu)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *;
      `,
      [ma_don, ma_mon, so_luong, gia, ghi_chu]
    );
    return result.rows[0];
  }

  // Cập nhật 1 chi tiết đơn theo ma_ct
  static async update(
    id,
    { ma_mon = null, so_luong = null, gia = null, ghi_chu = null }
  ) {
    const result = await pool.query(
      `
      UPDATE ChiTietDon
      SET
        ma_mon   = COALESCE($1, ma_mon),
        so_luong = COALESCE($2, so_luong),
        gia      = COALESCE($3, gia),
        ghi_chu  = COALESCE($4, ghi_chu)
      WHERE ma_ct = $5
      RETURNING *;
      `,
      [ma_mon, so_luong, gia, ghi_chu, id]
    );
    return result.rows[0] || null;
  }

  // Xoá 1 chi tiết đơn theo ma_ct
  static async delete(id) {
    const result = await pool.query(
      "DELETE FROM ChiTietDon WHERE ma_ct = $1 RETURNING *;",
      [id]
    );
    return result.rows[0] || null;
  }

  // ⭐ BULK REPLACE: xoá hết chi tiết cũ của 1 đơn rồi thêm lại toàn bộ items mới
  static async bulkReplace(ma_don, items = []) {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      // 1. Xoá hết chi tiết cũ của đơn này
      await client.query("DELETE FROM ChiTietDon WHERE ma_don = $1", [ma_don]);

      // 2. Nếu không có items mới => coi như xoá sạch, trả về []
      if (!items.length) {
        await client.query("COMMIT");
        return [];
      }

      const inserted = [];

      for (const it of items) {
        const result = await client.query(
          `
          INSERT INTO ChiTietDon (ma_don, ma_mon, so_luong, gia, ghi_chu)
          VALUES ($1, $2, $3, $4, $5)
          RETURNING *;
          `,
          [ma_don, it.ma_mon, it.so_luong, it.gia, it.ghi_chu || null]
        );
        inserted.push(result.rows[0]);
      }

      await client.query("COMMIT");
      return inserted;
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }
}

export default ChiTietDonModel;

// models/CongThucModel.js
import pool from "../db/connect.js";

class CongThucModel {
  static async getByMon(ma_mon) {
    const result = await pool.query(
      `
      SELECT 
        c.ma_ct,
        c.ma_mon,
        c.ma_nl,
        c.so_luong,
        c.don_vi_ct,
        k.ten_nguyen_lieu,
        k.don_vi
      FROM CongThuc c
      JOIN Kho k ON k.ma_nl = c.ma_nl
      WHERE c.ma_mon = $1
      ORDER BY c.ma_ct ASC;
      `,
      [ma_mon]
    );
    return result.rows;
  }

  static async create({ ma_mon, ma_nl, so_luong, don_vi_ct }) {
    const result = await pool.query(
      `
      INSERT INTO CongThuc (ma_mon, ma_nl, so_luong, don_vi_ct)
      VALUES ($1, $2, $3, $4)
      RETURNING ma_ct, ma_mon, ma_nl, so_luong, don_vi_ct;
      `,
      [ma_mon, ma_nl, so_luong, don_vi_ct]
    );
    return result.rows[0];
  }

  static async update(ma_ct, { ma_nl, so_luong, don_vi_ct }) {
    const result = await pool.query(
      `
      UPDATE CongThuc
      SET ma_nl = $2,
          so_luong = $3,
          don_vi_ct = $4
      WHERE ma_ct = $1
      RETURNING ma_ct, ma_mon, ma_nl, so_luong, don_vi_ct;
      `,
      [ma_ct, ma_nl, so_luong, don_vi_ct]
    );
    return result.rows[0] || null;
  }

  static async delete(ma_ct) {
    const result = await pool.query(
      `DELETE FROM CongThuc WHERE ma_ct = $1`,
      [ma_ct]
    );
    return result.rowCount > 0;
  }
}

export default CongThucModel;

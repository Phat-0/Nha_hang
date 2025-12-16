// src/services/InventoryService.js
import pool from "../db/connect.js";

export const applyOrderToInventory = async (ma_don, factor = 1) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1) Lấy chi tiết đơn
    const resCT = await client.query(
      `
      SELECT 
        ct.ma_mon,
        ct.so_luong AS so_phan
      FROM ChiTietDon ct
      WHERE ct.ma_don = $1;
      `,
      [ma_don]
    );

    const chiTiet = resCT.rows;
    if (chiTiet.length === 0) {
      await client.query("COMMIT");
      return;
    }

    for (const row of chiTiet) {
      const { ma_mon, so_phan } = row;
      if (!ma_mon || !so_phan) continue;

      // 2) Lấy công thức + đơn vị kho + đơn vị công thức
      const resCTMon = await client.query(
        `
        SELECT 
          c.ma_ct,
          c.ma_nl,
          c.so_luong      AS so_luong_ct,   -- theo don_vi_ct
          c.don_vi_ct     AS don_vi_ct,
          k.don_vi        AS don_vi_kho
        FROM CongThuc c
        JOIN Kho k ON k.ma_nl = c.ma_nl
        WHERE c.ma_mon = $1;
        `,
        [ma_mon]
      );

      const ctMon = resCTMon.rows;
      if (ctMon.length === 0) continue;

      for (const ct of ctMon) {
        const { ma_nl, so_luong_ct, don_vi_ct, don_vi_kho } = ct;
        if (!ma_nl || !so_luong_ct) continue;

        const khoUnit = don_vi_kho || null;
        const recipeUnit = don_vi_ct || khoUnit;

        // 1 phần món = so_luong_ct (recipeUnit)
        // => chuyển sang đơn vị kho
        const perServingBase = convertValue(so_luong_ct, recipeUnit, khoUnit);

        // Tổng phải trừ / cộng
        const totalBase = Number(perServingBase) * Number(so_phan);
        if (!totalBase || totalBase <= 0) continue;

        const delta = factor * totalBase;

        // 3) Ghi biến động tồn kho
        await client.query(
          `
          INSERT INTO BienDongTonKho (ma_nl, loai_giao_dich, so_luong, tham_chieu)
          VALUES ($1, $2, $3, $4);
          `,
          [
            ma_nl,
            factor === 1 ? "xuat" : "dieu_chinh",
            Math.abs(delta),
            `Don mon #${ma_don} - Mon #${ma_mon}`,
          ]
        );

        // 4) Cập nhật Kho (delta đã âm/dương theo factor)
        await client.query(
          `
          UPDATE Kho
          SET so_luong = so_luong - $1
          WHERE ma_nl = $2;
          `,
          [delta, ma_nl]
        );
      }
    }

    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("❌ Lỗi applyOrderToInventory:", err);
    throw err;
  } finally {
    client.release();
  }
};

export const revertOrderInventory = async (ma_don) => {
  // factor = -1 => cộng lại lượng đã trừ
  return applyOrderToInventory(ma_don, -1);
};
export default {
  applyOrderToInventory,
  revertOrderInventory,
};
export const convertValue = (value, from, to) => {
  const v = Number(value) || 0;
  if (!from || !to || from === to) return v;

  // weight
  if (from === "kg" && to === "g") return v * 1000;
  if (from === "g" && to === "kg") return v / 1000;

  // volume
  if (from === "L" && to === "ml") return v * 1000;
  if (from === "ml" && to === "L") return v / 1000;

  // khác loại (kg -> L ...) không convert
  return v;
};
// controllers/DonMonController.js
import DonMonModel from "../models/DonMonModel.js";
import pool from "../db/connect.js";
import {
  applyOrderToInventory,
  revertOrderInventory,
} from "../services/InventoryService.js";

// =============== GET ALL ===============
export const getAllDon = async (req, res) => {
  try {
    const { search, loai, page, pageSize } = req.query;

    const data = await DonMonModel.getAll({
      search: search || "",
      loai: loai || null, // 'online' | 'taicho' | null
      page,
      pageSize,
    });

    res.status(200).json(data);
  } catch (err) {
    console.error("❌ Lỗi getAllDon:", err);
    res.status(500).json({ message: "Lỗi lấy danh sách đơn món" });
  }
};

// =============== GET ONE ===============
export const getDonById = async (req, res) => {
  try {
    const { ma_don } = req.params;
    const data = await DonMonModel.getById(ma_don);
    if (!data) {
      return res.status(404).json({ message: "Không tìm thấy đơn" });
    }
    res.status(200).json(data);
  } catch (err) {
    console.error("❌ Lỗi getDonById:", err);
    res.status(500).json({ message: "Lỗi lấy đơn món" });
  }
};

// =============== CREATE ===============
export const createDon = async (req, res) => {
  try {
    const {
      tai_khoan = null,  // SĐT khách (nếu có)
      ma_dat = null,
      so_ban = null,
      loai = "taicho",
      ten_nguoi_dat = null,
      thoi_gian = null,
      trang_thai = "draft",
    } = req.body;

    // 1️⃣ Bắt buộc phải có số bàn
    if (!so_ban) {
      return res.status(400).json({ message: "Thiếu số bàn" });
    }

    // 2️⃣ Kiểm tra bàn có tồn tại không
    const checkBan = await pool.query(
      "SELECT 1 FROM Ban WHERE so_ban = $1",
      [so_ban]
    );
    if (checkBan.rowCount === 0) {
      return res.status(400).json({
        message: `Bàn ${so_ban} chưa được tạo trong hệ thống`,
      });
    }

    // 3️⃣ Validate loai
    if (loai && !["online", "taicho"].includes(loai)) {
      return res.status(400).json({ message: "Giá trị loai không hợp lệ" });
    }

    // 3.b️⃣ Nếu có tai_khoan (SĐT) => đảm bảo user tồn tại trong NguoiDung
    if (tai_khoan) {
      try {
        const rsUser = await pool.query(
          "SELECT tai_khoan FROM NguoiDung WHERE tai_khoan = $1",
          [tai_khoan]
        );

        if (rsUser.rowCount === 0) {
          // Chưa có user -> tự tạo 1 khách
          const sdt = tai_khoan;
          const tenAuto =
            sdt.length >= 4 ? `Khách ${sdt.slice(-4)}` : `Khách ${sdt}`;
          const emailAuto = `${sdt}@guest.local`;

          await pool.query(
            `INSERT INTO NguoiDung (tai_khoan, ten, mat_khau, email, cccd, sdt, vai_tro)
             VALUES ($1,$2,$3,$4,$5,$6,$7)`,
            [
              sdt,          // tai_khoan
              tenAuto,      // ten
              sdt,          // mat_khau (tạm = sdt)
              emailAuto,    // email giả, đảm bảo NOT NULL + UNIQUE
              null,         // cccd
              sdt,          // sdt
              "khach",      // vai_tro
            ]
          );
        }
      } catch (errUser) {
        // Nếu lỗi do trùng unique (race condition) thì bỏ qua
        if (errUser.code === "23505") {
          console.warn("⚠ User đã tồn tại khi auto-tạo (OK bỏ qua).");
        } else {
          console.error("❌ Lỗi auto tạo khách từ SĐT:", errUser);
          // Không throw để không chặn tạo đơn, vì có thể user đã sinh ở nơi khác
        }
      }
    }

    // 4️⃣ Xử lý lịch sử bàn cho đơn "tại chỗ"
    if (loai === "taicho") {
      const openHistory = await pool.query(
        `
        SELECT id 
        FROM BanLichSu
        WHERE so_ban = $1
          AND thoi_gian_ra IS NULL
        ORDER BY thoi_gian_vao DESC
        LIMIT 1
        `,
        [so_ban]
      );

      if (openHistory.rowCount === 0) {
        await pool.query(
          `
          INSERT INTO BanLichSu (so_ban, thoi_gian_vao, gio_dat)
          VALUES ($1, COALESCE($2::timestamp, NOW()), $3)
          `,
          [so_ban, thoi_gian, ten_nguoi_dat || null]
        );
      }
    }

    // 5️⃣ Tạo đơn món
    const data = await DonMonModel.create({
      tai_khoan, // lúc này chắc chắn không vi phạm FK nữa (nếu không null)
      ma_dat,
      so_ban,
      loai,
      ten_nguoi_dat,
      thoi_gian,
      trang_thai,
    });

    // 6️⃣ Nếu đơn tại chỗ -> set trạng_thái bàn = 'dangphucvu'
    if (loai === "taicho") {
      await pool.query(
        "UPDATE Ban SET trang_thai = 'dangphucvu' WHERE so_ban = $1",
        [so_ban]
      );
    }

    res.status(201).json(data);
  } catch (err) {
    console.error("❌ Lỗi createDon:", err);
    res
      .status(500)
      .json({ message: "Không thể tạo đơn món", detail: err.message });
  }
};

// =============== UPDATE ===============
export const updateDon = async (req, res) => {
  try {
    const { id, ma_don } = req.params;
    const donId = ma_don || id;

    const {
      tai_khoan = null,
      ma_dat = null,
      so_ban = null,
      loai = "taicho",
      ten_nguoi_dat = null,
      thoi_gian = null,
      trang_thai = null,
    } = req.body;

    if (loai && !["online", "taicho"].includes(loai)) {
      return res.status(400).json({ message: "Giá trị loai không hợp lệ" });
    }

    if (!donId) {
      return res.status(400).json({ message: "Thiếu mã đơn món (ma_don)" });
    }

    const oldDon = await DonMonModel.getById(donId);
    if (!oldDon) {
      return res.status(404).json({ message: "Không tìm thấy đơn món" });
    }

    const updated = await DonMonModel.update(donId, {
      tai_khoan,
      ma_dat,
      so_ban,
      loai,
      ten_nguoi_dat,
      thoi_gian,
      trang_thai,
    });

    // 🔥 Chỉ trừ kho khi: đơn web & từ trạng thái khác -> confirmed
    const wasConfirmed = oldDon.trang_thai === "confirmed";
    const nowConfirmed = updated.trang_thai === "confirmed";

    if (updated.loai === "online" && !wasConfirmed && nowConfirmed) {
      try {
        await applyOrderToInventory(donId, 1);
      } catch (err) {
        console.error("❌ Lỗi trừ kho khi confirm đơn web:", err);
      }
    }

    return res.status(200).json(updated);
  } catch (err) {
    console.error("❌ updateDon:", err);
    return res
      .status(500)
      .json({ message: "Lỗi cập nhật đơn món", detail: err.message });
  }
};

// =============== DELETE (đóng bàn / huỷ đơn online) ===============
export const deleteDon = async (req, res) => {
  try {
    const { ma_don } = req.params;

    const donResult = await pool.query(
      "SELECT ma_don, so_ban, loai, trang_thai FROM DonMon WHERE ma_don = $1",
      [ma_don]
    );

    if (donResult.rowCount === 0) {
      return res.status(404).json({ message: "Không tìm thấy đơn để xử lý" });
    }

    const don = donResult.rows[0];

    // ⭐ ĐƠN TẠI CHỖ -> reset bàn, KHÔNG xoá DB
    if (don.loai === "taicho") {
      await pool.query(
        `UPDATE DonMon SET trang_thai = 'confirmed' WHERE ma_don = $1`,
        [ma_don]
      );

      if (don.so_ban) {
        await pool.query(
          `UPDATE Ban SET trang_thai = 'trong' WHERE so_ban = $1`,
          [don.so_ban]
        );

        await pool.query(
          `
          UPDATE BanLichSu
          SET thoi_gian_ra = NOW()
          WHERE so_ban = $1
            AND thoi_gian_ra IS NULL
          `,
          [don.so_ban]
        );
      }

      return res.status(200).json({
        message:
          "Đã kết thúc phục vụ bàn tại chỗ: đơn 'confirmed', bàn 'trong', cập nhật lịch sử. Không xoá dữ liệu đơn/chi tiết.",
      });
    }

    // ⭐ ĐƠN ONLINE ===========================

    if (don.trang_thai === "confirmed") {
      try {
        await revertOrderInventory(ma_don);
      } catch (err) {
        console.error("❌ Lỗi hoàn kho khi huỷ đơn:", err);
      }
    }

    await pool.query("DELETE FROM ChiTietDon WHERE ma_don = $1", [ma_don]);
    const deletedDon = await DonMonModel.delete(ma_don);

    if (!deletedDon) {
      return res.status(404).json({ message: "Không tìm thấy đơn để xoá" });
    }

    return res.status(200).json({
      message:
        "Đã xoá đơn online. Nếu đơn ở trạng thái 'confirmed' thì tồn kho đã được hoàn lại.",
    });
  } catch (err) {
    console.error("❌ Lỗi deleteDon:", err);
    res.status(500).json({
      message: "Lỗi xử lý xoá / huỷ đơn món",
      detail: err.message,
    });
  }
};

// =============== SEARCH ===============
export const searchDon = async (req, res) => {
  try {
    const { q } = req.query;
    const data = await DonMonModel.search(q || "");
    res.status(200).json(data);
  } catch (err) {
    console.error("❌ Lỗi searchDon:", err);
    res.status(500).json({ message: "Không thể tìm kiếm đơn món" });
  }
};

// =============== GET BY TABLE (TẠI CHỖ) – API cho tablet ===============
export const getDonByTableTaicho = async (req, res) => {
  try {
    const { so_ban } = req.params;
    if (!so_ban) {
      return res.status(400).json({ message: "Thiếu số bàn" });
    }

    const rsHistory = await pool.query(
      `
      SELECT thoi_gian_vao
      FROM BanLichSu
      WHERE so_ban = $1
        AND thoi_gian_ra IS NULL
      ORDER BY thoi_gian_vao DESC
      LIMIT 1
      `,
      [so_ban]
    );

    if (rsHistory.rowCount === 0) {
      return res.status(200).json([]);
    }

    const thoi_gian_vao = rsHistory.rows[0].thoi_gian_vao;

    const sql = `
      SELECT 
        d.ma_don,
        d.tai_khoan,
        d.so_ban,
        d.thoi_gian,
        d.loai,
        d.ten_nguoi_dat,
        d.trang_thai,
        COALESCE(
          json_agg(
            json_build_object(
              'ma_mon', td.ma_mon,
              'ten_mon', td.ten_mon,
              'so_luong', ct.so_luong,
              'gia', ct.gia,
              'ghi_chu', ct.ghi_chu
            )
          ) FILTER (WHERE ct.ma_ct IS NOT NULL),
          '[]'
        ) AS items
      FROM DonMon d
      LEFT JOIN ChiTietDon ct ON ct.ma_don = d.ma_don
      LEFT JOIN ThucDon   td ON td.ma_mon = ct.ma_mon
      WHERE d.so_ban = $1
        AND d.loai   = 'taicho'
        AND d.trang_thai <> 'cancelled'
        AND d.thoi_gian >= $2
      GROUP BY d.ma_don
      ORDER BY d.thoi_gian ASC;
    `;

    const rsDon = await pool.query(sql, [so_ban, thoi_gian_vao]);
    return res.status(200).json(rsDon.rows);
  } catch (err) {
    console.error("❌ Lỗi getDonByTableTaicho:", err.message);
    return res.status(500).json({ message: "Lỗi lấy đơn món theo bàn" });
  }
};

// =============== HUỶ TOÀN BỘ ĐƠN (trong 5 phút) ===============
export const cancelDon = async (req, res) => {
  const client = await pool.connect();

  try {
    const { id, ma_don } = req.params;
    const donId = ma_don || id;

    if (!donId) {
      await client.query("ROLLBACK");
      return res.status(400).json({ message: "Thiếu mã đơn (id/ma_don)" });
    }

    await client.query("BEGIN");

    const rs = await client.query(
      "SELECT loai, thoi_gian, trang_thai FROM DonMon WHERE ma_don = $1 FOR UPDATE",
      [donId]
    );

    if (rs.rowCount === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Không tìm thấy đơn" });
    }

    const don = rs.rows[0];

    if (don.trang_thai === "cancelled") {
      await client.query("ROLLBACK");
      return res.status(400).json({ message: "Đơn đã bị huỷ trước đó" });
    }

    const createdAt = don.thoi_gian;
    const now = new Date();
    const diffMs = now.getTime() - createdAt.getTime();
    const diffMin = diffMs / 60000;

    if (diffMin > 5) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        message: "Đơn đã quá thời gian cho phép huỷ (5 phút)",
      });
    }

    if (don.trang_thai === "confirmed") {
      try {
        await revertOrderInventory(donId);
      } catch (err) {
        console.error("❌ Lỗi hoàn kho khi huỷ đơn:", err);
      }
    }

    await client.query("DELETE FROM ChiTietDon WHERE ma_don = $1", [donId]);
    await client.query("DELETE FROM DonMon WHERE ma_don = $1", [donId]);

    await client.query("COMMIT");

    return res.status(200).json({
      message: "Huỷ đơn thành công, đã xoá khỏi cơ sở dữ liệu",
    });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("❌ Lỗi cancelDon:", err);
    return res.status(500).json({
      message: "Không thể huỷ đơn",
      detail: err.message,
    });
  } finally {
    client.release();
  }
};

// =============== HUỶ 1 MÓN TRONG ĐƠN (trong 5 phút) ===============
export const cancelOrderItem = async (req, res) => {
  try {
    const { ma_don, ma_mon } = req.params;

    const rsDon = await pool.query(
      "SELECT thoi_gian, trang_thai FROM DonMon WHERE ma_don = $1",
      [ma_don]
    );

    if (rsDon.rowCount === 0) {
      return res.status(404).json({ message: "Không tìm thấy đơn" });
    }

    const don = rsDon.rows[0];

    if (don.trang_thai === "cancelled") {
      return res.status(400).json({ message: "Đơn này đã bị huỷ" });
    }

    const createdAt = don.thoi_gian;
    const now = new Date();
    const diffMs = now.getTime() - createdAt.getTime();
    const diffMin = diffMs / 60000;

    if (diffMin > 5) {
      return res.status(400).json({
        message: "Đơn đã quá thời gian cho phép huỷ món (5 phút)",
      });
    }

    const rsCt = await pool.query(
      "SELECT ma_ct FROM ChiTietDon WHERE ma_don = $1 AND ma_mon = $2",
      [ma_don, ma_mon]
    );

    if (rsCt.rowCount === 0) {
      return res
        .status(404)
        .json({ message: "Không tìm thấy món trong đơn để huỷ" });
    }

    await pool.query(
      "DELETE FROM ChiTietDon WHERE ma_don = $1 AND ma_mon = $2",
      [ma_don, ma_mon]
    );

    const rsRemain = await pool.query(
      "SELECT COUNT(*) AS cnt FROM ChiTietDon WHERE ma_don = $1",
      [ma_don]
    );

    if (parseInt(rsRemain.rows[0].cnt, 10) === 0) {
      await pool.query(
        "UPDATE DonMon SET trang_thai = 'cancelled' WHERE ma_don = $1",
        [ma_don]
      );
    }

    return res.status(200).json({ message: "Huỷ món trong đơn thành công" });
  } catch (err) {
    console.error("❌ Lỗi cancelOrderItem:", err);
    return res.status(500).json({
      message: "Không thể huỷ món",
      detail: err.message,
    });
  }
};

export const getRevenueByDay = async (req, res) => {
  try {
    let { from, to, days } = req.query;

    let fromDate;
    let toDate;

    if (from && to) {
      fromDate = new Date(from);
      toDate = new Date(to);
    } else {
      const d = parseInt(days, 10);
      const rangeDays = !isNaN(d) && d > 0 ? d : 7;

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      toDate = new Date(today);
      toDate.setDate(toDate.getDate() + 1);

      fromDate = new Date(today);
      fromDate.setDate(fromDate.getDate() - (rangeDays - 1));
    }

    const sql = `
      SELECT 
        DATE(d.thoi_gian) AS ngay,
        SUM(ct.so_luong * ct.gia) AS tong_doanh_thu
      FROM DonMon d
      JOIN ChiTietDon ct ON ct.ma_don = d.ma_don
      WHERE d.thoi_gian >= $1
        AND d.thoi_gian < $2
        AND d.trang_thai <> 'cancelled'
      GROUP BY DATE(d.thoi_gian)
      ORDER BY ngay ASC;
    `;

    const { rows } = await pool.query(sql, [fromDate, toDate]);

    return res.status(200).json({
      from: fromDate,
      to: toDate,
      data: rows,
    });
  } catch (err) {
    console.error("❌ Lỗi getRevenueByDay:", err);
    return res.status(500).json({
      message: "Lỗi lấy doanh thu theo ngày",
      detail: err.message,
    });
  }
};

// controllers/banDatController.js
import pool from "../db/connect.js";
import BanDatModel from "../models/BanDatModel.js";

// =============== LẤY DANH SÁCH ===============
export const getAllBanDat = async (req, res) => {
  try {
    const {
      page = 1,
      pageSize = 10,
      search = "",
      sort = "latest", // 'latest' | 'oldest'
      from,
      to,
    } = req.query;

    const sortDir = sort === "oldest" ? "asc" : "desc";

    const data = await BanDatModel.getAll({
      page,
      limit: pageSize,
      search,
      sort: sortDir, // BanDatModel đang dùng 'asc' | 'desc'
      from,
      to,
    });

    res.status(200).json(data); // { data, pagination }
  } catch (err) {
    console.error("Lỗi getAllBanDat:", err);
    res.status(500).json({ message: "Lỗi lấy danh sách bàn đặt" });
  }
};

// =============== LẤY 1 BÀN ĐẶT ===============
export const getBanDatById = async (req, res) => {
  try {
    const { ma_dat } = req.params; // router dùng :ma_dat
    const row = await BanDatModel.getById(ma_dat);

    if (!row) {
      return res.status(404).json({ message: "Không tìm thấy bàn đặt" });
    }

    res.status(200).json(row);
  } catch (err) {
    console.error("Lỗi getBanDatById:", err);
    res.status(500).json({ message: "Lỗi lấy chi tiết bàn đặt" });
  }
};

export const createBanDat = async (req, res) => {
  const {
    sdt,          // dùng cho khách vãng lai / TableLayout
    tai_khoan,    // dùng cho admin (nếu muốn gán user có sẵn)
    ten,
    thoi_gian,
    ghi_chu,
    so_ban,
    so_khach,     // đang đưa vào ghi_chu (text) nếu cần
  } = req.body;

  if (!thoi_gian || !so_ban) {
    return res.status(400).json({
      message: "thoi_gian và so_ban là bắt buộc",
    });
  }

  // Ưu tiên sdt -> dùng làm tài khoản, nếu không có mới dùng tai_khoan
  if (!sdt && !tai_khoan) {
    return res.status(400).json({
      message: "Cần truyền ít nhất sdt hoặc tai_khoan",
    });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    let userRow = null;
    let account = null;   // giá trị sẽ gán vào BanDat.tai_khoan
    let phone = null;     // dùng để tạo user nếu cần

    if (sdt) {
      phone = sdt.trim();
      account = phone;
    } else if (tai_khoan) {
      account = tai_khoan.trim();
    }

    // 1) Tìm user theo tai_khoan (account)
    let userRes = await client.query(
      "SELECT * FROM NguoiDung WHERE tai_khoan = $1",
      [account]
    );

    if (userRes.rows.length > 0) {
      userRow = userRes.rows[0];
    } else {
      // Nếu không có user:
      // - Nếu có sdt => tạo user mới (khách vãng lai)
      // - Nếu chỉ có tai_khoan mà không có sdt => báo lỗi vì vi phạm FK
      if (!phone) {
        await client.query("ROLLBACK");
        return res.status(400).json({
          message: "tai_khoan không tồn tại, và không có sdt để tạo khách mới",
        });
      }

      const fallbackName =
        ten && ten.trim()
          ? ten.trim()
          : `Khách ${phone.slice(-4)}`;
      const emailFake = `${phone}@guest.local`;
      const matKhauFake = phone;

      const insertUser = await client.query(
        `
        INSERT INTO NguoiDung (tai_khoan, ten, mat_khau, email, cccd, sdt, vai_tro)
        VALUES ($1, $2, $3, $4, NULL, $5, 'khach')
        RETURNING *;
        `,
        [account, fallbackName, matKhauFake, emailFake, phone]
      );
      userRow = insertUser.rows[0];
    }

    // 2) Chuẩn bị ghi chú full (thêm số khách nếu có)
    let ghiChuFull = ghi_chu || null;
    if (so_khach) {
      const info = `Số khách: ${so_khach}`;
      if (ghiChuFull) {
        ghiChuFull = `${info} - ${ghiChuFull}`;
      } else {
        ghiChuFull = info;
      }
    }

    // 3) Tạo bản ghi BanDat (CHỈ BanDat, KHÔNG DonMon)
    const insertBanDat = await client.query(
      `
      INSERT INTO BanDat (tai_khoan, ten, thoi_gian, ghi_chu, so_ban)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *;
      `,
      [
        userRow.tai_khoan,
        ten || userRow.ten || "Khách lẻ",
        thoi_gian,
        ghiChuFull,
        so_ban,
      ]
    );

    const banDat = insertBanDat.rows[0];

    await client.query("COMMIT");

    // 🔁 FE chỉ cần ma_dat để sau đó UPDATE đơn tạm (DonMon) đang có
    res.status(201).json(banDat);
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Lỗi createBanDat:", err);
    res.status(500).json({
      message: "Không thể tạo bàn đặt",
      detail: err.message,
    });
  } finally {
    client.release();
  }
};

// =============== CẬP NHẬT BÀN ĐẶT ===============
export const updateBanDat = async (req, res) => {
  try {
    const { ma_dat } = req.params;
    const { thoi_gian, ghi_chu, so_ban, ten } = req.body;

    const result = await pool.query(
      `
      UPDATE BanDat
      SET
        thoi_gian = COALESCE($1, thoi_gian),
        ghi_chu   = COALESCE($2, ghi_chu),
        so_ban    = COALESCE($3, so_ban),
        ten       = COALESCE($4, ten)
      WHERE ma_dat = $5
      RETURNING *;
      `,
      [thoi_gian, ghi_chu, so_ban, ten, ma_dat]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Không tìm thấy bàn đặt" });
    }

    res.status(200).json(result.rows[0]);
  } catch (err) {
    console.error("Lỗi updateBanDat:", err);
    res.status(500).json({ message: "Lỗi cập nhật bàn đặt" });
  }
};

// =============== XOÁ BÀN ĐẶT ===============
export const deleteBanDat = async (req, res) => {
  const { ma_dat } = req.params;
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Xoá chi tiết đơn thuộc các DonMon gắn với ma_dat này
    await client.query(
      `
      DELETE FROM ChiTietDon
      WHERE ma_don IN (
        SELECT ma_don FROM DonMon WHERE ma_dat = $1
      );
      `,
      [ma_dat]
    );

    // Xoá DonMon gắn với ma_dat
    await client.query(
      `DELETE FROM DonMon WHERE ma_dat = $1;`,
      [ma_dat]
    );

    // Xoá BanDat
    const result = await client.query(
      `DELETE FROM BanDat WHERE ma_dat = $1 RETURNING *;`,
      [ma_dat]
    );

    if (result.rows.length === 0) {
      await client.query("ROLLBACK");
      return res
        .status(404)
        .json({ message: "Không tìm thấy bàn đặt để xoá" });
    }

    await client.query("COMMIT");

    res.status(200).json({
      message: "Đã xoá bàn đặt",
      data: result.rows[0],
    });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Lỗi deleteBanDat:", err);
    res.status(500).json({
      message: "Lỗi xoá bàn đặt",
      detail: err.message,
    });
  } finally {
    client.release();
  }
};

// backend/middleware/authMiddleware.js
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-very-long";

/**
 * Xác thực người dùng từ JWT
 */
export const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization; // "Bearer token"

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Chưa đăng nhập" });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded; // { tai_khoan, vai_tro }
    next();
  } catch (err) {
    return res.status(401).json({ message: "Token không hợp lệ" });
  }
};

/**
 * Chỉ cho ADMIN (vai_tro = 'quanly') truy cập
 */
export const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.vai_tro !== "quanly") {
    return res.status(403).json({ message: "Không có quyền admin" });
  }
  next();
};

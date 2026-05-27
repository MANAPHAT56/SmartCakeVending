const jwtConfig = {
  secret: process.env.JWT_SECRET,
  expiresIn: '15m', // ปรับจาก '24h' เป็น '15m' ให้ตรงกับระบบ Cookie ใหม่
  refreshSecret: process.env.JWT_REFRESH_SECRET, 
};

export default jwtConfig; // เปลี่ยนจาก module.exports เป็น export default
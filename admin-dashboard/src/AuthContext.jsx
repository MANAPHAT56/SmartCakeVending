// AuthContext.jsx
import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import videoTracker from "./components/VideoTracker";
import { triggerGlobalStopWatching } from "./NotifContext"; // Import มาใช้
const AuthContext = createContext();

// ── Global logout callback (ให้ apiClient เรียกได้) ──────
let _globalLogout = null;
export function registerLogoutCallback(fn) {
  _globalLogout = fn;
}
export function triggerGlobalLogout() {
  if (_globalLogout) _globalLogout();
}

export const AuthProvider = ({ children }) => {
  const [user, setUser]       = useState(undefined); // undefined = กำลังเช็ค, null = ไม่ได้ login
  const [loading, setLoading] = useState(true);
  const navigate              = useNavigate();

  const logout = useCallback(async () => {
    try {
      triggerGlobalStopWatching(); // เรียกฟังก์ชันหยุดการดูวิดีโอทั่วโลก
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });
    } catch (_) {
      // ถ้า request fail ก็ยังต้อง clear state ฝั่ง client
    }

    setUser(null);

    if (videoTracker?.updateUserId) {
      videoTracker.updateUserId(null);
    }

    navigate("/login", { replace: true });
  }, [navigate]);

  // ✅ เช็ค session จาก cookie — ไม่อ่าน localStorage เลย
  useEffect(() => {
    fetch("/api/auth/verify", { credentials: "include" })
      .then(res => {
        if (res.status === 401) throw new Error("NOT_LOGGED_IN");
        if (!res.ok)            throw new Error("VERIFY_FAILED");
        return res.json();
      })
      .then(data => {
        setUser(data.user);
        if (videoTracker?.updateUserId) {
          videoTracker.updateUserId(data.user?.id ?? data.user?.userId ?? null);
        }
      })
      .catch(() => {
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  // ✅ register ให้ apiClient เรียก logout ได้เมื่อเจอ 401
  useEffect(() => {
    registerLogoutCallback(logout);
  }, [logout]);

  // 🔴🔴 สิ่งที่เพิ่มเข้ามา: จัดการตอนกำลังโหลด & ส่งคืน Provider 🔴🔴
  
  // ระหว่างรอเช็ค API /verify ให้แสดงหน้าโหลดไปก่อน
  if (loading) {
    return (
      <div style={{ display: 'flex', height: '100vh', justifyContent: 'center', alignItems: 'center', backgroundColor: '#0a0a0f', color: 'white', fontFamily: 'sans-serif' }}>
        กำลังโหลดข้อมูล...
      </div>
    );
  }

  // โหลดเสร็จแล้ว คืนค่า Context ออกไปให้ลูกๆ (children) นำไปใช้
  return (
    <AuthContext.Provider value={{ user, setUser, loading, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
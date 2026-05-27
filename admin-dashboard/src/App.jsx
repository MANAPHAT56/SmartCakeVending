import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import AdminDashboard from './components/AdminDashboard';
import MachineDashboard from './components/MachineDashboard';
import { AuthProvider } from './AuthContext'; // ✅ เพิ่ม AuthProvider
import { ProtectedRoute } from './ProtectedRoute'; // ✅ เพิ่ม ProtectedRoute
import { NotifProvider } from './NotifContext';
import GlobalNotification from './components/GlobalNotification';
import {AuthSystem} from './components/Auth'; // ✅ เพิ่ม AuthSystem
export default function App() {
  return (
    <AuthProvider>
      <NotifProvider>
        <BrowserRouter>
          <Routes>
              <Route path="/login" element={<AuthSystem />} /> {/* เปลี่ยนจาก VideoAuthSystem เป็น AuthSystem */}
            <Route path="/" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />
            <Route path="/machines/:machineId" element={<ProtectedRoute><MachineDashboard /></ProtectedRoute>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <GlobalNotification />
        </BrowserRouter>
      </NotifProvider>
    </AuthProvider>
  );
}
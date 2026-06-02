import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import AdminDashboard from './components/AdminDashboard';
import MachineDashboard from './components/MachineDashboard';
import TransactionsPage from './components/TransactionsPage';
import NotificationsPage from './components/NotificationsPage';
import { AuthProvider } from './AuthContext';
import { ProtectedRoute } from './ProtectedRoute';
import { NotifProvider } from './NotifContext';
import GlobalNotification from './components/GlobalNotification';
import AuthSystem from './components/Auth';
import AdminLogs from './components/AdminLogs'; // +1
import ProductDashboard from './components/productDashboard'; // +2
export default function App() {
  return (
    <NotifProvider>
      <BrowserRouter>
        <AuthProvider>
          <Routes>
             <Route path="/products" element={<ProtectedRoute><ProductDashboard /></ProtectedRoute>} /> {/* +2 */}
            <Route path="/login" element={<AuthSystem />} />
            <Route path="/" element={<Navigate to="/machines" replace />} />
            <Route path="/machines" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />
            <Route path="/machines/:machineUuid" element={<ProtectedRoute><MachineDashboard /></ProtectedRoute>} />
            <Route path="/transactions" element={<ProtectedRoute><TransactionsPage /></ProtectedRoute>} />
            <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />

            <Route path="/logs" element={<ProtectedRoute><AdminLogs /></ProtectedRoute>} /> {/* +1 */}

            <Route path="*" element={<Navigate to="/machines" replace />} />
          </Routes>
          <GlobalNotification />
        </AuthProvider>
      </BrowserRouter>
    </NotifProvider>
  );
}
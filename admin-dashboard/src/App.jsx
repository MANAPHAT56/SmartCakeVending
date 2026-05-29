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

export default function App() {
  return (
    <NotifProvider>
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<AuthSystem />} />

            <Route path="/" element={<Navigate to="/machines" replace />} />

            <Route
              path="/machines"
              element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>}
            />
            <Route
              path="/machines/:machineId"
              element={<ProtectedRoute><MachineDashboard /></ProtectedRoute>}
            />
            <Route
              path="/transactions"
              element={<ProtectedRoute><TransactionsPage /></ProtectedRoute>}
            />
            <Route
              path="/notifications"
              element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>}
            />

            <Route path="*" element={<Navigate to="/machines" replace />} />
          </Routes>
          <GlobalNotification />
        </AuthProvider>
      </BrowserRouter>
    </NotifProvider>
  );
}
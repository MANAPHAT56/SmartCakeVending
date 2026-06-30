import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import MachineListPage from './pages/MachineListPage';
import MachineDetailPage from './pages/MachineDetailPage';
import MachineCreatePage from './pages/MachineCreatePage';
import MachineEditPage from './pages/MachineEditPage';
import TransactionsPage from './components/TransactionsPage';
import NotificationsPage from './components/NotificationsPage';
import { AuthProvider } from './AuthContext';
import { ProtectedRoute } from './ProtectedRoute';
import { NotifProvider } from './NotifContext';
import GlobalNotification from './components/GlobalNotification';
import AuthSystem from './components/Auth';
import AdminLogs from './components/AdminLogs';
import ProductDashboard from './components/productDashboard';
import RegistrationRequestsPage from './pages/RegistrationRequestsPage';
import RegistrationCodesPage from './pages/RegistrationCodesPage';
import InstallPWA from './components/InstallPWA';

function PageTransition({ children }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/products" element={<ProtectedRoute><PageTransition><ProductDashboard /></PageTransition></ProtectedRoute>} />
        <Route path="/login" element={<PageTransition><AuthSystem /></PageTransition>} />
        <Route path="/" element={<Navigate to="/machines" replace />} />
        <Route path="/machines" element={<ProtectedRoute><PageTransition><MachineListPage /></PageTransition></ProtectedRoute>} />
        <Route path="/machines/new" element={<ProtectedRoute><PageTransition><MachineCreatePage /></PageTransition></ProtectedRoute>} />
        <Route path="/machines/:machineUuid" element={<ProtectedRoute><PageTransition><MachineDetailPage /></PageTransition></ProtectedRoute>} />
        <Route path="/machines/:machineUuid/edit" element={<ProtectedRoute><PageTransition><MachineEditPage /></PageTransition></ProtectedRoute>} />
        <Route path="/transactions" element={<ProtectedRoute><PageTransition><TransactionsPage /></PageTransition></ProtectedRoute>} />
        <Route path="/notifications" element={<ProtectedRoute><PageTransition><NotificationsPage /></PageTransition></ProtectedRoute>} />
        <Route path="/logs" element={<ProtectedRoute><PageTransition><AdminLogs /></PageTransition></ProtectedRoute>} />
        <Route path="/registration-requests" element={<ProtectedRoute><PageTransition><RegistrationRequestsPage /></PageTransition></ProtectedRoute>} />
        <Route path="/registration-codes" element={<ProtectedRoute><PageTransition><RegistrationCodesPage /></PageTransition></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/machines" replace />} />
      </Routes>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <NotifProvider>
      <BrowserRouter>
        <AuthProvider>
          <AnimatedRoutes />
          <GlobalNotification />
          <InstallPWA />
        </AuthProvider>
      </BrowserRouter>
    </NotifProvider>
  );
}

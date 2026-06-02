import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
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
import Navbar from './components/Navbar';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60,
      retry: 1,
      refetchOnWindowFocus: false,
      keepPreviousData: true,
    },
  },
});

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

function ProtectedLayout() {
  const location = useLocation();

  return (
    <>
      <Navbar />
      <div className="mx-auto max-w-7xl p-6 pb-24">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </div>
    </>
  );
}

function AnimatedRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<PageTransition><AuthSystem /></PageTransition>} />
      <Route element={<ProtectedRoute><ProtectedLayout /></ProtectedRoute>}>
        <Route path="/" element={<Navigate to="/machines" replace />} />
        <Route path="/machines" element={<MachineListPage />} />
        <Route path="/machines/new" element={<MachineCreatePage />} />
        <Route path="/machines/:machineUuid" element={<MachineDetailPage />} />
        <Route path="/machines/:machineUuid/edit" element={<MachineEditPage />} />
        <Route path="/products" element={<ProductDashboard />} />
        <Route path="/transactions" element={<TransactionsPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/logs" element={<AdminLogs />} />
      </Route>
      <Route path="*" element={<Navigate to="/machines" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <NotifProvider>
      <BrowserRouter>
        <AuthProvider>
          <QueryClientProvider client={queryClient}>
            <AnimatedRoutes />
            <GlobalNotification />
          </QueryClientProvider>
        </AuthProvider>
      </BrowserRouter>
    </NotifProvider>
  );
}

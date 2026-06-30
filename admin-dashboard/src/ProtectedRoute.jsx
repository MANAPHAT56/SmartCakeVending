import { Navigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { motion } from 'framer-motion';
import { Cake, Lock, LogOut } from 'lucide-react';

function KawaiiLoader({ label = 'กำลังโหลด...' }) {
  return (
    <div className="cb-page-bg flex flex-col items-center justify-center gap-4">
      <motion.div
        animate={{ rotate: [0, -10, 10, -10, 0], y: [0, -6, 0] }}
        transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
        className="grid h-20 w-20 place-items-center rounded-full bg-white shadow-[var(--shadow-cb)]"
      >
        <Cake className="h-9 w-9 text-cb-primary-deep" />
      </motion.div>
      <p className="font-display text-cb-ink-soft">{label}</p>
    </div>
  );
}

function AccessDenied({ onLogout }) {
  return (
    <div className="cb-page-bg flex flex-col items-center justify-center p-6 text-center">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', bounce: 0.5, duration: 0.6 }}
        className="mb-6 grid h-24 w-24 place-items-center rounded-full bg-white shadow-[var(--shadow-cb)]"
      >
        <Lock className="h-11 w-11 text-cb-primary-deep" />
      </motion.div>
      
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.1, duration: 0.5 }}
      >
        <h1 className="font-display text-2xl md:text-3xl font-bold text-cb-ink mb-3">
          เข้าถึงไม่ได้
        </h1>
        <p className="text-cb-ink-soft mb-8 max-w-sm mx-auto leading-relaxed">
          ขออภัย ต้องใช้สิทธิ์แอดมินในการเข้าถึงระบบ
        </p>
        
        <button 
          onClick={onLogout}
          className="cb-btn cb-btn-primary"
        >
          <LogOut size={18} />
          <span>ออกจากระบบ</span>
        </button>
      </motion.div>
    </div>
  );
}

export const ProtectedRoute = ({ children }) => {
  const { user, loading, logout } = useAuth();

  if (loading) return <KawaiiLoader />;
  if (!user)   return <Navigate to="/login" replace />;
  if (user.role?.toLowerCase() !== 'admin') return <AccessDenied onLogout={logout} />;

  return children;
};

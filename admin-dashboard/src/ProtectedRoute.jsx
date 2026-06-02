import { Navigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { motion } from 'framer-motion';
import { Cake } from 'lucide-react';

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

export const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) return <KawaiiLoader />;
  if (!user)   return <Navigate to="/login" replace />;

  return children;
};

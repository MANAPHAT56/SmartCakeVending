import AdminDashboard from './components/AdminDashboard';

const MACHINE_ID = Number.parseInt(import.meta.env.VITE_MACHINE_ID ?? '1', 10);

export default function App() {
  return <AdminDashboard machineId={MACHINE_ID} />;
}

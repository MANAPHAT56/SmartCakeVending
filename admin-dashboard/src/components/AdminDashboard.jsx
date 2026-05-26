import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchMachines } from '../api/adminApi'; // ต้องเพิ่ม function นี้

export default function AdminDashboard() {
  const [machines, setMachines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchMachines()
      .then(setMachines)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="border-b border-slate-200 bg-white px-6 py-5">
        <h1 className="text-2xl font-bold text-slate-900">Vending Admin CMS</h1>
        <p className="text-slate-600">ตู้ทั้งหมดในระบบ</p>
      </header>

      <main className="mx-auto max-w-4xl p-6">
        {loading && <p className="text-slate-600">กำลังโหลด...</p>}
        {error && <div className="rounded-lg bg-red-50 p-4 text-red-700">{error}</div>}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {machines.map((machine) => (
           <button
  key={machine.id}
  type="button"
  onClick={() => navigate(`/machines/${machine.id}`)}
  className="rounded-xl border border-slate-200 bg-white p-5 text-left shadow-sm hover:border-indigo-400 hover:shadow-md transition"
>
  <div className="flex items-start justify-between">
    <p className="text-lg font-semibold text-slate-900">{machine.name}</p>
    {/* badge online/offline */}
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
      machine.is_online
        ? 'bg-green-100 text-green-700'
        : 'bg-red-100 text-red-600'
    }`}>
      {machine.is_online ? '● Online' : '● Offline'}
    </span>
  </div>
  <p className="text-sm text-slate-500">{machine.location}</p>
  {/* badge active/inactive */}
  <div className="mt-3 flex items-center gap-2">
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
      machine.status === 'ACTIVE'
        ? 'bg-indigo-50 text-indigo-700'
        : 'bg-slate-100 text-slate-500'
    }`}>
      {machine.status === 'ACTIVE' ? 'Active' : 'Inactive'}
    </span>
    <span className="text-xs text-indigo-600">ดูรายละเอียด →</span>
  </div>
</button>
          ))}
        </div>
      </main>
    </div>
  );
}
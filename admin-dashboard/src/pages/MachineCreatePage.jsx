import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createMachine } from '../api/adminApi';
import Navbar from '../components/Navbar';
import MachineForm from '../components/machines/MachineForm';

export default function MachineCreatePage() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(payload) {
    try {
      setSubmitting(true);
      setError(null);
      const machine = await createMachine(payload);
      navigate(`/machines/${machine.machineUuid ?? machine.machine_uuid}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen cb-page-bg">
      <Navbar />
      <main className="mx-auto max-w-3xl p-4 pb-24 sm:p-6 sm:pb-24">
        <button type="button" onClick={() => navigate('/machines')} className="mb-4 text-sm font-medium text-cb-primary-deep hover:underline">Back to machines</button>
        <h1 className="mb-4 text-2xl font-bold text-cb-ink">Create Machine</h1>
        {error && <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 ring-1 ring-red-200">{error}</div>}
        <MachineForm submitting={submitting} submitLabel="Create machine" onSubmit={handleSubmit} />
      </main>
    </div>
  );
}

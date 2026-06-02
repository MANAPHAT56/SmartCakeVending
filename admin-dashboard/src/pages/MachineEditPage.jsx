import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { fetchMachine, updateMachine } from '../api/adminApi';
import MachineForm from '../components/machines/MachineForm';

export default function MachineEditPage() {
  const { machineUuid } = useParams();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const {
    data: machine,
    isLoading,
    error: fetchError,
  } = useQuery(
    ['machine', machineUuid],
    () => fetchMachine(machineUuid, { includeDeleted: true }),
    {
      keepPreviousData: true,
      staleTime: 1000 * 60,
      retry: 1,
    },
  );

  async function handleSubmit(payload) {
    try {
      setSubmitting(true);
      setError(null);
      const updated = await updateMachine(machineUuid, payload);
      navigate(`/machines/${updated.machineUuid ?? updated.machine_uuid}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen cb-page-bg">
      <main className="mx-auto max-w-3xl p-4 pb-24 sm:p-6 sm:pb-24">
        <button type="button" onClick={() => navigate(`/machines/${machineUuid}`)} className="mb-4 text-sm font-medium text-cb-primary-deep hover:underline">Back to detail</button>
        <h1 className="mb-4 text-2xl font-bold text-cb-ink">Edit Machine</h1>
        {isLoading && <div className="h-72 animate-pulse rounded-lg bg-cb-secondary" />}
        {(fetchError || error) && <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 ring-1 ring-red-200">{fetchError?.message ?? error}</div>}
        {!isLoading && machine && <MachineForm initialMachine={machine} submitting={submitting} submitLabel="Save changes" onSubmit={handleSubmit} />}
      </main>
    </div>
  );
}

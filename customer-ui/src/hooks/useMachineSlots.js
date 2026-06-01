import { useCallback, useEffect, useState } from 'react';
import { fetchMachineSlots } from '../api/client';

const REFRESH_MS = Number.parseInt(import.meta.env.VITE_REFRESH_MS ?? '30000', 10);

export function useMachineSlots(machineId) {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const result = await fetchMachineSlots(machineId);
      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [machineId]);

  useEffect(() => {
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => clearInterval(timer);
  }, [load]);

  return { data, loading, error, reload: load };
}
import { useCallback, useEffect, useState } from 'react';
import { fetchMachines } from '../api/client';

export function useMachines() {
  const [machines, setMachines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const reload = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await fetchMachines();
      setMachines(result.machines ?? []);
    } catch (err) {
      setError(err.message ?? 'Failed to load machines');
      setMachines([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return { machines, loading, error, reload };
}

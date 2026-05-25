import { useCallback, useEffect, useState } from 'react';
import { fetchMachineSlots } from '../api/client';

export function useMachineSlots(machineId) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const reload = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await fetchMachineSlots(machineId);
      setData(result);
    } catch (err) {
      setError(err.message ?? 'Failed to load slots');
    } finally {
      setLoading(false);
    }
  }, [machineId]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, loading, error, reload };
}

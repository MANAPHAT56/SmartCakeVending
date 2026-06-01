import { useCallback, useEffect, useState } from "react";
import { fetchMachines } from "@/lib/api/client";
import type { Machine } from "@/types/api";

export function useMachines() {
  const [machines, setMachines] = useState<Machine[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const result = await fetchMachines();
      setMachines(result.machines);
    } catch (err) {
      setError(err instanceof Error ? err.message : "โหลดข้อมูลตู้ไม่สำเร็จ");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { machines, loading, error, reload: load };
}

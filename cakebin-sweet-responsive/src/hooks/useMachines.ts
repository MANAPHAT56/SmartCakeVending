import { useCallback, useEffect, useState } from "react";
import { fetchMachines } from "@/lib/api/client";
import type { Machine } from "@/types/api";

export type MachineFilters = {
  search?: string;
  province?: string;
  status?: string;
  connectionStatus?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
};

export function useMachines(filters: MachineFilters = {}) {
  const [machines, setMachines] = useState<Machine[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await fetchMachines(filters);
      setMachines(result.machines ?? result.data ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "โหลดข้อมูลตู้ไม่สำเร็จ");
    } finally {
      setLoading(false);
    }
  }, [
    filters.search,
    filters.province,
    filters.status,
    filters.connectionStatus,
    filters.sortBy,
    filters.sortOrder,
  ]);

  useEffect(() => {
    load();
  }, [load]);

  return { machines, loading, error, reload: load };
}

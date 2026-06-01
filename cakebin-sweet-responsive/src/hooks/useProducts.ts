import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchProducts } from "@/lib/api/client";
import { productsToCakes } from "@/lib/products";

const REFRESH_MS = Number.parseInt(import.meta.env.VITE_REFRESH_MS ?? "30000", 10);
const PAGE_LIMIT = 100;

export function useProducts(search = "") {
  const [list, setList] = useState<Awaited<ReturnType<typeof fetchProducts>> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const result = await fetchProducts({ page: 1, limit: PAGE_LIMIT, search: search || undefined });
      setList(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "โหลดสินค้าไม่สำเร็จ");
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    setLoading(true);
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => clearInterval(timer);
  }, [load]);

  const cakes = useMemo(() => (list ? productsToCakes(list.data) : []), [list]);

  return { cakes, meta: list?.meta ?? null, loading, error, reload: load };
}

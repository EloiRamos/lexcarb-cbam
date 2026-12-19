import { useState, useCallback } from "react";

export function useStore<T>(store: { getAll: () => readonly T[] }) {
  const [records, setRecords] = useState<readonly T[]>(() => store.getAll());

  const refresh = useCallback(() => {
    setRecords(store.getAll());
  }, [store]);

  return { records, refresh };
}

import { useCallback, useEffect, useState } from "react";
type ColumnMapping = Readonly<Record<number, string | null>>;

const STORAGE_PREFIX = "lexcarb_mapping_profile_";

interface MappingProfile {
  readonly headers: string[];
  readonly mapping: ColumnMapping;
}

function headerHash(headers: readonly string[]): string {
  return headers.map(h => h.toLowerCase().trim()).sort().join("|");
}

function storageKey(headers: readonly string[]): string {
  return STORAGE_PREFIX + headerHash(headers);
}

export function useMappingProfile(headers: readonly string[]) {
  const [profile, setProfile] = useState<MappingProfile | null>(null);

  useEffect(() => {
    if (headers.length === 0) {
      setProfile(null);
      return;
    }
    try {
      const raw = localStorage.getItem(storageKey(headers));
      if (raw) {
        const parsed = JSON.parse(raw) as MappingProfile;
        setProfile(parsed);
      } else {
        setProfile(null);
      }
    } catch {
      setProfile(null);
    }
  }, [headers]);

  const loadMapping = useCallback((): ColumnMapping | null => {
    if (!profile) return null;
    return profile.mapping;
  }, [profile]);

  const saveMapping = useCallback((mapping: ColumnMapping) => {
    if (headers.length === 0) return;
    try {
      const data: MappingProfile = {
        headers: [...headers],
        mapping,
      };
      localStorage.setItem(storageKey(headers), JSON.stringify(data));
      setProfile(data);
    } catch {
      // localStorage unavailable — no-op
    }
  }, [headers]);

  const clearMapping = useCallback(() => {
    if (headers.length === 0) return;
    try {
      localStorage.removeItem(storageKey(headers));
      setProfile(null);
    } catch {
      // localStorage unavailable — no-op
    }
  }, [headers]);

  return { loadMapping, saveMapping, clearMapping, hasProfile: profile !== null };
}

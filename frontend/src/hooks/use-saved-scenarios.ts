'use client';

import { useCallback, useEffect, useState } from 'react';
import type { SavedScenario } from '../types/borrowing';
import { api } from '../services/api';

export function useSavedScenarios() {
  const [saved, setSaved] = useState<SavedScenario[]>([]);
  const [loadError, setLoadError] = useState('');

  const refresh = useCallback(async () => {
    const scenarios = await api<SavedScenario[]>('/scenarios');
    setSaved(scenarios);
    setLoadError('');
  }, []);

  useEffect(() => {
    void refresh().catch(() => setLoadError('Saved scenarios are unavailable until the API is running. You can still enter client details.'));
  }, [refresh]);

  return { saved, loadError, refresh };
}

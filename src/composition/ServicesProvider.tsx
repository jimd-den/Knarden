import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { View } from 'react-native';

import type { AiPorts } from '../application/ports/ai';
import { createDb } from '../infrastructure/db/client';
import migrations from '../infrastructure/db/migrations/migrations';
import { secureSettings } from '../infrastructure/system/secure-settings';
import { buildContainer, mockAiPorts, resolveAiPorts, type Services } from './container';

interface ServicesContextValue {
  services: Services;
  /** Swap the four AI ports (mock ⇄ openrouter) without touching repos. */
  setAiPorts: (ai: AiPorts) => void;
}

const ServicesContext = createContext<ServicesContextValue | null>(null);

export function ServicesProvider({ children }: { children: ReactNode }) {
  const [db] = useState(createDb);
  const { success, error } = useMigrations(db, migrations);
  const [ai, setAiPorts] = useState<AiPorts>(mockAiPorts);

  // Restore the user's adapter choice (mock ⇄ openrouter) on launch.
  useEffect(() => {
    let active = true;
    resolveAiPorts(secureSettings).then((ports) => {
      if (active) setAiPorts(ports);
    });
    return () => {
      active = false;
    };
  }, []);

  const value = useMemo<ServicesContextValue>(
    () => ({ services: buildContainer(db, ai), setAiPorts }),
    [db, ai],
  );

  if (error) throw error;
  if (!success) return <View />;

  return <ServicesContext.Provider value={value}>{children}</ServicesContext.Provider>;
}

export function useServices(): Services {
  const ctx = useContext(ServicesContext);
  if (!ctx) throw new Error('useServices must be used inside ServicesProvider');
  return ctx.services;
}

export function useSetAiPorts(): (ai: AiPorts) => void {
  const ctx = useContext(ServicesContext);
  if (!ctx) throw new Error('useSetAiPorts must be used inside ServicesProvider');
  return ctx.setAiPorts;
}

import { migrate } from 'drizzle-orm/expo-sqlite/migrator';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { View } from 'react-native';

import type { AiPorts } from '../application/ports/ai';
import { createDb, type Db } from '../infrastructure/db/client';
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
  const [db, setDb] = useState<Db | null>(null);
  const [migrationsReady, setMigrationsReady] = useState(false);
  const [migrationError, setMigrationError] = useState<unknown>(null);
  const [ai, setAiPorts] = useState<AiPorts>(mockAiPorts);

  useEffect(() => {
    let active = true;

    createDb()
      .then((nextDb) => {
        if (!active) return;
        setDb(nextDb);
      })
      .catch((error) => {
        if (active) setMigrationError(error);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!db) return;

    let active = true;

    migrate(db, migrations)
      .then(() => {
        if (active) setMigrationsReady(true);
      })
      .catch((error) => {
        if (active) setMigrationError(error);
      });

    return () => {
      active = false;
    };
  }, [db]);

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
    () => ({ services: buildContainer(db!, ai), setAiPorts }),
    [db, ai],
  );

  if (migrationError) throw migrationError;
  if (!migrationsReady || !db) return <View />;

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

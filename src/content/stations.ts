import type { ActivityDef, ModuleDef, StationDef } from '../core/types';
import { ST1 } from './st1';
import { ST2 } from './st2';
import { ST3 } from './st3';
import { ST4 } from './st4';
import { ST5 } from './st5';
import { ST6 } from './st6';

export const STATIONS: StationDef[] = [ST1, ST2, ST3, ST4, ST5, ST6];

export interface ActivityRef {
  act: ActivityDef;
  mode: ModuleDef['mode'];
  station: number;
  moduleId: string;
}

export function allActivities(): ActivityRef[] {
  const out: ActivityRef[] = [];
  for (const s of STATIONS) {
    for (const m of s.modules) {
      for (const a of m.activities) out.push({ act: a, mode: a.mode ?? m.mode, station: s.id, moduleId: m.id });
    }
  }
  return out;
}

export const stationActivityCount = (i: number) =>
  STATIONS[i].modules.reduce((n, m) => n + m.activities.length, 0);

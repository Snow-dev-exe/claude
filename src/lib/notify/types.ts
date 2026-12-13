import type { PlanItem } from '../planner';
import type { PlatformKind } from '../platform';

export type Permission = 'granted' | 'denied' | 'prompt' | 'unsupported';

export interface ApplyResult {
  scheduled: number;
  pending: number;
  warning?: string;
}

export interface NotifyDriver {
  kind: PlatformKind;
  /** Les notifications arrivent-elles quand l'application est fermée ? */
  background: boolean;
  init(onOpen: (route: string) => void): Promise<void>;
  permission(): Promise<Permission>;
  requestPermission(): Promise<Permission>;
  apply(items: PlanItem[]): Promise<ApplyResult>;
  pending(): Promise<number>;
  test(item: Pick<PlanItem, 'title' | 'body' | 'route'>, delayMs: number): Promise<void>;
  /** Android : autorisation « Alarmes et rappels » (précision à la minute). */
  exactAlarms?(): Promise<'granted' | 'denied'>;
  openExactAlarmSettings?(): Promise<void>;
}

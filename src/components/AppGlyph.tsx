import type { CSSProperties } from 'react';
import {
  Activity,
  BarChart3,
  BellRing,
  FlaskConical,
  GitCompareArrows,
  PackageOpen,
  ScanSearch,
  FileBarChart2,
  ShieldCheck,
} from 'lucide-react';
import type { AppRecord } from '../types';

const ICONS = {
  pulse: Activity,
  report: FileBarChart2,
  chart: BarChart3,
  bell: BellRing,
  box: PackageOpen,
  search: ScanSearch,
  flask: FlaskConical,
  compare: GitCompareArrows,
  shield: ShieldCheck,
} as const;

export function AppGlyph({
  app,
  size = 44,
  muted = false,
}: {
  app: Pick<AppRecord, 'icon' | 'color'>;
  size?: number;
  muted?: boolean;
}) {
  const Icon = ICONS[app.icon as keyof typeof ICONS] ?? Activity;
  return (
    <span
      className="app-glyph"
      style={{
        '--glyph-color': muted ? '#8a96a0' : app.color,
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.28),
      } as CSSProperties}
      aria-hidden="true"
    >
      <Icon size={Math.round(size * 0.48)} strokeWidth={2} />
    </span>
  );
}

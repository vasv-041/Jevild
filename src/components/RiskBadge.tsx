import { AlertTriangle, CheckCircle2, HelpCircle, ShieldAlert } from 'lucide-react';
import type { RiskLevel } from '../types/jevild';

const RISK_META: Record<
  RiskLevel,
  {
    label: string;
    classes: string;
    Icon: typeof CheckCircle2;
  }
> = {
  low: {
    label: 'Low Risk',
    classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    Icon: CheckCircle2,
  },
  medium: {
    label: 'Medium Risk',
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
    Icon: AlertTriangle,
  },
  high: {
    label: 'High Risk',
    classes: 'bg-red-50 text-red-800 border-red-200',
    Icon: ShieldAlert,
  },
  unverified: {
    label: 'Unverified / Insufficient Evidence',
    classes: 'bg-blue-50 text-blue-800 border-blue-200',
    Icon: HelpCircle,
  },
};

export function RiskIndicator({
  riskLevel,
  compact = false,
}: {
  riskLevel: RiskLevel;
  compact?: boolean;
}) {
  const meta = RISK_META[riskLevel] || RISK_META.unverified;
  const Icon = meta.Icon;
  const displayLabel =
    compact && riskLevel === 'unverified' ? 'Unverified' : meta.label;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 ${meta.classes}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{displayLabel}</span>
    </span>
  );
}

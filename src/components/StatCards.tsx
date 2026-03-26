import { Users, AlertTriangle, TrendingDown, Briefcase, Activity } from 'lucide-react';

interface Summary {
  totalEmployed: number;
  avgRiskScore: number;
  highRiskPct: number;
  alertCount: number;
  unemploymentRate: number;
}

function formatNum(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 1_000) return (n / 1_000).toFixed(0) + 'K';
  return n.toLocaleString();
}

function riskColor(score: number) {
  if (score >= 7) return { text: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/20', glow: 'risk-glow-red' };
  if (score >= 5) return { text: 'text-orange-400', bg: 'bg-orange-500/10', border: 'border-orange-500/20', glow: 'risk-glow-orange' };
  if (score >= 3) return { text: 'text-yellow-400', bg: 'bg-yellow-500/10', border: 'border-yellow-500/20', glow: 'risk-glow-yellow' };
  return { text: 'text-green-400', bg: 'bg-green-500/10', border: 'border-green-500/20', glow: 'risk-glow-green' };
}

export function StatCards({ summary, labourForce }: { summary: Summary; labourForce: any }) {
  const rc = riskColor(summary.avgRiskScore);

  const cards = [
    {
      label: 'Total Employed',
      value: formatNum(summary.totalEmployed),
      sub: `Vancouver CMA — ${labourForce?.period || 'Latest'}`,
      icon: Users,
      iconBg: 'bg-blue-500/10',
      iconColor: 'text-blue-400',
    },
    {
      label: 'Avg. Displacement Risk',
      value: `${summary.avgRiskScore}/10`,
      sub: 'Weighted by employment',
      icon: Activity,
      iconBg: rc.bg,
      iconColor: rc.text,
      glow: rc.glow,
    },
    {
      label: 'High-Risk Workers',
      value: `${summary.highRiskPct}%`,
      sub: 'In industries scoring ≥ 7',
      icon: AlertTriangle,
      iconBg: 'bg-orange-500/10',
      iconColor: 'text-orange-400',
    },
    {
      label: 'Unemployment Rate',
      value: `${summary.unemploymentRate}%`,
      sub: 'Seasonally adjusted',
      icon: TrendingDown,
      iconBg: 'bg-purple-500/10',
      iconColor: 'text-purple-400',
    },
    {
      label: 'Industries on Alert',
      value: String(summary.alertCount),
      sub: 'Risk score ≥ 6.5',
      icon: Briefcase,
      iconBg: 'bg-red-500/10',
      iconColor: 'text-red-400',
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 pt-6 sm:grid-cols-3 lg:grid-cols-5">
      {cards.map((card) => (
        <div
          key={card.label}
          className={`rounded-xl border border-white/[0.06] bg-surface-1 p-4 transition hover:border-white/[0.1] ${card.glow || ''}`}
        >
          <div className="flex items-center gap-3">
            <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${card.iconBg}`}>
              <card.icon className={`h-5 w-5 ${card.iconColor}`} />
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-gray-500">{card.label}</p>
              <p className="text-2xl font-bold tracking-tight text-white">{card.value}</p>
            </div>
          </div>
          <p className="mt-2 text-[11px] text-gray-600">{card.sub}</p>
        </div>
      ))}
    </div>
  );
}

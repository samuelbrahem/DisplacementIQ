interface IndustryEmp {
  industryCode: string;
  industryName: string;
  employment: number;
}

interface IndustryRiskData {
  industryCode: string;
  avgRiskScore: number;
}

function riskBg(score: number) {
  if (score >= 7) return 'bg-red-500';
  if (score >= 5) return 'bg-orange-500';
  if (score >= 3) return 'bg-yellow-500';
  return 'bg-green-500';
}

export function IndustryBreakdown({ data, risks }: { data: IndustryEmp[]; risks: IndustryRiskData[] }) {
  if (!data?.length) return null;

  const maxEmp = Math.max(...data.map(d => d.employment));
  const riskMap = new Map(risks.map(r => [r.industryCode, r.avgRiskScore]));

  return (
    <div className="rounded-xl border border-white/[0.06] bg-surface-1 p-5">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-white">Employment by Industry</h3>
        <p className="text-xs text-gray-500">Vancouver CMA, latest month (thousands) — bars colored by displacement risk</p>
      </div>
      <div className="space-y-2">
        {data.map((ind) => {
          const risk = riskMap.get(ind.industryCode) || 0;
          const pct = (ind.employment / maxEmp) * 100;
          return (
            <div key={ind.industryCode} className="group">
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-300 group-hover:text-white transition">{ind.industryName}</span>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-gray-400">{ind.employment.toFixed(1)}K</span>
                  <span className={`flex h-5 w-10 items-center justify-center rounded text-[10px] font-bold ${
                    risk >= 7 ? 'bg-red-500/20 text-red-400' :
                    risk >= 5 ? 'bg-orange-500/20 text-orange-400' :
                    risk >= 3 ? 'bg-yellow-500/20 text-yellow-400' :
                    'bg-green-500/20 text-green-400'
                  }`}>
                    {risk.toFixed(1)}
                  </span>
                </div>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface-3">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${riskBg(risk)}`}
                  style={{ width: `${pct}%`, opacity: 0.7 }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

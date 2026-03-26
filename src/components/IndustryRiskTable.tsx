import { useState } from 'react';
import { ChevronDown, ChevronUp, AlertTriangle } from 'lucide-react';

interface Risk {
  industryCode: string;
  industryName: string;
  avgRiskScore: number;
  highRiskPct: number;
  topRiskOccupation: string;
  rationale: string;
}

function RiskBadge({ score }: { score: number }) {
  const cls =
    score >= 7 ? 'bg-red-500/15 text-red-400 border-red-500/25' :
    score >= 5 ? 'bg-orange-500/15 text-orange-400 border-orange-500/25' :
    score >= 3 ? 'bg-yellow-500/15 text-yellow-400 border-yellow-500/25' :
    'bg-green-500/15 text-green-400 border-green-500/25';

  return (
    <span className={`inline-flex items-center rounded-md border px-2.5 py-1 text-sm font-bold ${cls}`}>
      {score.toFixed(1)}
    </span>
  );
}

export function IndustryRiskTable({ risks, employment }: { risks: Risk[]; employment: any[] }) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const empMap = new Map(employment?.map((e: any) => [e.industryCode, e.employment]) || []);

  return (
    <div className="rounded-xl border border-white/[0.06] bg-surface-1 overflow-hidden">
      <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
        <div>
          <h3 className="text-sm font-semibold text-white">AI Displacement Risk by Industry</h3>
          <p className="text-xs text-gray-500">Risk scores based on task automation susceptibility analysis</p>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-gray-500">
          <AlertTriangle className="h-3.5 w-3.5 text-orange-400" />
          {risks.filter(r => r.avgRiskScore >= 6.5).length} industries on alert
        </div>
      </div>

      <div className="divide-y divide-white/[0.04]">
        {risks.map((risk) => {
          const emp = empMap.get(risk.industryCode);
          const isExpanded = expanded === risk.industryCode;

          return (
            <div key={risk.industryCode}>
              <button
                onClick={() => setExpanded(isExpanded ? null : risk.industryCode)}
                className="flex w-full items-center gap-4 px-5 py-3.5 text-left transition hover:bg-surface-2"
              >
                <RiskBadge score={risk.avgRiskScore} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-200">{risk.industryName}</p>
                  <p className="text-xs text-gray-500">
                    {emp ? `${(emp * 1000).toLocaleString()} workers` : ''} · {(risk.highRiskPct * 100).toFixed(0)}% high-risk · Top risk: {risk.topRiskOccupation}
                  </p>
                </div>
                {isExpanded ? <ChevronUp className="h-4 w-4 text-gray-500" /> : <ChevronDown className="h-4 w-4 text-gray-500" />}
              </button>
              {isExpanded && (
                <div className="border-t border-white/[0.04] bg-surface-0 px-5 py-4">
                  <p className="text-sm leading-relaxed text-gray-400">{risk.rationale}</p>
                  <div className="mt-3 flex gap-6 text-xs">
                    <div>
                      <span className="text-gray-600">Risk Score</span>
                      <p className="font-bold text-white">{risk.avgRiskScore}/10</p>
                    </div>
                    <div>
                      <span className="text-gray-600">High-Risk Workers</span>
                      <p className="font-bold text-white">{(risk.highRiskPct * 100).toFixed(1)}%</p>
                    </div>
                    <div>
                      <span className="text-gray-600">Most Vulnerable Role</span>
                      <p className="font-bold text-white">{risk.topRiskOccupation}</p>
                    </div>
                    {emp && (
                      <div>
                        <span className="text-gray-600">Total Employment</span>
                        <p className="font-bold text-white">{(emp * 1000).toLocaleString()}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

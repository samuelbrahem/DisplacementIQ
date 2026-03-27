import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchAlerts } from '../api';
import { AlertTriangle, AlertCircle, Info, Bell, ChevronDown, ChevronUp, ExternalLink, GraduationCap, FileText, Lightbulb, Zap, Database } from 'lucide-react';

const severityConfig = {
  critical: { icon: AlertTriangle, bg: 'bg-red-500/[0.06]', border: 'border-red-500/20', text: 'text-red-400', badge: 'bg-red-500/20 text-red-400', ring: 'ring-red-500/20' },
  warning: { icon: AlertCircle, bg: 'bg-orange-500/[0.06]', border: 'border-orange-500/20', text: 'text-orange-400', badge: 'bg-orange-500/20 text-orange-400', ring: 'ring-orange-500/20' },
  info: { icon: Info, bg: 'bg-blue-500/[0.06]', border: 'border-blue-500/20', text: 'text-blue-400', badge: 'bg-blue-500/20 text-blue-400', ring: 'ring-blue-500/20' },
};

const recIcons: Record<string, any> = {
  retraining: GraduationCap,
  funding: FileText,
  policy: Lightbulb,
  immediate: Zap,
  info: Info,
};

export function AlertsPanel({ citySlug }: { citySlug: string }) {
  const [expanded, setExpanded] = useState<number | null>(null);
  const { data: alertsList, isLoading } = useQuery({
    queryKey: ['alerts', citySlug],
    queryFn: () => fetchAlerts(citySlug),
  });

  if (isLoading) return <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-24 animate-pulse rounded-xl bg-surface-1" />)}</div>;

  const criticalCount = alertsList?.filter((a: any) => a.severity === 'critical').length || 0;
  const warningCount = alertsList?.filter((a: any) => a.severity === 'warning').length || 0;

  return (
    <div className="space-y-4">
      {/* Summary bar */}
      <div className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-surface-1 px-5 py-3">
        <Bell className="h-5 w-5 text-orange-400" />
        <h3 className="text-sm font-semibold text-white">Early Warning Alerts</h3>
        <div className="ml-auto flex gap-2">
          <span className="rounded-full bg-red-500/20 px-2.5 py-0.5 text-xs font-bold text-red-400">{criticalCount} critical</span>
          <span className="rounded-full bg-orange-500/20 px-2.5 py-0.5 text-xs font-bold text-orange-400">{warningCount} warning</span>
        </div>
      </div>

      {/* Alert cards */}
      <div className="space-y-3">
        {(alertsList || []).map((alert: any) => {
          const config = severityConfig[alert.severity as keyof typeof severityConfig] || severityConfig.info;
          const Icon = config.icon;
          const isOpen = expanded === alert.id;
          const evidence = alert.evidence as Array<{label: string; value: string; source?: string}> | null;
          const recommendations = alert.recommendations as Array<{type: string; title: string; provider?: string; duration?: string; cost?: string; rationale: string}> | null;

          return (
            <div key={alert.id} className={`rounded-xl border ${config.border} ${config.bg} overflow-hidden transition`}>
              {/* Header */}
              <button
                onClick={() => setExpanded(isOpen ? null : alert.id)}
                className="flex w-full items-start gap-3 px-5 py-4 text-left"
              >
                <Icon className={`mt-0.5 h-5 w-5 flex-shrink-0 ${config.text}`} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-sm font-semibold text-white">{alert.title}</h4>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${config.badge}`}>
                      {alert.severity}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-gray-400">{alert.message}</p>
                </div>
                {isOpen ? <ChevronUp className="h-4 w-4 text-gray-500 mt-1" /> : <ChevronDown className="h-4 w-4 text-gray-500 mt-1" />}
              </button>

              {/* Expanded: Evidence + Recommendations */}
              {isOpen && (
                <div className="border-t border-white/[0.06] px-5 py-4 space-y-5">
                  {/* Evidence */}
                  {evidence && evidence.length > 0 && (
                    <div>
                      <div className="flex items-center gap-2 mb-3">
                        <Database className="h-4 w-4 text-gray-500" />
                        <h5 className="text-xs font-semibold text-gray-300 uppercase tracking-wide">Evidence — Why This Alert Was Triggered</h5>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {evidence.map((e, i) => (
                          <div key={i} className="rounded-lg bg-surface-1 border border-white/[0.04] p-3">
                            <p className="text-[10px] font-medium text-gray-500 uppercase">{e.label}</p>
                            <p className="text-sm font-semibold text-white mt-0.5">{e.value}</p>
                            {e.source && <p className="text-[10px] text-gray-600 mt-1">{e.source}</p>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Recommendations */}
                  {recommendations && recommendations.length > 0 && (
                    <div>
                      <div className="flex items-center gap-2 mb-3">
                        <Lightbulb className="h-4 w-4 text-brand-400" />
                        <h5 className="text-xs font-semibold text-gray-300 uppercase tracking-wide">Recommended Actions</h5>
                      </div>
                      <div className="space-y-2">
                        {recommendations.map((rec, i) => {
                          const RecIcon = recIcons[rec.type] || Info;
                          return (
                            <div key={i} className="rounded-lg bg-surface-1 border border-white/[0.04] p-4">
                              <div className="flex items-start gap-3">
                                <div className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg ${
                                  rec.type === 'retraining' ? 'bg-blue-500/10' :
                                  rec.type === 'funding' ? 'bg-emerald-500/10' :
                                  rec.type === 'policy' ? 'bg-amber-500/10' :
                                  rec.type === 'immediate' ? 'bg-red-500/10' : 'bg-gray-500/10'
                                }`}>
                                  <RecIcon className={`h-4 w-4 ${
                                    rec.type === 'retraining' ? 'text-blue-400' :
                                    rec.type === 'funding' ? 'text-emerald-400' :
                                    rec.type === 'policy' ? 'text-amber-400' :
                                    rec.type === 'immediate' ? 'text-red-400' : 'text-gray-400'
                                  }`} />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <h6 className="text-sm font-medium text-white">{rec.title}</h6>
                                    <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase ${
                                      rec.type === 'retraining' ? 'bg-blue-500/15 text-blue-400' :
                                      rec.type === 'funding' ? 'bg-emerald-500/15 text-emerald-400' :
                                      rec.type === 'policy' ? 'bg-amber-500/15 text-amber-400' :
                                      rec.type === 'immediate' ? 'bg-red-500/15 text-red-400' :
                                      'bg-gray-500/15 text-gray-400'
                                    }`}>{rec.type}</span>
                                  </div>
                                  {(rec.provider || rec.duration || rec.cost) && (
                                    <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-gray-500">
                                      {rec.provider && <span>{rec.provider}</span>}
                                      {rec.duration && <span>· {rec.duration}</span>}
                                      {rec.cost && <span>· {rec.cost}</span>}
                                    </div>
                                  )}
                                  <p className="mt-1.5 text-xs leading-relaxed text-gray-400">{rec.rationale}</p>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

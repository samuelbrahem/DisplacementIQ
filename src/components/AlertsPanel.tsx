import { useQuery } from '@tanstack/react-query';
import { fetchAlerts } from '../api';
import { AlertTriangle, AlertCircle, Info, Bell } from 'lucide-react';

const severityConfig = {
  critical: { icon: AlertTriangle, bg: 'bg-red-500/8', border: 'border-red-500/20', text: 'text-red-400', badge: 'bg-red-500/20 text-red-400' },
  warning: { icon: AlertCircle, bg: 'bg-orange-500/8', border: 'border-orange-500/20', text: 'text-orange-400', badge: 'bg-orange-500/20 text-orange-400' },
  info: { icon: Info, bg: 'bg-blue-500/8', border: 'border-blue-500/20', text: 'text-blue-400', badge: 'bg-blue-500/20 text-blue-400' },
};

export function AlertsPanel({ citySlug }: { citySlug: string }) {
  const { data: alertsList, isLoading } = useQuery({
    queryKey: ['alerts', citySlug],
    queryFn: () => fetchAlerts(citySlug),
  });

  if (isLoading) return <div className="animate-pulse rounded-xl bg-surface-1 h-32" />;

  return (
    <div className="rounded-xl border border-white/[0.06] bg-surface-1 overflow-hidden">
      <div className="flex items-center gap-2 border-b border-white/[0.06] px-5 py-4">
        <Bell className="h-4 w-4 text-orange-400" />
        <h3 className="text-sm font-semibold text-white">Early Warning Alerts</h3>
        <span className="ml-auto rounded-full bg-red-500/20 px-2 py-0.5 text-xs font-medium text-red-400">
          {alertsList?.filter((a: any) => a.severity === 'critical').length || 0} critical
        </span>
      </div>

      <div className="divide-y divide-white/[0.04] max-h-[500px] overflow-y-auto">
        {(alertsList || []).map((alert: any) => {
          const config = severityConfig[alert.severity as keyof typeof severityConfig] || severityConfig.info;
          const Icon = config.icon;

          return (
            <div key={alert.id} className={`px-5 py-4 ${config.bg}`}>
              <div className="flex items-start gap-3">
                <Icon className={`mt-0.5 h-5 w-5 flex-shrink-0 ${config.text}`} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-medium text-white">{alert.title}</h4>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${config.badge}`}>
                      {alert.severity}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-gray-400">{alert.message}</p>
                  {alert.metricValue !== null && (
                    <div className="mt-2 flex gap-4 text-[11px]">
                      <span className="text-gray-500">
                        Current: <span className={`font-bold ${config.text}`}>{alert.metricValue}</span>
                      </span>
                      <span className="text-gray-500">
                        Threshold: <span className="font-medium text-gray-400">{alert.threshold}</span>
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        {(!alertsList || alertsList.length === 0) && (
          <div className="px-5 py-8 text-center text-sm text-gray-500">No active alerts.</div>
        )}
      </div>
    </div>
  );
}

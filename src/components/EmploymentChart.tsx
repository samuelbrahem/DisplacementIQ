import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

export function EmploymentChart({ trends }: { trends: any }) {
  if (!trends?.annual) return null;

  // Build total employment trend from annual data
  const totalData = trends.annual
    .filter((d: any) => d.industryCode === 'TOTAL')
    .map((d: any) => ({ year: d.period, employed: d.employment }));

  return (
    <div className="rounded-xl border border-white/[0.06] bg-surface-1 p-5">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-white">Total Employment Trend</h3>
        <p className="text-xs text-gray-500">Vancouver CMA, annual (thousands) — Source: StatCan 14-10-0468</p>
      </div>
      <ResponsiveContainer width="100%" height={240}>
        <AreaChart data={totalData}>
          <defs>
            <linearGradient id="empGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.3} />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e1e2a" />
          <XAxis dataKey="year" tick={{ fill: '#6b7280', fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fill: '#6b7280', fontSize: 11 }} axisLine={false} tickLine={false} domain={['dataMin - 50', 'dataMax + 50']} />
          <Tooltip
            contentStyle={{ background: '#1a1a24', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, color: '#e2e8f0', fontSize: 12 }}
            formatter={(v: number) => [`${v.toFixed(1)}K`, 'Employed']}
          />
          <Area type="monotone" dataKey="employed" stroke="#3b82f6" strokeWidth={2} fill="url(#empGrad)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

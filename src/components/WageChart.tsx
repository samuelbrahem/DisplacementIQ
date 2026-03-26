import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from 'recharts';

export function WageChart({ wages }: { wages: any[] | undefined }) {
  if (!wages?.length) return null;

  // Get latest year for each category
  const latest = new Map<string, number>();
  for (const w of wages) {
    const existing = latest.get(w.category);
    if (!existing || w.year > existing) latest.set(w.category, w.year);
  }

  const data = wages
    .filter(w => w.year === latest.get(w.category) && w.category !== 'All occupations')
    .sort((a, b) => b.avgHourlyWage - a.avgHourlyWage)
    .slice(0, 10)
    .map(w => ({
      name: w.category.length > 25 ? w.category.slice(0, 22) + '...' : w.category,
      wage: w.avgHourlyWage,
      full: w.category,
    }));

  const maxWage = Math.max(...data.map(d => d.wage));

  return (
    <div className="rounded-xl border border-white/[0.06] bg-surface-1 p-5">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-white">Average Hourly Wages (2025)</h3>
        <p className="text-xs text-gray-500">BC, by occupation category — Source: StatCan 14-10-0417</p>
      </div>
      <ResponsiveContainer width="100%" height={320}>
        <BarChart data={data} layout="vertical" margin={{ left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e1e2a" horizontal={false} />
          <XAxis type="number" tick={{ fill: '#6b7280', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v}`} />
          <YAxis type="category" dataKey="name" width={150} tick={{ fill: '#9ca3af', fontSize: 10 }} axisLine={false} tickLine={false} />
          <Tooltip
            contentStyle={{ background: '#1a1a24', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, color: '#e2e8f0', fontSize: 12 }}
            formatter={(v: number, _: any, props: any) => [`$${v.toFixed(2)}/hr`, props.payload.full]}
          />
          <Bar dataKey="wage" radius={[0, 4, 4, 0]}>
            {data.map((entry, i) => (
              <Cell key={i} fill={`rgba(59, 130, 246, ${0.4 + (entry.wage / maxWage) * 0.6})`} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

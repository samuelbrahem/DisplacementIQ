import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

export function UnemploymentChart({ labourForce }: { labourForce: any[] | undefined }) {
  if (!labourForce?.length) return null;

  const data = labourForce.map((lf: any) => ({
    period: lf.period,
    rate: lf.unemploymentRate,
    participation: lf.participationRate,
  }));

  return (
    <div className="rounded-xl border border-white/[0.06] bg-surface-1 p-5">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-white">Labour Market Indicators</h3>
        <p className="text-xs text-gray-500">Monthly, seasonally adjusted — Source: StatCan 14-10-0460</p>
      </div>
      <ResponsiveContainer width="100%" height={240}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e1e2a" />
          <XAxis
            dataKey="period"
            tick={{ fill: '#6b7280', fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => v.slice(5)} // just month
          />
          <YAxis tick={{ fill: '#6b7280', fontSize: 11 }} axisLine={false} tickLine={false} domain={[4, 70]} />
          <Tooltip
            contentStyle={{ background: '#1a1a24', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, color: '#e2e8f0', fontSize: 12 }}
            formatter={(v: number, name: string) => [`${v}%`, name === 'rate' ? 'Unemployment' : 'Participation']}
          />
          <Line type="monotone" dataKey="rate" stroke="#ef4444" strokeWidth={2} dot={{ r: 3, fill: '#ef4444' }} name="rate" />
          <Line type="monotone" dataKey="participation" stroke="#8b5cf6" strokeWidth={2} dot={{ r: 3, fill: '#8b5cf6' }} name="participation" />
        </LineChart>
      </ResponsiveContainer>
      <div className="mt-3 flex gap-4 text-xs text-gray-500">
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-red-500" /> Unemployment Rate</span>
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-purple-500" /> Participation Rate</span>
      </div>
    </div>
  );
}

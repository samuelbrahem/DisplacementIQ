import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchRetraining } from '../api';
import { GraduationCap, ExternalLink, Clock, DollarSign, MapPin, Search, Filter, BadgeCheck } from 'lucide-react';

const categoryLabels: Record<string, string> = {
  certificate: 'Certificate',
  government: 'Government Program',
  grant: 'Grant / Funding',
  apprenticeship: 'Apprenticeship',
};

const categoryColors: Record<string, string> = {
  certificate: 'bg-blue-500/15 text-blue-400 border-blue-500/20',
  government: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/20',
  grant: 'bg-amber-500/15 text-amber-400 border-amber-500/20',
  apprenticeship: 'bg-purple-500/15 text-purple-400 border-purple-500/20',
};

export function RetrainingMatcher() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [funded, setFunded] = useState(false);
  const [industry, setIndustry] = useState('all');

  const { data: programs, isLoading } = useQuery({
    queryKey: ['retraining', search, category, funded, industry],
    queryFn: () => fetchRetraining({
      ...(search && { search }),
      ...(category !== 'all' && { category }),
      ...(funded && { funded: 'true' }),
      ...(industry !== 'all' && { industry }),
    }),
  });

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
          <input
            type="text"
            placeholder="Search by program name, provider, or skills..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-white/[0.08] bg-surface-2 py-2.5 pl-10 pr-4 text-sm text-white placeholder-gray-500 outline-none focus:border-brand-500/50"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-lg border border-white/[0.08] bg-surface-2 px-3 py-2.5 text-sm text-gray-300 outline-none"
        >
          <option value="all">All Types</option>
          <option value="certificate">Certificates</option>
          <option value="government">Government Programs</option>
          <option value="grant">Grants & Funding</option>
          <option value="apprenticeship">Apprenticeships</option>
        </select>
        <select
          value={industry}
          onChange={(e) => setIndustry(e.target.value)}
          className="rounded-lg border border-white/[0.08] bg-surface-2 px-3 py-2.5 text-sm text-gray-300 outline-none"
        >
          <option value="all">All Industries</option>
          <option value="TRADE">Retail & Trade</option>
          <option value="PROFTECH">Professional & Tech</option>
          <option value="HEALTH">Healthcare</option>
          <option value="CONSTR">Construction</option>
          <option value="MANUF">Manufacturing</option>
          <option value="FIRE">Finance & Insurance</option>
          <option value="ACCOM">Hospitality</option>
          <option value="BUSSUP">Business Support</option>
          <option value="EDU">Education</option>
        </select>
        <button
          onClick={() => setFunded(!funded)}
          className={`flex items-center gap-1.5 rounded-lg border px-3 py-2.5 text-sm transition ${
            funded ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400' : 'border-white/[0.08] bg-surface-2 text-gray-400'
          }`}
        >
          <BadgeCheck className="h-3.5 w-3.5" /> Funded / Free Only
        </button>
      </div>

      <p className="text-xs text-gray-500">
        {programs?.length || 0} programs from WorkBC, BCIT, Langara, Douglas College, and federal/provincial grants
      </p>

      {/* Program Cards */}
      {isLoading ? (
        <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-32 animate-pulse rounded-xl bg-surface-1" />)}</div>
      ) : (programs || []).length === 0 ? (
        <div className="rounded-xl border border-white/[0.06] bg-surface-1 px-6 py-12 text-center">
          <GraduationCap className="mx-auto h-10 w-10 text-gray-600" />
          <p className="mt-3 text-sm text-gray-400">No programs match your filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {(programs || []).map((prog: any) => (
            <div key={prog.id} className="rounded-xl border border-white/[0.06] bg-surface-1 p-5 transition hover:border-white/[0.1]">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-sm font-semibold text-white">{prog.name}</h4>
                    {prog.isFunded && (
                      <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                        FREE / FUNDED
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-gray-500">{prog.provider}</p>
                </div>
                <span className={`rounded-full border px-2.5 py-1 text-[10px] font-medium ${categoryColors[prog.category] || 'bg-gray-500/15 text-gray-400 border-gray-500/20'}`}>
                  {categoryLabels[prog.category] || prog.category}
                </span>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-gray-400 line-clamp-2">{prog.description}</p>

              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-gray-500">
                {prog.duration && <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {prog.duration}</span>}
                {prog.cost && <span className="flex items-center gap-1"><DollarSign className="h-3 w-3" /> {prog.cost}</span>}
                {prog.location && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {prog.location}</span>}
              </div>

              {prog.skillsTargeted && (
                <div className="mt-3">
                  <p className="text-[10px] font-medium text-gray-600 uppercase">Skills</p>
                  <p className="text-xs text-gray-400">{prog.skillsTargeted}</p>
                </div>
              )}

              {prog.url && (
                <a href={prog.url} target="_blank" rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-brand-400 hover:text-brand-300">
                  Learn more <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

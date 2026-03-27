import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchJobs, triggerJobFetch } from '../api';
import { Briefcase, ExternalLink, MapPin, DollarSign, Search, RefreshCw, Globe, Building2 } from 'lucide-react';

const sourceColors: Record<string, string> = {
  linkedin: 'bg-blue-600/20 text-blue-400',
  indeed: 'bg-purple-600/20 text-purple-400',
  glassdoor: 'bg-emerald-600/20 text-emerald-400',
  ziprecruiter: 'bg-cyan-600/20 text-cyan-400',
  adzuna: 'bg-amber-500/20 text-amber-400',
  themuse: 'bg-pink-500/20 text-pink-400',
  remoteok: 'bg-green-500/20 text-green-400',
  jobbank: 'bg-red-600/20 text-red-400',
  jsearch: 'bg-gray-500/20 text-gray-400',
};

const sourceLabels: Record<string, string> = {
  linkedin: 'LinkedIn',
  indeed: 'Indeed',
  glassdoor: 'Glassdoor',
  ziprecruiter: 'ZipRecruiter',
  adzuna: 'Adzuna',
  themuse: 'The Muse',
  remoteok: 'RemoteOK',
  jobbank: 'Job Bank CA',
  jsearch: 'JSearch',
};

export function JobsBoard() {
  const [search, setSearch] = useState('');
  const [source, setSource] = useState('all');
  const [remote, setRemote] = useState(false);
  const [page, setPage] = useState(1);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['jobs', search, source, remote, page],
    queryFn: () => fetchJobs({
      ...(search && { search }),
      ...(source !== 'all' && { source }),
      ...(remote && { remote: 'true' }),
      page: String(page),
    }),
  });

  const fetchMutation = useMutation({
    mutationFn: triggerJobFetch,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['jobs'] }),
  });

  const jobs = data?.jobs || [];
  const total = data?.total || 0;
  const totalPages = data?.totalPages || 1;

  return (
    <div className="space-y-4">
      {/* Search + Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
          <input
            type="text"
            placeholder="Search jobs by title or company..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full rounded-lg border border-white/[0.08] bg-surface-2 py-2.5 pl-10 pr-4 text-sm text-white placeholder-gray-500 outline-none focus:border-brand-500/50"
          />
        </div>
        <select
          value={source}
          onChange={(e) => { setSource(e.target.value); setPage(1); }}
          className="rounded-lg border border-white/[0.08] bg-surface-2 px-3 py-2.5 text-sm text-gray-300 outline-none"
        >
          <option value="all">All Sources</option>
          <option value="linkedin">LinkedIn</option>
          <option value="indeed">Indeed</option>
          <option value="glassdoor">Glassdoor</option>
          <option value="adzuna">Adzuna</option>
          <option value="themuse">The Muse</option>
          <option value="remoteok">RemoteOK</option>
          <option value="ziprecruiter">ZipRecruiter</option>
        </select>
        <button
          onClick={() => { setRemote(!remote); setPage(1); }}
          className={`rounded-lg border px-3 py-2.5 text-sm transition ${
            remote ? 'border-green-500/30 bg-green-500/10 text-green-400' : 'border-white/[0.08] bg-surface-2 text-gray-400'
          }`}
        >
          <Globe className="inline h-3.5 w-3.5 mr-1" /> Remote Only
        </button>
        <button
          onClick={() => fetchMutation.mutate()}
          disabled={fetchMutation.isPending}
          className="flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-brand-700 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${fetchMutation.isPending ? 'animate-spin' : ''}`} />
          {fetchMutation.isPending ? 'Fetching...' : 'Fetch Jobs'}
        </button>
      </div>

      <p className="text-xs text-gray-500">{total} jobs found · Aggregated from LinkedIn, Indeed, Glassdoor, The Muse, RemoteOK, Job Bank Canada</p>

      {/* Job Cards */}
      {isLoading ? (
        <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-24 animate-pulse rounded-xl bg-surface-1" />)}</div>
      ) : jobs.length === 0 ? (
        <div className="rounded-xl border border-white/[0.06] bg-surface-1 px-6 py-12 text-center">
          <Briefcase className="mx-auto h-10 w-10 text-gray-600" />
          <p className="mt-3 text-sm text-gray-400">No jobs found. Click "Fetch Jobs" to pull from external APIs.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {jobs.map((job: any) => (
            <div key={job.id} className="group rounded-xl border border-white/[0.06] bg-surface-1 p-4 transition hover:border-white/[0.1]">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-medium text-white truncate">{job.title}</h4>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${sourceColors[job.source] || 'bg-gray-500/20 text-gray-400'}`}>
                      {sourceLabels[job.source] || job.source}
                    </span>
                    {job.remote && <span className="rounded-full bg-green-500/15 px-2 py-0.5 text-[10px] font-medium text-green-400">Remote</span>}
                  </div>
                  <div className="mt-1 flex items-center gap-3 text-xs text-gray-500">
                    {job.company && <span className="flex items-center gap-1"><Building2 className="h-3 w-3" />{job.company}</span>}
                    {job.location && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{job.location}</span>}
                    {job.salaryMin && job.salaryMax && (
                      <span className="flex items-center gap-1 text-green-400">
                        <DollarSign className="h-3 w-3" />
                        ${(job.salaryMin/1000).toFixed(0)}K-${(job.salaryMax/1000).toFixed(0)}K/{job.salaryPer || 'yr'}
                      </span>
                    )}
                  </div>
                  {job.category && <span className="mt-1.5 inline-block rounded-full bg-surface-3 px-2 py-0.5 text-[10px] text-gray-400">{job.category}</span>}
                </div>
                {job.url && (
                  <a href={job.url} target="_blank" rel="noopener noreferrer"
                    className="flex-shrink-0 rounded-lg border border-white/[0.08] p-2 text-gray-500 transition hover:border-brand-500/30 hover:text-brand-400">
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <button
            onClick={() => setPage(Math.max(1, page - 1))}
            disabled={page === 1}
            className="rounded-lg border border-white/[0.08] px-3 py-1.5 text-xs text-gray-400 disabled:opacity-30"
          >Prev</button>
          <span className="text-xs text-gray-500">Page {page} of {totalPages}</span>
          <button
            onClick={() => setPage(Math.min(totalPages, page + 1))}
            disabled={page === totalPages}
            className="rounded-lg border border-white/[0.08] px-3 py-1.5 text-xs text-gray-400 disabled:opacity-30"
          >Next</button>
        </div>
      )}
    </div>
  );
}

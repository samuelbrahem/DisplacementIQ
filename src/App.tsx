import { useState } from 'react';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { fetchCities, fetchDashboard, fetchTrends, fetchWages } from './api';
import { Header } from './components/Header';
import { StatCards } from './components/StatCards';
import { IndustryRiskTable } from './components/IndustryRiskTable';
import { EmploymentChart } from './components/EmploymentChart';
import { UnemploymentChart } from './components/UnemploymentChart';
import { WageChart } from './components/WageChart';
import { IndustryBreakdown } from './components/IndustryBreakdown';
import { AlertsPanel } from './components/AlertsPanel';
import { JobsBoard } from './components/JobsBoard';
import { RetrainingMatcher } from './components/RetrainingMatcher';
import { LayoutDashboard, Bell, Briefcase, GraduationCap } from 'lucide-react';

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false, staleTime: 60000 } },
});

type Tab = 'dashboard' | 'alerts' | 'jobs' | 'retraining';

function Dashboard() {
  const [citySlug, setCitySlug] = useState('vancouver');
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');

  const { data: cities } = useQuery({ queryKey: ['cities'], queryFn: fetchCities });
  const { data: dashboard, isLoading } = useQuery({
    queryKey: ['dashboard', citySlug], queryFn: () => fetchDashboard(citySlug),
  });
  const { data: trends } = useQuery({
    queryKey: ['trends', citySlug], queryFn: () => fetchTrends(citySlug), enabled: activeTab === 'dashboard',
  });
  const { data: wageData } = useQuery({
    queryKey: ['wages', citySlug], queryFn: () => fetchWages(citySlug), enabled: activeTab === 'dashboard',
  });

  const selectedCity = cities?.find((c: any) => c.slug === citySlug);

  const tabs: Array<{ id: Tab; label: string; icon: any }> = [
    { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
    { id: 'alerts', label: 'Alerts', icon: Bell },
    { id: 'jobs', label: 'Job Board', icon: Briefcase },
    { id: 'retraining', label: 'Retraining', icon: GraduationCap },
  ];

  const alertCount = dashboard?.summary?.alertCount || 0;

  return (
    <div className="min-h-screen bg-surface-0">
      <Header cities={cities || []} selectedCity={citySlug} onCityChange={setCitySlug} />

      {/* Tab Navigation */}
      <div className="sticky top-[65px] z-40 border-b border-white/[0.06] bg-surface-0/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1440px] gap-1 px-6">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex items-center gap-2 px-4 py-3 text-sm font-medium transition ${
                  isActive
                    ? 'text-brand-400'
                    : 'text-gray-500 hover:text-gray-300'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
                {tab.id === 'alerts' && alertCount > 0 && (
                  <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                    {alertCount}
                  </span>
                )}
                {isActive && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-500 rounded-full" />}
              </button>
            );
          })}
        </div>
      </div>

      <main className="mx-auto max-w-[1440px] px-6 pb-12">
        {isLoading ? (
          <div className="flex h-64 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-surface-4 border-t-brand-500" />
          </div>
        ) : !dashboard ? (
          <div className="flex h-64 items-center justify-center text-gray-500">
            {selectedCity?.isActive === false
              ? `${selectedCity.name} data coming soon — pilot launching in Vancouver first.`
              : 'Select a city to view displacement risk data.'}
          </div>
        ) : (
          <>
            {activeTab === 'dashboard' && (
              <div className="space-y-6">
                <StatCards summary={dashboard.summary} labourForce={dashboard.labourForce} />
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <EmploymentChart trends={trends} />
                  <UnemploymentChart labourForce={trends?.labourForce} />
                </div>
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                  <div className="lg:col-span-2">
                    <IndustryBreakdown data={dashboard.industryEmployment} risks={dashboard.industryRisks} />
                  </div>
                  <WageChart wages={wageData} />
                </div>
                <IndustryRiskTable risks={dashboard.industryRisks} employment={dashboard.industryEmployment} />
              </div>
            )}

            {activeTab === 'alerts' && (
              <div className="pt-6">
                <AlertsPanel citySlug={citySlug} />
              </div>
            )}

            {activeTab === 'jobs' && (
              <div className="pt-6">
                <div className="mb-4">
                  <h2 className="text-lg font-bold text-white">Vancouver Job Board</h2>
                  <p className="text-sm text-gray-500">
                    Aggregated from LinkedIn, Indeed, Glassdoor, The Muse, RemoteOK, and Job Bank Canada — deduplicated across platforms
                  </p>
                </div>
                <JobsBoard />
              </div>
            )}

            {activeTab === 'retraining' && (
              <div className="pt-6">
                <div className="mb-4">
                  <h2 className="text-lg font-bold text-white">Retraining Pipeline Matcher</h2>
                  <p className="text-sm text-gray-500">
                    44 verified programs from WorkBC, BCIT, Langara, Douglas College, and federal/provincial grants — matched to at-risk industries
                  </p>
                </div>
                <RetrainingMatcher />
              </div>
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-white/[0.04] py-6">
        <div className="mx-auto max-w-[1440px] px-6 text-center text-xs text-gray-600">
          <p>Data: Statistics Canada (Tables 14-10-0467, 14-10-0468, 14-10-0460, 14-10-0417) · Risk scores based on Frey & Osborne / McKinsey methodology</p>
          <p className="mt-1">DisplacementIQ v0.2.0 · Vancouver, BC Pilot</p>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Dashboard />
    </QueryClientProvider>
  );
}

import { ChevronDown, Activity, MapPin } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';

interface City {
  slug: string;
  name: string;
  province: string;
  isActive: boolean;
}

export function Header({ cities, selectedCity, onCityChange }: {
  cities: City[];
  selectedCity: string;
  onCityChange: (slug: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = cities.find(c => c.slug === selectedCity);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.06] bg-surface-0/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between px-6 py-4">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-blue-700">
            <Activity className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white">DisplacementIQ</h1>
            <p className="text-[11px] font-medium tracking-wide text-gray-500 uppercase">AI Labour Displacement Early Warning</p>
          </div>
        </div>

        {/* City dropdown */}
        <div ref={ref} className="relative">
          <button
            onClick={() => setOpen(!open)}
            className="flex items-center gap-2 rounded-lg border border-white/[0.08] bg-surface-2 px-4 py-2 text-sm font-medium text-gray-200 transition hover:border-white/[0.15] hover:bg-surface-3"
          >
            <MapPin className="h-4 w-4 text-brand-500" />
            {current?.name || 'Select city'}
            <ChevronDown className={`h-4 w-4 text-gray-500 transition ${open ? 'rotate-180' : ''}`} />
          </button>

          {open && (
            <div className="absolute right-0 top-full mt-2 w-64 overflow-hidden rounded-xl border border-white/[0.08] bg-surface-2 shadow-2xl">
              {cities.map((city) => (
                <button
                  key={city.slug}
                  onClick={() => { onCityChange(city.slug); setOpen(false); }}
                  disabled={!city.isActive}
                  className={`flex w-full items-center justify-between px-4 py-3 text-left text-sm transition ${
                    city.slug === selectedCity
                      ? 'bg-brand-500/10 text-brand-500'
                      : city.isActive
                        ? 'text-gray-300 hover:bg-surface-3'
                        : 'cursor-not-allowed text-gray-600'
                  }`}
                >
                  <div>
                    <span className="font-medium">{city.name}</span>
                    <span className="ml-2 text-xs text-gray-500">{city.province}</span>
                  </div>
                  {!city.isActive && (
                    <span className="rounded-full bg-surface-4 px-2 py-0.5 text-[10px] font-medium text-gray-500">
                      Coming soon
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

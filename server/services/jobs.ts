import { db } from '../db/connection.js';
import { jobListings } from '../db/schema.js';
import { createHash } from 'crypto';

function dedupeHash(title: string, company: string): string {
  const normalized = `${title.toLowerCase().trim()}|${(company || '').toLowerCase().trim()}`;
  return createHash('sha256').update(normalized).digest('hex').slice(0, 64);
}

interface MuseJob {
  id: number;
  name: string;
  company: { name: string };
  locations: Array<{ name: string }>;
  levels: Array<{ name: string }>;
  publication_date: string;
  refs: { landing_page: string };
  categories: Array<{ name: string }>;
}

interface RemoteOKJob {
  id: string;
  position: string;
  company: string;
  location: string;
  salary_min: number;
  salary_max: number;
  tags: string[];
  date: string;
  url: string;
  description: string;
}

export async function fetchMuseJobs(): Promise<number> {
  let inserted = 0;
  const pages = [1, 2, 3]; // Fetch 3 pages

  for (const page of pages) {
    try {
      const url = `https://www.themuse.com/api/public/jobs?location=Vancouver%2C%20Canada&page=${page}`;
      const res = await fetch(url);
      if (!res.ok) continue;
      const data = await res.json();

      for (const job of (data.results || []) as MuseJob[]) {
        const locationStr = job.locations?.map(l => l.name).join(', ') || '';
        // Only include jobs that mention Vancouver
        const isVancouver = locationStr.toLowerCase().includes('vancouver') ||
          locationStr.toLowerCase().includes('british columbia');
        if (!isVancouver && !locationStr.toLowerCase().includes('flexible')) continue;

        const hash = dedupeHash(job.name, job.company?.name || '');
        try {
          await db.insert(jobListings).values({
            externalId: String(job.id),
            source: 'themuse',
            title: job.name,
            company: job.company?.name,
            location: locationStr,
            city: 'Vancouver',
            description: null,
            url: job.refs?.landing_page,
            category: job.categories?.[0]?.name || null,
            employmentType: 'full-time',
            remote: locationStr.toLowerCase().includes('flexible'),
            postedAt: job.publication_date ? new Date(job.publication_date) : null,
            dedupeHash: hash,
          }).onConflictDoNothing();
          inserted++;
        } catch { /* duplicate */ }
      }

      await new Promise(r => setTimeout(r, 300));
    } catch (err) {
      console.error(`Muse page ${page} error:`, err);
    }
  }
  return inserted;
}

export async function fetchRemoteOKJobs(): Promise<number> {
  let inserted = 0;
  try {
    const res = await fetch('https://remoteok.com/api', {
      headers: { 'User-Agent': 'DisplacementIQ/1.0' },
    });
    if (!res.ok) return 0;
    const data = await res.json();

    // First element is a legal notice, skip it
    const jobs = (data as RemoteOKJob[]).slice(1).slice(0, 50);

    for (const job of jobs) {
      if (!job.position) continue;
      const hash = dedupeHash(job.position, job.company || '');
      try {
        await db.insert(jobListings).values({
          externalId: job.id,
          source: 'remoteok',
          title: job.position,
          company: job.company,
          location: job.location || 'Remote',
          city: 'Vancouver',
          salaryMin: job.salary_min || null,
          salaryMax: job.salary_max || null,
          salaryPer: job.salary_min ? 'year' : null,
          description: job.description?.slice(0, 2000) || null,
          url: job.url,
          category: job.tags?.[0] || null,
          employmentType: 'full-time',
          remote: true,
          postedAt: job.date ? new Date(job.date) : null,
          dedupeHash: hash,
        }).onConflictDoNothing();
        inserted++;
      } catch { /* duplicate */ }
    }
  } catch (err) {
    console.error('RemoteOK error:', err);
  }
  return inserted;
}

export async function fetchAllJobs(): Promise<{ muse: number; remoteok: number }> {
  const [muse, remoteok] = await Promise.all([
    fetchMuseJobs(),
    fetchRemoteOKJobs(),
  ]);
  console.log(`Jobs fetched: Muse=${muse}, RemoteOK=${remoteok}`);
  return { muse, remoteok };
}

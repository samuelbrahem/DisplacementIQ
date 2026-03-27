import { db } from '../db/connection.js';
import { jobListings } from '../db/schema.js';
import { env } from '../config.js';
import { createHash } from 'crypto';

function dedupeHash(title: string, company: string): string {
  const normalized = `${title.toLowerCase().replace(/[^a-z0-9]/g, '')}|${(company || '').toLowerCase().replace(/[^a-z0-9]/g, '')}`;
  return createHash('sha256').update(normalized).digest('hex').slice(0, 64);
}

// ── JSearch (RapidAPI) — aggregates LinkedIn, Indeed, Glassdoor ──
async function fetchJSearchJobs(): Promise<number> {
  if (!env.JSEARCH_API_KEY) {
    console.log('JSearch: No API key set (JSEARCH_API_KEY). Skipping LinkedIn/Indeed/Glassdoor.');
    return 0;
  }
  let inserted = 0;
  const queries = [
    'jobs in Vancouver BC',
    'software developer Vancouver',
    'marketing Vancouver BC',
    'healthcare Vancouver',
    'accounting Vancouver BC',
    'customer service Vancouver',
    'construction Vancouver BC',
    'retail Vancouver',
  ];

  for (const query of queries) {
    try {
      const res = await fetch(
        `https://jsearch.p.rapidapi.com/search?query=${encodeURIComponent(query)}&page=1&num_pages=1&date_posted=week`,
        {
          headers: {
            'x-rapidapi-host': 'jsearch.p.rapidapi.com',
            'x-rapidapi-key': env.JSEARCH_API_KEY,
          },
        }
      );
      if (!res.ok) {
        console.error(`JSearch error for "${query}": ${res.status}`);
        continue;
      }
      const data = await res.json();
      for (const job of data.data || []) {
        const hash = dedupeHash(job.job_title || '', job.employer_name || '');
        // Determine original source
        let source = 'jsearch';
        const pub = (job.job_publisher || '').toLowerCase();
        if (pub.includes('linkedin')) source = 'linkedin';
        else if (pub.includes('indeed')) source = 'indeed';
        else if (pub.includes('glassdoor')) source = 'glassdoor';
        else if (pub.includes('ziprecruiter')) source = 'ziprecruiter';

        try {
          await db.insert(jobListings).values({
            externalId: job.job_id,
            source,
            title: job.job_title,
            company: job.employer_name,
            location: [job.job_city, job.job_state, job.job_country].filter(Boolean).join(', '),
            city: job.job_city || 'Vancouver',
            salaryMin: job.job_min_salary || null,
            salaryMax: job.job_max_salary || null,
            salaryPer: job.job_salary_period || null,
            description: (job.job_description || '').slice(0, 3000),
            url: job.job_apply_link || job.job_google_link,
            category: job.job_employment_type || null,
            employmentType: job.job_employment_type?.toLowerCase() || 'full-time',
            remote: job.job_is_remote || false,
            postedAt: job.job_posted_at_datetime_utc ? new Date(job.job_posted_at_datetime_utc) : null,
            dedupeHash: hash,
          }).onConflictDoNothing();
          inserted++;
        } catch { /* duplicate */ }
      }
      // Rate limit: 1 req/sec on free tier
      await new Promise(r => setTimeout(r, 1100));
    } catch (err) {
      console.error(`JSearch fetch error for "${query}":`, err);
    }
  }
  console.log(`JSearch (LinkedIn/Indeed/Glassdoor): inserted ${inserted} jobs`);
  return inserted;
}

// ── Adzuna — Canadian job board with salary data ──
async function fetchAdzunaJobs(): Promise<number> {
  if (!env.ADZUNA_APP_ID || !env.ADZUNA_APP_KEY) {
    console.log('Adzuna: No API keys set (ADZUNA_APP_ID/ADZUNA_APP_KEY). Skipping.');
    return 0;
  }
  let inserted = 0;
  const pages = [1, 2, 3];

  for (const page of pages) {
    try {
      const url = `https://api.adzuna.com/v1/api/jobs/ca/search/${page}?app_id=${env.ADZUNA_APP_ID}&app_key=${env.ADZUNA_APP_KEY}&location0=Canada&location1=British%20Columbia&location2=Vancouver&results_per_page=50&sort_by=date`;
      const res = await fetch(url);
      if (!res.ok) {
        console.error(`Adzuna error page ${page}: ${res.status}`);
        continue;
      }
      const data = await res.json();
      for (const job of data.results || []) {
        const hash = dedupeHash(job.title || '', job.company?.display_name || '');
        try {
          await db.insert(jobListings).values({
            externalId: String(job.id),
            source: 'adzuna',
            title: job.title,
            company: job.company?.display_name,
            location: job.location?.display_name || 'Vancouver, BC',
            city: 'Vancouver',
            salaryMin: job.salary_min || null,
            salaryMax: job.salary_max || null,
            salaryPer: 'year',
            description: (job.description || '').slice(0, 3000),
            url: job.redirect_url,
            category: job.category?.label || null,
            employmentType: job.contract_time || 'full-time',
            remote: (job.title || '').toLowerCase().includes('remote'),
            postedAt: job.created ? new Date(job.created) : null,
            dedupeHash: hash,
          }).onConflictDoNothing();
          inserted++;
        } catch { /* duplicate */ }
      }
      await new Promise(r => setTimeout(r, 500));
    } catch (err) {
      console.error(`Adzuna error:`, err);
    }
  }
  console.log(`Adzuna: inserted ${inserted} jobs`);
  return inserted;
}

// ── The Muse — free, no auth ──
async function fetchMuseJobs(): Promise<number> {
  let inserted = 0;
  for (const page of [1, 2, 3]) {
    try {
      const res = await fetch(`https://www.themuse.com/api/public/jobs?location=Vancouver%2C%20Canada&page=${page}`);
      if (!res.ok) continue;
      const data = await res.json();
      for (const job of data.results || []) {
        const loc = job.locations?.map((l: any) => l.name).join(', ') || '';
        if (!loc.toLowerCase().includes('vancouver') && !loc.toLowerCase().includes('flexible')) continue;
        const hash = dedupeHash(job.name, job.company?.name || '');
        try {
          await db.insert(jobListings).values({
            externalId: String(job.id),
            source: 'themuse',
            title: job.name,
            company: job.company?.name,
            location: loc,
            city: 'Vancouver',
            url: job.refs?.landing_page,
            category: job.categories?.[0]?.name || null,
            employmentType: 'full-time',
            remote: loc.toLowerCase().includes('flexible'),
            postedAt: job.publication_date ? new Date(job.publication_date) : null,
            dedupeHash: hash,
          }).onConflictDoNothing();
          inserted++;
        } catch { /* duplicate */ }
      }
      await new Promise(r => setTimeout(r, 300));
    } catch (err) {
      console.error(`Muse error:`, err);
    }
  }
  console.log(`The Muse: inserted ${inserted} jobs`);
  return inserted;
}

// ── RemoteOK — free, no auth ──
async function fetchRemoteOKJobs(): Promise<number> {
  let inserted = 0;
  try {
    const res = await fetch('https://remoteok.com/api', { headers: { 'User-Agent': 'DisplacementIQ/1.0' } });
    if (!res.ok) return 0;
    const data = await res.json();
    for (const job of (data as any[]).slice(1, 51)) {
      if (!job.position) continue;
      const hash = dedupeHash(job.position, job.company || '');
      try {
        await db.insert(jobListings).values({
          externalId: String(job.id),
          source: 'remoteok',
          title: job.position,
          company: job.company,
          location: job.location || 'Remote',
          city: 'Vancouver',
          salaryMin: job.salary_min || null,
          salaryMax: job.salary_max || null,
          salaryPer: job.salary_min ? 'year' : null,
          description: (job.description || '').slice(0, 2000),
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
  console.log(`RemoteOK: inserted ${inserted} jobs`);
  return inserted;
}

// ── Fetch all sources ──
export async function fetchAllJobs() {
  const results = {
    linkedin: 0, indeed: 0, glassdoor: 0, jsearch_other: 0,
    adzuna: 0, themuse: 0, remoteok: 0,
  };

  // JSearch (LinkedIn + Indeed + Glassdoor + ZipRecruiter)
  const jsearchTotal = await fetchJSearchJobs();

  // Count by actual source after JSearch
  if (jsearchTotal > 0) {
    // JSearch jobs get tagged by their actual publisher
    results.linkedin = jsearchTotal; // approximate — real counts in DB
  }

  results.adzuna = await fetchAdzunaJobs();
  results.themuse = await fetchMuseJobs();
  results.remoteok = await fetchRemoteOKJobs();

  const total = jsearchTotal + results.adzuna + results.themuse + results.remoteok;
  console.log(`Total jobs fetched: ${total}`);

  return {
    total,
    sources: {
      jsearch: jsearchTotal,
      adzuna: results.adzuna,
      themuse: results.themuse,
      remoteok: results.remoteok,
    },
    note: !env.JSEARCH_API_KEY
      ? 'Set JSEARCH_API_KEY for LinkedIn/Indeed/Glassdoor jobs (free: rapidapi.com/letscrape-6bRBa3QguO5/api/jsearch)'
      : undefined,
    note2: !env.ADZUNA_APP_ID
      ? 'Set ADZUNA_APP_ID + ADZUNA_APP_KEY for Canadian job listings with salary (free: developer.adzuna.com)'
      : undefined,
  };
}

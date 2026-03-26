import { Router } from 'express';
import { db } from './db/connection.js';
import { cities, industries, employmentData, labourForce, wages, occupations, riskScores, industryRisk, jobListings, retrainingPrograms, alerts } from './db/schema.js';
import { eq, desc, and, sql, like, or, ilike } from 'drizzle-orm';
import { fetchAllJobs } from './services/jobs.js';

const router = Router();

// ── Cities (for dropdown) ──
router.get('/cities', async (_req, res) => {
  const result = await db.select().from(cities).orderBy(cities.name);
  res.json(result);
});

// ── Dashboard summary for a city ──
router.get('/dashboard/:citySlug', async (req, res) => {
  const { citySlug } = req.params;
  const [city] = await db.select().from(cities).where(eq(cities.slug, citySlug));
  if (!city) return res.status(404).json({ error: 'City not found' });

  // Latest labour force stats
  const [latestLF] = await db.select().from(labourForce)
    .where(eq(labourForce.cityId, city.id))
    .orderBy(desc(labourForce.period)).limit(1);

  // Latest month employment by industry (skip aggregates)
  const latestPeriod = await db.select({ period: employmentData.period })
    .from(employmentData)
    .where(and(eq(employmentData.cityId, city.id), sql`${employmentData.period} LIKE '____-__'`))
    .orderBy(desc(employmentData.period)).limit(1);

  let industryEmployment: any[] = [];
  if (latestPeriod.length > 0) {
    industryEmployment = await db.select({
      industryCode: industries.code,
      industryName: industries.name,
      sector: industries.sector,
      employment: employmentData.employment,
      period: employmentData.period,
    })
    .from(employmentData)
    .innerJoin(industries, eq(industries.id, employmentData.industryId))
    .where(and(
      eq(employmentData.cityId, city.id),
      eq(employmentData.period, latestPeriod[0].period),
      sql`${industries.code} NOT IN ('TOTAL', 'GOODS', 'SERV')`,
    ))
    .orderBy(desc(employmentData.employment));
  }

  // Industry risk scores
  const risks = await db.select({
    industryCode: industries.code,
    industryName: industries.name,
    avgRiskScore: industryRisk.avgRiskScore,
    highRiskPct: industryRisk.highRiskPct,
    topRiskOccupation: industryRisk.topRiskOccupation,
    rationale: industryRisk.rationale,
  })
  .from(industryRisk)
  .innerJoin(industries, eq(industries.id, industryRisk.industryId))
  .orderBy(desc(industryRisk.avgRiskScore));

  // Compute aggregate stats
  const totalEmployed = latestLF?.employed ? latestLF.employed * 1000 : 0;
  let weightedRisk = 0;
  let highRiskWorkers = 0;
  let totalIndustryEmp = 0;

  for (const ie of industryEmployment) {
    const risk = risks.find(r => r.industryCode === ie.industryCode);
    if (risk && ie.employment) {
      const emp = ie.employment * 1000;
      totalIndustryEmp += emp;
      weightedRisk += risk.avgRiskScore * emp;
      highRiskWorkers += (risk.highRiskPct || 0) * emp;
    }
  }

  const avgRiskScore = totalIndustryEmp > 0 ? weightedRisk / totalIndustryEmp : 0;
  const highRiskPct = totalIndustryEmp > 0 ? highRiskWorkers / totalIndustryEmp : 0;
  const alertIndustries = risks.filter(r => r.avgRiskScore >= 6.5).length;

  res.json({
    city,
    labourForce: latestLF,
    summary: {
      totalEmployed: Math.round(totalEmployed),
      avgRiskScore: Math.round(avgRiskScore * 10) / 10,
      highRiskPct: Math.round(highRiskPct * 1000) / 10,
      alertCount: alertIndustries,
      unemploymentRate: latestLF?.unemploymentRate || 0,
    },
    industryEmployment,
    industryRisks: risks,
  });
});

// ── Employment trends (annual, for charts) ──
router.get('/trends/:citySlug', async (req, res) => {
  const { citySlug } = req.params;
  const [city] = await db.select().from(cities).where(eq(cities.slug, citySlug));
  if (!city) return res.status(404).json({ error: 'City not found' });

  const annual = await db.select({
    industryCode: industries.code,
    industryName: industries.name,
    period: employmentData.period,
    employment: employmentData.employment,
  })
  .from(employmentData)
  .innerJoin(industries, eq(industries.id, employmentData.industryId))
  .where(and(
    eq(employmentData.cityId, city.id),
    sql`LENGTH(${employmentData.period}) = 4`, // annual only (e.g. "2025")
  ))
  .orderBy(employmentData.period);

  // Monthly data
  const monthly = await db.select({
    industryCode: industries.code,
    industryName: industries.name,
    period: employmentData.period,
    employment: employmentData.employment,
  })
  .from(employmentData)
  .innerJoin(industries, eq(industries.id, employmentData.industryId))
  .where(and(
    eq(employmentData.cityId, city.id),
    sql`${employmentData.period} LIKE '____-__'`,
  ))
  .orderBy(employmentData.period);

  // Labour force trend
  const lfTrend = await db.select().from(labourForce)
    .where(eq(labourForce.cityId, city.id))
    .orderBy(labourForce.period);

  res.json({ annual, monthly, labourForce: lfTrend });
});

// ── Wages ──
router.get('/wages/:citySlug', async (req, res) => {
  const { citySlug } = req.params;
  const [city] = await db.select().from(cities).where(eq(cities.slug, citySlug));
  if (!city) return res.status(404).json({ error: 'City not found' });

  const result = await db.select().from(wages)
    .where(eq(wages.cityId, city.id))
    .orderBy(wages.category, wages.year);
  res.json(result);
});

// ── Occupations ──
router.get('/occupations', async (_req, res) => {
  const result = await db.select({
    id: occupations.id,
    nocCode: occupations.nocCode,
    title: occupations.title,
    description: occupations.description,
    category: occupations.category,
    medianWage: occupations.medianWage,
    riskScore: riskScores.score,
    rationale: riskScores.rationale,
    factors: riskScores.factors,
  })
  .from(occupations)
  .leftJoin(riskScores, eq(riskScores.occupationId, occupations.id))
  .orderBy(desc(riskScores.score), occupations.title);
  res.json(result);
});

// ── Jobs (aggregated, deduplicated) ──
router.get('/jobs', async (req, res) => {
  const { search, source, remote, page = '1' } = req.query;
  const limit = 30;
  const offset = (Number(page) - 1) * limit;

  const conditions = [];
  if (search) conditions.push(or(
    ilike(jobListings.title, `%${search}%`),
    ilike(jobListings.company, `%${search}%`),
  ));
  if (source && source !== 'all') conditions.push(eq(jobListings.source, source as string));
  if (remote === 'true') conditions.push(eq(jobListings.remote, true));

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const result = await db.select().from(jobListings)
    .where(where)
    .orderBy(desc(jobListings.postedAt))
    .limit(limit)
    .offset(offset);

  const [{ count }] = await db.select({ count: sql<number>`count(*)` })
    .from(jobListings).where(where);

  res.json({ jobs: result, total: Number(count), page: Number(page), totalPages: Math.ceil(Number(count) / limit) });
});

// Trigger job fetch
router.post('/jobs/fetch', async (_req, res) => {
  const result = await fetchAllJobs();
  res.json({ message: 'Jobs fetched', ...result });
});

// ── Retraining Programs ──
router.get('/retraining', async (req, res) => {
  const { category, funded, industry, search } = req.query;

  const conditions = [];
  if (category && category !== 'all') conditions.push(eq(retrainingPrograms.category, category as string));
  if (funded === 'true') conditions.push(eq(retrainingPrograms.isFunded, true));
  if (search) conditions.push(or(
    ilike(retrainingPrograms.name, `%${search}%`),
    ilike(retrainingPrograms.provider, `%${search}%`),
    ilike(retrainingPrograms.skillsTargeted, `%${search}%`),
  ));
  // Industry filtering: check if the JSON array contains the industry code
  if (industry && industry !== 'all') {
    conditions.push(sql`${retrainingPrograms.targetIndustries}::text LIKE ${'%' + industry + '%'}`);
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const result = await db.select().from(retrainingPrograms)
    .where(where)
    .orderBy(retrainingPrograms.isFunded, retrainingPrograms.provider, retrainingPrograms.name);

  res.json(result);
});

// ── Alerts ──
router.get('/alerts/:citySlug', async (req, res) => {
  const { citySlug } = req.params;
  const [city] = await db.select().from(cities).where(eq(cities.slug, citySlug));
  if (!city) return res.status(404).json({ error: 'City not found' });

  const result = await db.select().from(alerts)
    .where(and(eq(alerts.cityId, city.id), eq(alerts.isActive, true)))
    .orderBy(
      sql`CASE severity WHEN 'critical' THEN 0 WHEN 'warning' THEN 1 ELSE 2 END`,
      desc(alerts.createdAt)
    );

  res.json(result);
});

// ── Health ──
router.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

export default router;

import {
  pgTable, serial, varchar, text, integer, doublePrecision, timestamp, jsonb, unique, boolean,
} from 'drizzle-orm/pg-core';

// Cities available in the dropdown
export const cities = pgTable('cities', {
  id: serial('id').primaryKey(),
  slug: varchar('slug', { length: 64 }).unique().notNull(),
  name: varchar('name', { length: 128 }).notNull(),
  province: varchar('province', { length: 64 }).notNull(),
  population: integer('population'),
  lat: doublePrecision('lat').notNull(),
  lng: doublePrecision('lng').notNull(),
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at').defaultNow(),
});

// Industries (NAICS-based, from StatCan)
export const industries = pgTable('industries', {
  id: serial('id').primaryKey(),
  code: varchar('code', { length: 16 }).unique().notNull(),
  name: varchar('name', { length: 256 }).notNull(),
  sector: varchar('sector', { length: 32 }).notNull(), // 'goods' | 'services'
  createdAt: timestamp('created_at').defaultNow(),
});

// Monthly employment by city + industry (real StatCan data)
export const employmentData = pgTable('employment_data', {
  id: serial('id').primaryKey(),
  cityId: integer('city_id').references(() => cities.id).notNull(),
  industryId: integer('industry_id').references(() => industries.id).notNull(),
  period: varchar('period', { length: 10 }).notNull(), // '2026-02'
  employment: doublePrecision('employment').notNull(),  // thousands
  source: varchar('source', { length: 64 }).default('statcan'),
  createdAt: timestamp('created_at').defaultNow(),
}, (t) => [unique().on(t.cityId, t.industryId, t.period)]);

// Labour force summary (unemployment rate, participation, etc.)
export const labourForce = pgTable('labour_force', {
  id: serial('id').primaryKey(),
  cityId: integer('city_id').references(() => cities.id).notNull(),
  period: varchar('period', { length: 10 }).notNull(),
  population: doublePrecision('population'),          // thousands
  labourForceSize: doublePrecision('labour_force'),   // thousands
  employed: doublePrecision('employed'),               // thousands
  unemployed: doublePrecision('unemployed'),            // thousands
  unemploymentRate: doublePrecision('unemployment_rate'), // %
  participationRate: doublePrecision('participation_rate'), // %
  employmentRate: doublePrecision('employment_rate'),     // %
  source: varchar('source', { length: 64 }).default('statcan'),
  createdAt: timestamp('created_at').defaultNow(),
}, (t) => [unique().on(t.cityId, t.period)]);

// BC wages by occupation category (from StatCan 14100417)
export const wages = pgTable('wages', {
  id: serial('id').primaryKey(),
  cityId: integer('city_id').references(() => cities.id).notNull(),
  category: varchar('category', { length: 256 }).notNull(),
  year: integer('year').notNull(),
  avgHourlyWage: doublePrecision('avg_hourly_wage').notNull(), // CAD
  vectorId: varchar('vector_id', { length: 32 }),
  createdAt: timestamp('created_at').defaultNow(),
}, (t) => [unique().on(t.cityId, t.category, t.year)]);

// NOC occupations with AI risk scores
export const occupations = pgTable('occupations', {
  id: serial('id').primaryKey(),
  nocCode: varchar('noc_code', { length: 10 }).unique().notNull(),
  title: varchar('title', { length: 256 }).notNull(),
  description: text('description').notNull(),
  category: varchar('category', { length: 128 }),
  medianWage: doublePrecision('median_wage'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const riskScores = pgTable('risk_scores', {
  id: serial('id').primaryKey(),
  occupationId: integer('occupation_id').references(() => occupations.id).notNull(),
  score: integer('score').notNull(),
  rationale: text('rationale').notNull(),
  factors: jsonb('factors'),
  modelVersion: varchar('model_version', { length: 64 }),
  scoredAt: timestamp('scored_at').defaultNow(),
});

// Industry-level risk (aggregated from occupation risk)
export const industryRisk = pgTable('industry_risk', {
  id: serial('id').primaryKey(),
  industryId: integer('industry_id').references(() => industries.id).notNull(),
  avgRiskScore: doublePrecision('avg_risk_score').notNull(),
  highRiskPct: doublePrecision('high_risk_pct'),
  topRiskOccupation: varchar('top_risk_occupation', { length: 256 }),
  rationale: text('rationale'),
  computedAt: timestamp('computed_at').defaultNow(),
}, (t) => [unique().on(t.industryId)]);

// ── Job Listings (aggregated from multiple sources, deduplicated) ──
export const jobListings = pgTable('job_listings', {
  id: serial('id').primaryKey(),
  externalId: varchar('external_id', { length: 128 }),
  source: varchar('source', { length: 32 }).notNull(), // 'themuse' | 'remoteok' | 'jobbank'
  title: varchar('title', { length: 512 }).notNull(),
  company: varchar('company', { length: 256 }),
  location: varchar('location', { length: 256 }),
  city: varchar('city', { length: 128 }),
  salaryMin: doublePrecision('salary_min'),
  salaryMax: doublePrecision('salary_max'),
  salaryPer: varchar('salary_per', { length: 16 }), // 'hour' | 'year'
  description: text('description'),
  url: text('url'),
  category: varchar('category', { length: 128 }),
  nocCode: varchar('noc_code', { length: 10 }),
  employmentType: varchar('employment_type', { length: 32 }), // 'full-time' | 'part-time' | 'contract'
  remote: boolean('remote').default(false),
  postedAt: timestamp('posted_at'),
  fetchedAt: timestamp('fetched_at').defaultNow(),
  dedupeHash: varchar('dedupe_hash', { length: 64 }).unique(),
});

// ── Retraining Programs ──
export const retrainingPrograms = pgTable('retraining_programs', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 512 }).notNull(),
  provider: varchar('provider', { length: 256 }).notNull(),
  category: varchar('category', { length: 64 }).notNull(), // 'certificate' | 'grant' | 'government' | 'apprenticeship'
  duration: varchar('duration', { length: 128 }),
  cost: varchar('cost', { length: 256 }),
  costValue: doublePrecision('cost_value'), // numeric cost for sorting
  url: text('url'),
  description: text('description'),
  skillsTargeted: text('skills_targeted'),
  careersTargeted: text('careers_targeted'),
  deliveryMode: varchar('delivery_mode', { length: 64 }), // 'online' | 'in-person' | 'hybrid'
  eligibility: text('eligibility'),
  location: varchar('location', { length: 256 }),
  isFunded: boolean('is_funded').default(false), // government-funded / free
  targetIndustries: jsonb('target_industries'), // array of industry codes
  createdAt: timestamp('created_at').defaultNow(),
});

// ── Alerts ──
export const alerts = pgTable('alerts', {
  id: serial('id').primaryKey(),
  cityId: integer('city_id').references(() => cities.id).notNull(),
  type: varchar('type', { length: 32 }).notNull(),
  severity: varchar('severity', { length: 16 }).notNull(),
  title: varchar('title', { length: 512 }).notNull(),
  message: text('message').notNull(),
  industryCode: varchar('industry_code', { length: 16 }),
  metricValue: doublePrecision('metric_value'),
  threshold: doublePrecision('threshold'),
  evidence: jsonb('evidence'),          // array of data points that triggered this alert
  recommendations: jsonb('recommendations'), // array of specific actions / retraining programs
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at').defaultNow(),
  resolvedAt: timestamp('resolved_at'),
});

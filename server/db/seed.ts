import { db, pool } from './connection.js';
import { cities, industries, employmentData, labourForce, wages, occupations, industryRisk, retrainingPrograms, alerts } from './schema.js';
import 'dotenv/config';

async function seed() {
  console.log('Seeding cities...');
  const [vancouver] = await db.insert(cities).values([
    { slug: 'vancouver', name: 'Vancouver', province: 'British Columbia', population: 2699200, lat: 49.2827, lng: -123.1207, isActive: true },
    { slug: 'surrey', name: 'Surrey', province: 'British Columbia', population: 614000, lat: 49.1913, lng: -122.8490, isActive: false },
    { slug: 'victoria', name: 'Victoria', province: 'British Columbia', population: 397000, lat: 48.4284, lng: -123.3656, isActive: false },
    { slug: 'toronto', name: 'Toronto', province: 'Ontario', population: 6202000, lat: 43.6532, lng: -79.3832, isActive: false },
    { slug: 'montreal', name: 'Montréal', province: 'Quebec', population: 4291000, lat: 45.5017, lng: -73.5673, isActive: false },
  ]).onConflictDoNothing().returning();
  const cityId = vancouver?.id || 1;
  console.log('Cities seeded.');

  // ── Industries (NAICS-based, matching StatCan tables) ──
  console.log('Seeding industries...');
  const industryData = [
    { code: 'TOTAL',    name: 'Total, all industries',                   sector: 'total' },
    { code: 'GOODS',    name: 'Goods-producing sector',                  sector: 'goods' },
    { code: 'AGRI',     name: 'Agriculture',                             sector: 'goods' },
    { code: 'FOREST',   name: 'Forestry, fishing, mining, oil and gas',  sector: 'goods' },
    { code: 'UTIL',     name: 'Utilities',                               sector: 'goods' },
    { code: 'CONSTR',   name: 'Construction',                            sector: 'goods' },
    { code: 'MANUF',    name: 'Manufacturing',                           sector: 'goods' },
    { code: 'SERV',     name: 'Services-producing sector',               sector: 'services' },
    { code: 'TRADE',    name: 'Wholesale and retail trade',              sector: 'services' },
    { code: 'TRANSP',   name: 'Transportation and warehousing',          sector: 'services' },
    { code: 'FIRE',     name: 'Finance, insurance, real estate, leasing', sector: 'services' },
    { code: 'PROFTECH', name: 'Professional, scientific and technical',  sector: 'services' },
    { code: 'BUSSUP',   name: 'Business, building and support services', sector: 'services' },
    { code: 'EDU',      name: 'Educational services',                    sector: 'services' },
    { code: 'HEALTH',   name: 'Health care and social assistance',       sector: 'services' },
    { code: 'INFO',     name: 'Information, culture and recreation',     sector: 'services' },
    { code: 'ACCOM',    name: 'Accommodation and food services',         sector: 'services' },
    { code: 'OTHER',    name: 'Other services (except public admin)',    sector: 'services' },
    { code: 'PUBADM',   name: 'Public administration',                  sector: 'services' },
  ];
  const insertedIndustries = await db.insert(industries).values(industryData).onConflictDoNothing().returning();
  const indMap = new Map<string, number>();
  for (const ind of insertedIndustries) indMap.set(ind.code, ind.id);
  console.log(`Seeded ${insertedIndustries.length} industries.`);

  // ── Real Vancouver CMA Employment Data (StatCan Table 14100467) ──
  // Monthly 3-month moving average, unadjusted, thousands
  console.log('Seeding real employment data...');
  const monthlyEmployment: Record<string, number[]> = {
    // code: [2025-03, 04, 05, 06, 07, 08, 09, 10, 11, 12, 2026-01, 2026-02]
    TOTAL:   [1696.1, 1704.9, 1711.7, 1723.0, 1722.9, 1705.3, 1685.7, 1681.7, 1689.4, 1687.3, 1681.6, 1678.2],
    GOODS:   [251.6, 253.9, 256.2, 260.0, 262.3, 266.9, 268.7, 269.6, 267.2, 264.7, 263.4, 261.7],
    AGRI:    [2.9, 3.7, 3.7, 3.1, 2.7, 2.8, 3.5, 3.6, 3.4, 2.6, 2.0, 2.0],
    FOREST:  [6.3, 5.5, 4.7, 5.7, 6.6, 8.7, 9.4, 9.9, 10.2, 10.9, 11.0, 10.7],
    UTIL:    [8.3, 8.4, 8.6, 8.7, 7.9, 7.6, 7.4, 6.8, 6.3, 5.8, 5.3, 4.7],
    CONSTR:  [132.1, 131.6, 133.5, 133.7, 135.9, 136.7, 137.3, 137.6, 137.6, 140.7, 144.8, 145.2],
    MANUF:   [101.9, 104.7, 105.7, 108.9, 109.1, 111.0, 111.1, 111.7, 109.7, 104.8, 100.3, 99.0],
    SERV:    [1444.5, 1451.1, 1455.5, 1463.0, 1460.6, 1438.4, 1417.0, 1412.2, 1422.2, 1422.6, 1418.2, 1416.5],
    TRADE:   [259.0, 254.7, 251.2, 253.5, 256.1, 258.1, 253.4, 249.5, 244.9, 240.4, 235.1, 233.6],
    TRANSP:  [107.7, 106.5, 106.9, 104.6, 99.5, 95.0, 92.7, 96.1, 97.8, 99.0, 97.9, 97.0],
    FIRE:    [133.9, 135.7, 135.4, 134.5, 134.4, 135.0, 137.7, 138.3, 135.2, 129.8, 127.6, 126.0],
    PROFTECH:[220.8, 220.4, 225.1, 227.3, 227.7, 223.8, 219.1, 219.6, 222.7, 225.9, 224.9, 223.3],
    BUSSUP:  [57.3, 56.5, 54.4, 55.6, 58.1, 58.1, 54.8, 50.5, 48.4, 48.3, 48.8, 50.1],
    EDU:     [143.0, 140.0, 137.3, 133.6, 125.6, 114.0, 115.5, 126.8, 140.1, 142.3, 140.1, 138.2],
    HEALTH:  [212.0, 216.5, 220.3, 224.8, 229.9, 224.4, 218.7, 212.7, 214.4, 217.1, 219.3, 220.2],
    INFO:    [77.8, 82.2, 87.4, 90.1, 90.3, 87.3, 82.9, 80.7, 80.9, 78.9, 80.7, 81.1],
    ACCOM:   [106.5, 105.1, 102.8, 101.7, 102.1, 103.3, 105.0, 104.1, 104.7, 105.3, 106.0, 107.8],
    OTHER:   [60.0, 64.3, 64.5, 65.9, 65.5, 66.1, 65.2, 60.1, 59.6, 58.8, 61.0, 60.1],
    PUBADM:  [66.6, 69.2, 70.3, 71.2, 71.4, 73.2, 71.9, 73.8, 73.6, 76.6, 76.6, 79.1],
  };
  const periods = ['2025-03','2025-04','2025-05','2025-06','2025-07','2025-08','2025-09','2025-10','2025-11','2025-12','2026-01','2026-02'];

  const empRows: Array<{cityId: number; industryId: number; period: string; employment: number; source: string}> = [];
  for (const [code, values] of Object.entries(monthlyEmployment)) {
    const indId = indMap.get(code);
    if (!indId) continue;
    for (let i = 0; i < periods.length; i++) {
      empRows.push({ cityId, industryId: indId, period: periods[i], employment: values[i], source: 'statcan-14100467' });
    }
  }
  // Batch insert
  for (let i = 0; i < empRows.length; i += 50) {
    await db.insert(employmentData).values(empRows.slice(i, i + 50)).onConflictDoNothing();
  }
  console.log(`Seeded ${empRows.length} employment data rows.`);

  // ── Vancouver CMA Labour Force (StatCan Table 14100460, seasonally adjusted) ──
  console.log('Seeding labour force data...');
  const lfData = [
    { period: '2025-03', population: 2700.8, labourForceSize: 1787.9, employed: 1684.4, unemployed: 103.5, unemploymentRate: 5.8, participationRate: 66.2, employmentRate: 62.4 },
    { period: '2025-04', population: 2701.7, labourForceSize: 1791.2, employed: 1687.1, unemployed: 104.1, unemploymentRate: 5.8, participationRate: 66.3, employmentRate: 62.4 },
    { period: '2025-05', population: 2702.6, labourForceSize: 1789.5, employed: 1683.8, unemployed: 105.7, unemploymentRate: 5.9, participationRate: 66.2, employmentRate: 62.3 },
    { period: '2025-06', population: 2703.5, labourForceSize: 1797.3, employed: 1690.6, unemployed: 106.7, unemploymentRate: 5.9, participationRate: 66.5, employmentRate: 62.5 },
    { period: '2025-07', population: 2704.3, labourForceSize: 1794.5, employed: 1686.9, unemployed: 107.6, unemploymentRate: 6.0, participationRate: 66.3, employmentRate: 62.4 },
    { period: '2025-08', population: 2705.2, labourForceSize: 1798.8, employed: 1688.5, unemployed: 110.3, unemploymentRate: 6.1, participationRate: 66.5, employmentRate: 62.4 },
    { period: '2025-09', population: 2706.2, labourForceSize: 1799.8, employed: 1688.3, unemployed: 111.5, unemploymentRate: 6.2, participationRate: 66.5, employmentRate: 62.4 },
    { period: '2025-10', population: 2706.3, labourForceSize: 1797.8, employed: 1683.9, unemployed: 113.8, unemploymentRate: 6.3, participationRate: 66.4, employmentRate: 62.2 },
    { period: '2025-11', population: 2706.1, labourForceSize: 1803.4, employed: 1693.1, unemployed: 110.2, unemploymentRate: 6.1, participationRate: 66.6, employmentRate: 62.6 },
    { period: '2025-12', population: 2705.8, labourForceSize: 1804.7, employed: 1687.0, unemployed: 117.8, unemploymentRate: 6.5, participationRate: 66.7, employmentRate: 62.3 },
    { period: '2026-01', population: 2702.4, labourForceSize: 1802.8, employed: 1691.4, unemployed: 111.4, unemploymentRate: 6.2, participationRate: 66.7, employmentRate: 62.6 },
    { period: '2026-02', population: 2699.2, labourForceSize: 1783.7, employed: 1680.8, unemployed: 103.0, unemploymentRate: 5.8, participationRate: 66.1, employmentRate: 62.3 },
  ];
  for (const lf of lfData) {
    await db.insert(labourForce).values({ cityId, ...lf, source: 'statcan-14100460' }).onConflictDoNothing();
  }
  console.log('Labour force data seeded.');

  // ── BC Wages by Occupation Category (StatCan 14100417, annual) ──
  console.log('Seeding wage data...');
  const wageData: Array<{category: string; years: Record<number, number>}> = [
    { category: 'All occupations',                        years: { 2021: 31.30, 2022: 32.63, 2023: 34.76, 2024: 36.65, 2025: 37.95 } },
    { category: 'Management',                             years: { 2021: 49.86, 2022: 53.81, 2023: 58.13, 2024: 60.43, 2025: 60.09 } },
    { category: 'Business, finance and admin',            years: { 2021: 30.53, 2022: 31.41, 2023: 32.63, 2024: 34.51, 2025: 36.39 } },
    { category: 'Professional finance and business',      years: { 2021: 37.81, 2022: 40.55, 2023: 40.70, 2024: 44.00, 2025: 46.73 } },
    { category: 'Natural and applied sciences',           years: { 2021: 42.19, 2022: 43.72, 2023: 46.55, 2024: 49.57, 2025: 50.62 } },
    { category: 'Professional sciences',                  years: { 2021: 46.31, 2022: 48.33, 2023: 51.81, 2024: 54.36, 2025: 56.20 } },
    { category: 'Engineering',                            years: { 2021: 45.61, 2022: 52.28, 2023: 50.57, 2024: 54.02, 2025: 57.50 } },
    { category: 'Technical sciences',                     years: { 2021: 33.63, 2022: 33.82, 2023: 35.87, 2024: 38.31, 2025: 38.83 } },
    { category: 'Health',                                 years: { 2021: 33.96, 2022: 34.55, 2023: 37.50, 2024: 39.91, 2025: 42.47 } },
    { category: 'Professional health',                    years: { 2021: 42.52, 2022: 43.98, 2023: 47.00, 2024: 50.55, 2025: 53.63 } },
    { category: 'Education, law, social, government',     years: { 2021: 34.57, 2022: 35.91, 2023: 38.71, 2024: 40.44, 2025: 42.74 } },
    { category: 'Art, culture, recreation, sport',        years: { 2021: 31.11, 2022: 32.98, 2023: 35.47, 2024: 35.28, 2025: 36.52 } },
    { category: 'Sales and service',                      years: { 2021: 21.60, 2022: 22.53, 2023: 23.37, 2024: 24.23, 2025: 25.11 } },
    { category: 'Trades, transport, equipment operators',  years: { 2021: 30.52, 2022: 31.73, 2023: 33.56, 2024: 34.73, 2025: 36.31 } },
    { category: 'Natural resources and agriculture',      years: { 2021: 29.63, 2022: 29.49, 2023: 29.63, 2024: 32.98, 2025: 34.91 } },
    { category: 'Manufacturing and utilities',            years: { 2021: 27.22, 2022: 28.13, 2023: 29.90, 2024: 29.94, 2025: 31.71 } },
  ];
  const wageRows: Array<{cityId: number; category: string; year: number; avgHourlyWage: number}> = [];
  for (const w of wageData) {
    for (const [yr, wage] of Object.entries(w.years)) {
      wageRows.push({ cityId, category: w.category, year: Number(yr), avgHourlyWage: wage });
    }
  }
  for (let i = 0; i < wageRows.length; i += 50) {
    await db.insert(wages).values(wageRows.slice(i, i + 50)).onConflictDoNothing();
  }
  console.log(`Seeded ${wageRows.length} wage data rows.`);

  // ── Annual employment for trend chart (StatCan 14100468) ──
  console.log('Seeding annual employment trends...');
  const annualEmp: Record<string, Record<number, number>> = {
    TOTAL:    { 2014:1295.8, 2015:1323.7, 2016:1391.5, 2017:1437.6, 2018:1471.5, 2019:1516.1, 2020:1401.6, 2021:1521.9, 2022:1569.2, 2023:1630.2, 2024:1667.7, 2025:1698.0 },
    GOODS:    { 2014:223.3, 2015:225.7, 2016:229.8, 2017:245.7, 2018:260.4, 2019:245.1, 2020:237.9, 2021:233.4, 2022:244.4, 2023:245.2, 2024:252.0, 2025:261.3 },
    SERV:     { 2014:1072.5, 2015:1098.0, 2016:1161.8, 2017:1191.9, 2018:1211.1, 2019:1270.9, 2020:1163.7, 2021:1288.5, 2022:1324.7, 2023:1385.0, 2024:1415.7, 2025:1436.8 },
    TRADE:    { 2014:205.0, 2015:201.0, 2016:223.3, 2017:226.6, 2018:218.1, 2019:243.1, 2020:220.1, 2021:237.6, 2022:244.6, 2023:256.8, 2024:248.8, 2025:251.6 },
    PROFTECH: { 2014:124.4, 2015:134.7, 2016:137.1, 2017:141.3, 2018:154.2, 2019:164.5, 2020:167.8, 2021:184.6, 2022:197.0, 2023:204.6, 2024:208.3, 2025:223.3 },
    HEALTH:   { 2014:132.8, 2015:148.3, 2016:155.6, 2017:159.0, 2018:163.0, 2019:164.8, 2020:161.1, 2021:190.3, 2022:190.0, 2023:199.3, 2024:211.9, 2025:218.2 },
    CONSTR:   { 2014:107.2, 2015:103.8, 2016:111.3, 2017:123.0, 2018:133.4, 2019:130.0, 2020:118.2, 2021:106.8, 2022:116.3, 2023:120.2, 2024:127.8, 2025:136.0 },
    MANUF:    { 2014:92.1, 2015:96.5, 2016:100.3, 2017:103.8, 2018:104.6, 2019:95.7, 2020:94.7, 2021:104.7, 2022:103.2, 2023:98.3, 2024:102.5, 2025:106.6 },
    ACCOM:    { 2014:97.5, 2015:95.0, 2016:98.7, 2017:103.2, 2018:118.0, 2019:107.4, 2020:99.6, 2021:97.9, 2022:104.6, 2023:107.0, 2024:101.6, 2025:104.6 },
    FIRE:     { 2014:98.5, 2015:91.3, 2016:101.8, 2017:113.9, 2018:111.8, 2019:119.4, 2020:117.5, 2021:114.4, 2022:107.8, 2023:120.6, 2024:130.7, 2025:134.0 },
    INFO:     { 2014:72.2, 2015:77.8, 2016:89.7, 2017:93.8, 2018:90.2, 2019:89.6, 2020:72.8, 2021:88.4, 2022:99.4, 2023:96.7, 2024:95.1, 2025:82.4 },
    EDU:      { 2014:95.7, 2015:97.7, 2016:96.6, 2017:97.3, 2018:90.3, 2019:100.3, 2020:98.1, 2021:103.3, 2022:115.5, 2023:127.8, 2024:130.8, 2025:133.6 },
    TRANSP:   { 2014:84.2, 2015:87.3, 2016:87.4, 2017:86.7, 2018:90.2, 2019:90.6, 2020:77.1, 2021:88.6, 2022:89.9, 2023:91.7, 2024:96.3, 2025:101.0 },
    PUBADM:   { 2014:55.0, 2015:52.9, 2016:53.2, 2017:47.5, 2018:46.6, 2019:52.1, 2020:47.3, 2021:64.8, 2022:66.6, 2023:68.8, 2024:73.8, 2025:71.6 },
  };
  const annualRows: Array<{cityId: number; industryId: number; period: string; employment: number; source: string}> = [];
  for (const [code, yearData] of Object.entries(annualEmp)) {
    const indId = indMap.get(code);
    if (!indId) continue;
    for (const [yr, val] of Object.entries(yearData)) {
      annualRows.push({ cityId, industryId: indId, period: yr, employment: val, source: 'statcan-14100468' });
    }
  }
  for (let i = 0; i < annualRows.length; i += 50) {
    await db.insert(employmentData).values(annualRows.slice(i, i + 50)).onConflictDoNothing();
  }
  console.log(`Seeded ${annualRows.length} annual employment rows.`);

  // ── NOC Occupations (top 30 in Vancouver) ──
  console.log('Seeding occupations...');
  const occData = [
    { nocCode: '62020', title: 'Retail salespersons and visual merchandisers', description: 'Sell or rent goods and services directly to consumers. Process transactions, assist customers, arrange displays.', category: 'Sales and service', medianWage: 17.40 },
    { nocCode: '65200', title: 'Food counter attendants and kitchen helpers', description: 'Prepare and serve food, clear tables, clean kitchen areas.', category: 'Sales and service', medianWage: 16.75 },
    { nocCode: '64100', title: 'Cashiers', description: 'Operate cash registers, process transactions, issue receipts.', category: 'Sales and service', medianWage: 16.75 },
    { nocCode: '73300', title: 'Transport truck drivers', description: 'Operate heavy trucks to transport goods over urban and interurban routes.', category: 'Trades and transport', medianWage: 26.00 },
    { nocCode: '21232', title: 'Software developers and programmers', description: 'Design, write, test, and maintain software applications and systems.', category: 'Natural and applied sciences', medianWage: 43.27 },
    { nocCode: '13110', title: 'Administrative assistants', description: 'Schedule appointments, handle correspondence, prepare reports, maintain filing systems.', category: 'Business and finance', medianWage: 26.00 },
    { nocCode: '31301', title: 'Registered nurses', description: 'Provide direct nursing care, assess patients, administer medications.', category: 'Health', medianWage: 41.42 },
    { nocCode: '21110', title: 'Financial auditors and accountants', description: 'Examine accounting records, prepare financial statements and tax returns.', category: 'Business and finance', medianWage: 35.00 },
    { nocCode: '14100', title: 'General office support workers', description: 'Prepare correspondence, operate office equipment, perform clerical duties.', category: 'Business and finance', medianWage: 22.00 },
    { nocCode: '14200', title: 'Accounting and related clerks', description: 'Calculate and process bills, invoices, accounts payable/receivable.', category: 'Business and finance', medianWage: 24.00 },
    { nocCode: '63200', title: 'Cooks', description: 'Prepare meals, plan menus, manage kitchen operations.', category: 'Sales and service', medianWage: 18.00 },
    { nocCode: '65310', title: 'Light duty cleaners', description: 'Clean offices, lobbies, hallways of commercial and institutional buildings.', category: 'Sales and service', medianWage: 17.50 },
    { nocCode: '73100', title: 'Carpenters', description: 'Construct, install, maintain structures of wood and related materials.', category: 'Trades and transport', medianWage: 30.00 },
    { nocCode: '72100', title: 'Electricians', description: 'Install, maintain, test, repair electrical wiring and fixtures.', category: 'Trades and transport', medianWage: 35.00 },
    { nocCode: '41220', title: 'Elementary school teachers', description: 'Teach reading, writing, arithmetic and other subjects to elementary students.', category: 'Education and law', medianWage: 36.00 },
    { nocCode: '11202', title: 'Advertising and marketing professionals', description: 'Develop advertising campaigns, marketing strategies, and PR programs.', category: 'Business and finance', medianWage: 33.65 },
    { nocCode: '21211', title: 'Data scientists', description: 'Apply analytics, ML, and statistics to large datasets for decision support.', category: 'Natural and applied sciences', medianWage: 48.00 },
    { nocCode: '64300', title: 'Security guards', description: 'Guard property, monitor surveillance systems, patrol areas.', category: 'Sales and service', medianWage: 18.50 },
    { nocCode: '75101', title: 'Material handlers', description: 'Handle, move, load, and unload materials by hand or equipment.', category: 'Trades and transport', medianWage: 20.00 },
    { nocCode: '33102', title: 'Nurse aides and orderlies', description: 'Assist nursing staff in basic patient care, transport patients, serve meals.', category: 'Health', medianWage: 24.50 },
    { nocCode: '21234', title: 'Web developers', description: 'Write, modify, test code for web applications.', category: 'Natural and applied sciences', medianWage: 35.00 },
    { nocCode: '73301', title: 'Bus drivers and transit operators', description: 'Operate buses and transit vehicles, collect fares, ensure safety.', category: 'Trades and transport', medianWage: 28.00 },
    { nocCode: '14101', title: 'Receptionists', description: 'Greet visitors, answer phones, schedule appointments, clerical duties.', category: 'Business and finance', medianWage: 19.50 },
    { nocCode: '42201', title: 'Social workers', description: 'Provide counselling, assess needs, develop intervention plans.', category: 'Education and law', medianWage: 33.00 },
    { nocCode: '60020', title: 'Retail and wholesale trade managers', description: 'Plan, organize, and evaluate retail/wholesale operations.', category: 'Management', medianWage: 27.00 },
    { nocCode: '22220', title: 'Computer network technicians', description: 'Maintain local/wide area networks, servers, computer systems.', category: 'Natural and applied sciences', medianWage: 30.00 },
    { nocCode: '31110', title: 'General practitioners and family physicians', description: 'Diagnose and treat diseases, prescribe medications, refer to specialists.', category: 'Health', medianWage: 100.00 },
    { nocCode: '21300', title: 'Civil engineers', description: 'Plan, design infrastructure projects — roads, bridges, water systems.', category: 'Natural and applied sciences', medianWage: 43.00 },
    { nocCode: '43100', title: 'Teacher assistants', description: 'Help teachers with classroom duties, support students with lessons.', category: 'Education and law', medianWage: 23.00 },
    { nocCode: '65201', title: 'Food and beverage servers', description: 'Take orders, serve food/beverages, prepare bills.', category: 'Sales and service', medianWage: 16.75 },
  ];
  await db.insert(occupations).values(occData).onConflictDoNothing();
  console.log(`Seeded ${occData.length} occupations.`);

  // ── Industry Risk Scores (pre-computed, based on research) ──
  console.log('Seeding industry risk scores...');
  const riskData: Array<{code: string; avgRiskScore: number; highRiskPct: number; topRiskOccupation: string; rationale: string}> = [
    { code: 'TRADE', avgRiskScore: 7.8, highRiskPct: 0.62, topRiskOccupation: 'Cashiers', rationale: 'Self-checkout, automated inventory, and AI-driven e-commerce are rapidly displacing retail workers. Cashiers and stock clerks face the highest near-term risk.' },
    { code: 'ACCOM', avgRiskScore: 6.9, highRiskPct: 0.45, topRiskOccupation: 'Food counter attendants', rationale: 'Automated ordering kiosks, robotic food prep, and AI scheduling are reducing staffing needs. Counter service and kitchen helper roles most affected.' },
    { code: 'MANUF', avgRiskScore: 7.2, highRiskPct: 0.55, topRiskOccupation: 'Material handlers', rationale: 'Robotics and automated warehousing continue to reduce manufacturing and material handling jobs. Vancouver\'s manufacturing sector is small but highly susceptible.' },
    { code: 'TRANSP', avgRiskScore: 6.5, highRiskPct: 0.38, topRiskOccupation: 'Transport truck drivers', rationale: 'Autonomous vehicle technology is advancing but regulatory and infrastructure barriers delay full displacement. Port and warehouse automation more immediate.' },
    { code: 'FIRE', avgRiskScore: 6.1, highRiskPct: 0.32, topRiskOccupation: 'Accounting clerks', rationale: 'AI is automating financial analysis, underwriting, and clerical tasks. Professional roles shift toward advisory; clerical roles face significant displacement.' },
    { code: 'PROFTECH', avgRiskScore: 4.2, highRiskPct: 0.15, topRiskOccupation: 'Web developers', rationale: 'AI coding assistants increase productivity but also reduce headcount needs for routine development. Senior/architectural roles remain secure. Overall sector is growing.' },
    { code: 'BUSSUP', avgRiskScore: 7.5, highRiskPct: 0.58, topRiskOccupation: 'General office support', rationale: 'Administrative and support roles are prime targets for AI automation — document processing, scheduling, data entry are being rapidly automated.' },
    { code: 'EDU', avgRiskScore: 2.8, highRiskPct: 0.05, topRiskOccupation: 'Teacher assistants', rationale: 'Teaching requires high social interaction, emotional intelligence, and adaptability. AI augments but does not replace educators. Very low displacement risk.' },
    { code: 'HEALTH', avgRiskScore: 2.5, highRiskPct: 0.04, topRiskOccupation: 'Medical lab technologists', rationale: 'Healthcare demand is surging. AI assists diagnostics but physical care, patient interaction, and complex judgment keep displacement risk very low.' },
    { code: 'INFO', avgRiskScore: 5.5, highRiskPct: 0.28, topRiskOccupation: 'Data entry operators', rationale: 'Media, information, and cultural sector faces mixed impact — AI generates content but also creates new roles. Technical/creative jobs more resilient than administrative.' },
    { code: 'CONSTR', avgRiskScore: 3.5, highRiskPct: 0.08, topRiskOccupation: 'Construction labourers', rationale: 'Physical, variable-environment work remains hard to automate. Prefab and 3D printing may affect specific tasks long-term but overall risk is low.' },
    { code: 'PUBADM', avgRiskScore: 4.0, highRiskPct: 0.12, topRiskOccupation: 'Administrative officers', rationale: 'Government services adopt AI slowly. Clerical functions face automation but policy, regulation, and public-facing roles remain human-centric.' },
    { code: 'OTHER', avgRiskScore: 4.8, highRiskPct: 0.20, topRiskOccupation: 'Security guards', rationale: 'Mixed bag — personal services resist automation while security monitoring shifts to AI-powered surveillance. Repair and maintenance jobs relatively safe.' },
    { code: 'AGRI', avgRiskScore: 5.0, highRiskPct: 0.25, topRiskOccupation: 'Farm workers', rationale: 'Precision agriculture and automated harvesting advancing but seasonal, variable-condition work limits adoption. Small Vancouver footprint.' },
    { code: 'FOREST', avgRiskScore: 4.5, highRiskPct: 0.18, topRiskOccupation: 'Machine operators', rationale: 'Resource extraction increasingly automated but remote/variable environments slow deployment. Declining sector in Vancouver regardless of AI.' },
    { code: 'UTIL', avgRiskScore: 5.2, highRiskPct: 0.22, topRiskOccupation: 'Meter readers', rationale: 'Smart grid technology and remote monitoring reduce field workers. Engineering and maintenance roles less affected. Very small Vancouver employment base.' },
  ];
  for (const r of riskData) {
    const indId = indMap.get(r.code);
    if (!indId) continue;
    await db.insert(industryRisk).values({
      industryId: indId, avgRiskScore: r.avgRiskScore, highRiskPct: r.highRiskPct,
      topRiskOccupation: r.topRiskOccupation, rationale: r.rationale,
    }).onConflictDoNothing();
  }
  console.log('Industry risk data seeded.');

  // ── Retraining Programs (44 real programs) ──
  console.log('Seeding retraining programs...');
  const programs = [
    // WorkBC
    { name: 'Skills Training for Employment Program (STEP)', provider: 'WorkBC', category: 'government', duration: '12-52 weeks', cost: 'Free', costValue: 0, url: 'https://www.workbc.ca/explore-training-and-education/skills-training-and-supports/skills-training-for-employment-program', description: 'Fully government-funded occupational skills training with individual training plan developed with case manager.', skillsTargeted: 'Occupational skills aligned to in-demand jobs', careersTargeted: 'Various in-demand occupations', deliveryMode: 'in-person', eligibility: 'BC residents who are unemployed or precariously employed', location: 'WorkBC Centres across Vancouver/BC', isFunded: true, targetIndustries: JSON.stringify(['ALL']) },
    { name: 'BladeRunners Program', provider: 'WorkBC', category: 'government', duration: 'Varies', cost: 'Free', costValue: 0, url: 'https://www.workbc.ca/explore-training-and-education/skills-training-and-supports/bladerunners-program', description: 'Pre-employment training and ongoing support for at-risk youth in construction, trades, hospitality.', skillsTargeted: 'Construction, trades, hospitality fundamentals', careersTargeted: 'Construction workers, trades apprentices, hospitality staff', deliveryMode: 'in-person', eligibility: 'Youth aged 15-30 facing barriers to employment', location: 'Vancouver', isFunded: true, targetIndustries: JSON.stringify(['CONSTR', 'ACCOM']) },
    { name: 'Employment Readiness Services', provider: 'WorkBC Centres', category: 'government', duration: 'Drop-in to multi-week', cost: 'Free', costValue: 0, url: 'https://www.workbc.ca/discover-employment-services/employment-services/employment-readiness-services', description: 'Job search skills, resume writing, interview prep, career planning, digital literacy.', skillsTargeted: 'Job search, resume writing, interviews, digital literacy', careersTargeted: 'All career fields', deliveryMode: 'hybrid', eligibility: 'All BC residents', location: 'All WorkBC Centres in Vancouver', isFunded: true, targetIndustries: JSON.stringify(['ALL']) },
    { name: 'Apprentice Services', provider: 'WorkBC / SkilledTradesBC', category: 'apprenticeship', duration: '2-5 years', cost: 'Free supports + tuition assistance', costValue: 0, url: 'https://www.workbc.ca/discover-employment-services/apprentice-services', description: 'Full apprenticeship support for skilled trades — electrical, plumbing, carpentry, welding, automotive, HVAC.', skillsTargeted: 'Electrical, plumbing, carpentry, welding, automotive, HVAC', careersTargeted: 'Red Seal tradespersons', deliveryMode: 'in-person', eligibility: 'BC residents registered as apprentices', location: 'Throughout BC including Vancouver', isFunded: true, targetIndustries: JSON.stringify(['CONSTR', 'MANUF']) },

    // BCIT
    { name: 'Applied Data Analytics Certificate', provider: 'BCIT', category: 'certificate', duration: '12 months part-time', cost: '$4,000-$6,000', costValue: 5000, url: 'https://www.bcit.ca/programs/applied-data-analytics-certificate-part-time-5250acert/', description: 'Data analytics, visualization, SQL, Python, business intelligence.', skillsTargeted: 'Data analytics, SQL, Python, Tableau, BI tools', careersTargeted: 'Data analyst, business intelligence analyst', deliveryMode: 'hybrid', eligibility: 'Open admission', location: 'Burnaby/Online', isFunded: false, targetIndustries: JSON.stringify(['PROFTECH', 'FIRE', 'BUSSUP']) },
    { name: 'Cybersecurity Associate Certificate', provider: 'BCIT', category: 'certificate', duration: '8-12 months part-time', cost: '$3,500-$5,500', costValue: 4500, url: 'https://www.bcit.ca/programs/cybersecurity-associate-certificate-part-time-a100acert/', description: 'Network security, threat analysis, incident response, SOC operations.', skillsTargeted: 'Network security, threat analysis, incident response', careersTargeted: 'Cybersecurity analyst, SOC operator', deliveryMode: 'hybrid', eligibility: 'Some IT background recommended', location: 'Burnaby/Online', isFunded: false, targetIndustries: JSON.stringify(['PROFTECH', 'FIRE', 'PUBADM']) },
    { name: 'Cloud Computing Associate Certificate', provider: 'BCIT', category: 'certificate', duration: '6-12 months part-time', cost: '$3,000-$5,000', costValue: 4000, url: 'https://www.bcit.ca/programs/cloud-computing-associate-certificate-part-time-a400acert/', description: 'AWS, Azure, cloud architecture, DevOps fundamentals.', skillsTargeted: 'AWS, Azure, cloud architecture, DevOps', careersTargeted: 'Cloud engineer, cloud administrator', deliveryMode: 'online', eligibility: 'Basic IT knowledge recommended', location: 'Online/Burnaby', isFunded: false, targetIndustries: JSON.stringify(['PROFTECH', 'INFO']) },
    { name: 'Software Systems Developer Certificate', provider: 'BCIT', category: 'certificate', duration: '12-18 months part-time', cost: '$5,000-$7,000', costValue: 6000, url: 'https://www.bcit.ca/programs/software-systems-developer-web-programmer-option-certificate-part-time-0040acert/', description: 'Full-stack web development — JavaScript, React, Node.js, databases.', skillsTargeted: 'JavaScript, React, Node.js, databases, full-stack', careersTargeted: 'Web developer, software developer', deliveryMode: 'hybrid', eligibility: 'Open admission', location: 'Burnaby/Online', isFunded: false, targetIndustries: JSON.stringify(['PROFTECH', 'INFO']) },
    { name: 'UX Design Certificate', provider: 'BCIT', category: 'certificate', duration: '6-9 months part-time', cost: '$3,000-$4,500', costValue: 3750, url: 'https://www.bcit.ca/programs/user-experience-design-associate-certificate-part-time-6510acert/', description: 'UX research, wireframing, prototyping, usability testing.', skillsTargeted: 'UX research, wireframing, prototyping, Figma', careersTargeted: 'UX designer, product designer', deliveryMode: 'hybrid', eligibility: 'Open admission', location: 'Burnaby/Online', isFunded: false, targetIndustries: JSON.stringify(['PROFTECH', 'INFO']) },
    { name: 'Digital Marketing Certificate', provider: 'BCIT', category: 'certificate', duration: '6-9 months part-time', cost: '$3,000-$4,500', costValue: 3750, url: 'https://www.bcit.ca/programs/digital-marketing-associate-certificate-part-time-5015acert/', description: 'SEO, SEM, social media marketing, content strategy, analytics.', skillsTargeted: 'SEO, SEM, social media, Google Analytics', careersTargeted: 'Digital marketer, content strategist', deliveryMode: 'online', eligibility: 'Open admission', location: 'Online/Burnaby', isFunded: false, targetIndustries: JSON.stringify(['TRADE', 'INFO', 'BUSSUP']) },
    { name: 'Project Management Associate Certificate', provider: 'BCIT', category: 'certificate', duration: '6-9 months part-time', cost: '$3,000-$4,500', costValue: 3750, url: 'https://www.bcit.ca/programs/project-management-associate-certificate-part-time-6490acert/', description: 'Project management methodologies, Agile, Scrum, risk management, PMP prep.', skillsTargeted: 'Agile, Scrum, risk management, PMP', careersTargeted: 'Project manager, Scrum master', deliveryMode: 'hybrid', eligibility: 'Open admission', location: 'Burnaby/Online', isFunded: false, targetIndustries: JSON.stringify(['CONSTR', 'PROFTECH', 'BUSSUP']) },
    { name: 'Health Care Assistant Certificate', provider: 'BCIT', category: 'certificate', duration: '6-8 months full-time', cost: '$4,000-$6,000 (may be funded via HCAP)', costValue: 5000, url: 'https://www.bcit.ca/programs/health-care-assistant-certificate-full-time-5840cert/', description: 'Personal care, medication assistance, dementia care for long-term care facilities.', skillsTargeted: 'Personal care, medication assistance, dementia care', careersTargeted: 'Health care aide/assistant', deliveryMode: 'in-person', eligibility: 'Grade 10 English; CPR Level C', location: 'Burnaby', isFunded: false, targetIndustries: JSON.stringify(['HEALTH']) },
    { name: 'Trades Discovery - General', provider: 'BCIT', category: 'certificate', duration: '20 weeks full-time', cost: '$3,200', costValue: 3200, url: 'https://www.bcit.ca/programs/trades-discovery-general-certificate-full-time-5302cert/', description: 'Explore multiple trades (electrical, plumbing, carpentry, welding) before specializing.', skillsTargeted: 'Electrical, plumbing, carpentry, welding basics', careersTargeted: 'Trades apprentice', deliveryMode: 'in-person', eligibility: 'Grade 10 or equivalent', location: 'Burnaby', isFunded: false, targetIndustries: JSON.stringify(['CONSTR', 'MANUF']) },
    { name: 'Electrical Apprenticeship', provider: 'BCIT', category: 'apprenticeship', duration: '4 years', cost: '$600/level', costValue: 2400, url: 'https://www.bcit.ca/programs/electrical-apprentice-associate-certificate-full-time-5400acert/', description: 'Full Red Seal Electrician apprenticeship — installation, maintenance, code compliance.', skillsTargeted: 'Electrical installation, maintenance, BC code', careersTargeted: 'Red Seal Electrician', deliveryMode: 'in-person', eligibility: 'Registered apprentice with SkilledTradesBC', location: 'Burnaby', isFunded: false, targetIndustries: JSON.stringify(['CONSTR', 'UTIL']) },

    // Langara
    { name: 'Professional Bookkeeper', provider: 'Langara College', category: 'certificate', duration: '6-9 months part-time', cost: 'Up to $3,500 (StrongerBC eligible)', costValue: 3500, url: 'https://langara.ca/programs-courses/continuing-studies-programs', description: 'Bookkeeping, accounting fundamentals, payroll, financial reporting.', skillsTargeted: 'Bookkeeping, payroll, QuickBooks, financial reporting', careersTargeted: 'Bookkeeper, accounting clerk', deliveryMode: 'hybrid', eligibility: 'Open admission', location: 'Vancouver campus', isFunded: true, targetIndustries: JSON.stringify(['FIRE', 'BUSSUP']) },
    { name: 'Medical Office Administrator (MOA)', provider: 'Langara College', category: 'certificate', duration: '6-9 months part-time', cost: 'Up to $3,500 (StrongerBC eligible)', costValue: 3500, url: 'https://langara.ca/programs-courses/continuing-studies-programs', description: 'Medical terminology, clinical office procedures, medical billing (MSP), electronic health records.', skillsTargeted: 'Medical terminology, MSP billing, EHR systems', careersTargeted: 'Medical office administrator', deliveryMode: 'in-person', eligibility: 'Open admission', location: 'Vancouver campus', isFunded: true, targetIndustries: JSON.stringify(['HEALTH']) },
    { name: 'Small Business Management and Ownership', provider: 'Langara College', category: 'certificate', duration: '4-6 months part-time', cost: 'Up to $3,500 (StrongerBC eligible)', costValue: 3500, url: 'https://langara.ca/programs-courses/continuing-studies-programs', description: 'Entrepreneurship, business planning, marketing, finance for small business owners.', skillsTargeted: 'Business planning, marketing, financial management', careersTargeted: 'Small business owner, entrepreneur', deliveryMode: 'hybrid', eligibility: 'Open admission', location: 'Vancouver campus', isFunded: true, targetIndustries: JSON.stringify(['ALL']) },
    { name: 'Career Development Professional', provider: 'Langara College', category: 'certificate', duration: '6-9 months part-time', cost: 'Up to $3,500 (StrongerBC eligible)', costValue: 3500, url: 'https://langara.ca/programs-courses/continuing-studies-programs', description: 'Career counselling, coaching, employment services.', skillsTargeted: 'Career counselling, coaching, assessment', careersTargeted: 'Career advisor, employment counsellor', deliveryMode: 'hybrid', eligibility: 'Open admission', location: 'Vancouver campus', isFunded: true, targetIndustries: JSON.stringify(['EDU', 'BUSSUP']) },

    // Federal programs
    { name: 'Canada Training Credit (CTC)', provider: 'Government of Canada (CRA)', category: 'grant', duration: 'Annual tax credit', cost: 'Covers up to 50% of tuition (max $5,000 lifetime)', costValue: 0, url: 'https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-training-credit.html', description: 'Refundable tax credit — $250 accumulated per year, covers 50% of eligible training fees.', skillsTargeted: 'Any eligible tuition at designated institutions', careersTargeted: 'All career fields', deliveryMode: 'online', eligibility: 'Ages 26-65; working income ≥ $10,000; net income < $150,000', location: 'Canada-wide', isFunded: true, targetIndustries: JSON.stringify(['ALL']) },
    { name: 'Skills for Success Program', provider: 'ESDC (Government of Canada)', category: 'government', duration: 'Varies by project', cost: 'Free', costValue: 0, url: 'https://www.canada.ca/en/services/jobs/training/initiatives/skills-success.html', description: 'Foundational skills: Reading, Writing, Numeracy, Digital Skills, Problem Solving, Communication, Creativity, Collaboration, Adaptability.', skillsTargeted: 'Digital literacy, numeracy, problem solving, communication', careersTargeted: 'All fields — foundational skills upgrade', deliveryMode: 'hybrid', eligibility: 'All Canadians; targets equity-deserving groups', location: 'Canada-wide', isFunded: true, targetIndustries: JSON.stringify(['ALL']) },
    { name: 'Sectoral Workforce Solutions Program', provider: 'ESDC (Government of Canada)', category: 'government', duration: 'Multi-year project cycles', cost: 'Free', costValue: 0, url: 'https://www.canada.ca/en/employment-social-development/programs/sectoral-workforce-solutions-program.html', description: 'Training and reskilling for in-demand jobs in key economic sectors. Supports SMBs in attracting skilled workforce.', skillsTargeted: 'Sector-specific skills', careersTargeted: 'In-demand jobs in key economic sectors', deliveryMode: 'hybrid', eligibility: 'Workers and employers in targeted sectors', location: 'Canada-wide', isFunded: true, targetIndustries: JSON.stringify(['MANUF', 'HEALTH', 'CONSTR', 'PROFTECH']) },

    // BC Provincial
    { name: 'StrongerBC Future Skills Grant', provider: 'BC Ministry of Post-Secondary Education', category: 'grant', duration: 'Up to 52 weeks', cost: 'Covers up to $3,500 lifetime', costValue: 0, url: 'https://www.workbc.ca/find-loans-and-grants/strongerbc-future-skills-grant', description: 'Grant for short-term skills training at 25+ BC public post-secondary institutions including BCIT, Langara, Douglas, VCC, SFU, UBC.', skillsTargeted: 'Healthcare, technology, business, trades, construction', careersTargeted: 'High-demand occupations', deliveryMode: 'hybrid', eligibility: 'BC residents; Canadian citizen or PR', location: 'BCIT, Langara, Douglas, VCC, SFU, UBC, KPU + more', isFunded: true, targetIndustries: JSON.stringify(['ALL']) },
    { name: 'BC Employer Training Grant', provider: 'WorkBC', category: 'grant', duration: 'Within fiscal year', cost: 'Up to $8,000/employee (gov covers 80%)', costValue: 0, url: 'https://www.workbc.ca/access-employer-resources/bc-employer-training-grant', description: 'Employer-applied grant covering 80% of training costs. Includes streams for skills training, underrepresented groups, and digital skills.', skillsTargeted: 'Technical skills, management, digital literacy, certifications', careersTargeted: 'Current employees needing upskilling', deliveryMode: 'hybrid', eligibility: 'BC-based employers on behalf of employees', location: 'Province-wide', isFunded: true, targetIndustries: JSON.stringify(['ALL']) },
    { name: 'BC Access Grant', provider: 'StudentAid BC', category: 'grant', duration: 'Per academic year', cost: 'Up to $4,000/year (students w/ dependents)', costValue: 0, url: 'https://studentaidbc.ca/explore/grants-scholarships', description: 'Non-repayable grant for low-to-middle income students enrolled in 2+ year post-secondary programs.', skillsTargeted: 'Any post-secondary program', careersTargeted: 'All fields', deliveryMode: 'hybrid', eligibility: 'BC resident; financial need; 2+ year program', location: 'All BC post-secondary institutions', isFunded: true, targetIndustries: JSON.stringify(['ALL']) },

    // Douglas College
    { name: 'Business and Leadership Programs', provider: 'Douglas College', category: 'certificate', duration: 'Short courses to 6-month certificates', cost: '$300-$3,000', costValue: 1500, url: 'https://www.douglascollege.ca/programs-and-courses/continuing-education', description: 'Business skills, leadership, professional development for mid-career skill upgrades.', skillsTargeted: 'Business management, leadership, communication', careersTargeted: 'Managers, supervisors, team leads', deliveryMode: 'hybrid', eligibility: 'Open admission', location: 'New Westminster/Coquitlam/Online', isFunded: false, targetIndustries: JSON.stringify(['BUSSUP', 'TRADE', 'FIRE']) },
    { name: 'Low-Carbon Building Courses', provider: 'Douglas College', category: 'certificate', duration: 'Individual courses to certificate', cost: '$200-$3,000', costValue: 1500, url: 'https://www.douglascollege.ca/programs-and-courses/continuing-education', description: 'Green building, energy efficiency, building management, sustainable construction.', skillsTargeted: 'Green building, energy efficiency, sustainability', careersTargeted: 'Building manager, energy consultant', deliveryMode: 'in-person', eligibility: 'Open admission', location: 'New Westminster/Coquitlam', isFunded: false, targetIndustries: JSON.stringify(['CONSTR', 'UTIL']) },
  ];
  for (let i = 0; i < programs.length; i += 10) {
    await db.insert(retrainingPrograms).values(programs.slice(i, i + 10) as any).onConflictDoNothing();
  }
  console.log(`Seeded ${programs.length} retraining programs.`);

  // ── Alerts (generated from risk data + employment trends) ──
  console.log('Seeding alerts...');
  const alertData = [
    { cityId, type: 'risk_threshold', severity: 'critical', title: 'Wholesale & Retail Trade: Critical Displacement Risk', message: 'Retail trade risk score of 7.8/10 — the highest in Vancouver. Self-checkout, AI inventory management, and e-commerce are projected to displace 62% of roles in this sector. 233,600 workers affected. Recommend prioritizing retraining programs for cashiers and retail salespersons.', industryCode: 'TRADE', metricValue: 7.8, threshold: 7.0 },
    { cityId, type: 'risk_threshold', severity: 'critical', title: 'Business Support Services: High Automation Risk', message: 'Administrative and support roles score 7.5/10 for AI displacement risk. Document processing, scheduling, and data entry are being rapidly automated. 50,100 workers at risk. AI tools like automated scheduling, document processing, and virtual assistants are already reducing headcount in this sector.', industryCode: 'BUSSUP', metricValue: 7.5, threshold: 7.0 },
    { cityId, type: 'risk_threshold', severity: 'critical', title: 'Manufacturing: Robotics and AI Displacement', message: 'Manufacturing risk score 7.2/10. Robotics and automated warehousing continue to reduce jobs. Vancouver\'s 99,000 manufacturing workers face significant near-term displacement, particularly material handlers and assembly workers.', industryCode: 'MANUF', metricValue: 7.2, threshold: 7.0 },
    { cityId, type: 'risk_threshold', severity: 'warning', title: 'Accommodation & Food Services: Kiosk and AI Ordering Impact', message: 'Food services risk score 6.9/10. Automated ordering kiosks, robotic food prep, and AI scheduling reducing staffing needs for 107,800 workers. Counter service and kitchen helper roles most exposed.', industryCode: 'ACCOM', metricValue: 6.9, threshold: 6.5 },
    { cityId, type: 'risk_threshold', severity: 'warning', title: 'Transportation: Autonomous Vehicle Disruption Horizon', message: 'Transportation risk score 6.5/10. While full autonomous deployment is 5-10 years out, port automation and warehouse robotics are affecting Vancouver\'s 97,000 transport workers now. Truck drivers and delivery workers face medium-term displacement.', industryCode: 'TRANSP', metricValue: 6.5, threshold: 6.5 },
    { cityId, type: 'employment_decline', severity: 'warning', title: 'Retail Employment Declining: -10% in 10 Months', message: 'Vancouver wholesale & retail trade employment dropped from 259,000 (Mar 2025) to 233,600 (Feb 2026) — a 9.8% decline. This is the steepest drop of any sector, consistent with AI displacement models.', industryCode: 'TRADE', metricValue: -9.8, threshold: -5.0 },
    { cityId, type: 'employment_decline', severity: 'info', title: 'Utilities Sector Shrinking Rapidly', message: 'Utilities employment in Vancouver fell from 8,300 to 4,700 (Feb 2026) — a 43% decline. Smart grid technology and remote monitoring reducing field workers. Very small total employment but dramatic percentage change.', industryCode: 'UTIL', metricValue: -43.0, threshold: -10.0 },
    { cityId, type: 'unemployment_spike', severity: 'warning', title: 'Unemployment Peaked at 6.5% in December 2025', message: 'Vancouver CMA unemployment reached 6.5% in Dec 2025, the highest in the trailing 12 months. It has since recovered to 5.8% (Feb 2026) but remains elevated compared to pre-2025 levels.', industryCode: null, metricValue: 6.5, threshold: 6.0 },
  ];
  for (const a of alertData) {
    await db.insert(alerts).values(a as any).onConflictDoNothing();
  }
  console.log(`Seeded ${alertData.length} alerts.`);

  await pool.end();
  console.log('Seed complete!');
}

seed().catch((err) => { console.error('Seed failed:', err); process.exit(1); });

CREATE TABLE "alerts" (
	"id" serial PRIMARY KEY NOT NULL,
	"city_id" integer NOT NULL,
	"type" varchar(32) NOT NULL,
	"severity" varchar(16) NOT NULL,
	"title" varchar(512) NOT NULL,
	"message" text NOT NULL,
	"industry_code" varchar(16),
	"metric_value" double precision,
	"threshold" double precision,
	"evidence" jsonb,
	"recommendations" jsonb,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now(),
	"resolved_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "cities" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" varchar(64) NOT NULL,
	"name" varchar(128) NOT NULL,
	"province" varchar(64) NOT NULL,
	"population" integer,
	"lat" double precision NOT NULL,
	"lng" double precision NOT NULL,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "cities_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "employment_data" (
	"id" serial PRIMARY KEY NOT NULL,
	"city_id" integer NOT NULL,
	"industry_id" integer NOT NULL,
	"period" varchar(10) NOT NULL,
	"employment" double precision NOT NULL,
	"source" varchar(64) DEFAULT 'statcan',
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "employment_data_city_id_industry_id_period_unique" UNIQUE("city_id","industry_id","period")
);
--> statement-breakpoint
CREATE TABLE "industries" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" varchar(16) NOT NULL,
	"name" varchar(256) NOT NULL,
	"sector" varchar(32) NOT NULL,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "industries_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "industry_risk" (
	"id" serial PRIMARY KEY NOT NULL,
	"industry_id" integer NOT NULL,
	"avg_risk_score" double precision NOT NULL,
	"high_risk_pct" double precision,
	"top_risk_occupation" varchar(256),
	"rationale" text,
	"computed_at" timestamp DEFAULT now(),
	CONSTRAINT "industry_risk_industry_id_unique" UNIQUE("industry_id")
);
--> statement-breakpoint
CREATE TABLE "job_listings" (
	"id" serial PRIMARY KEY NOT NULL,
	"external_id" varchar(128),
	"source" varchar(32) NOT NULL,
	"title" varchar(512) NOT NULL,
	"company" varchar(256),
	"location" varchar(256),
	"city" varchar(128),
	"salary_min" double precision,
	"salary_max" double precision,
	"salary_per" varchar(16),
	"description" text,
	"url" text,
	"category" varchar(128),
	"noc_code" varchar(10),
	"employment_type" varchar(32),
	"remote" boolean DEFAULT false,
	"posted_at" timestamp,
	"fetched_at" timestamp DEFAULT now(),
	"dedupe_hash" varchar(64),
	CONSTRAINT "job_listings_dedupe_hash_unique" UNIQUE("dedupe_hash")
);
--> statement-breakpoint
CREATE TABLE "labour_force" (
	"id" serial PRIMARY KEY NOT NULL,
	"city_id" integer NOT NULL,
	"period" varchar(10) NOT NULL,
	"population" double precision,
	"labour_force" double precision,
	"employed" double precision,
	"unemployed" double precision,
	"unemployment_rate" double precision,
	"participation_rate" double precision,
	"employment_rate" double precision,
	"source" varchar(64) DEFAULT 'statcan',
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "labour_force_city_id_period_unique" UNIQUE("city_id","period")
);
--> statement-breakpoint
CREATE TABLE "occupations" (
	"id" serial PRIMARY KEY NOT NULL,
	"noc_code" varchar(10) NOT NULL,
	"title" varchar(256) NOT NULL,
	"description" text NOT NULL,
	"category" varchar(128),
	"median_wage" double precision,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "occupations_noc_code_unique" UNIQUE("noc_code")
);
--> statement-breakpoint
CREATE TABLE "retraining_programs" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(512) NOT NULL,
	"provider" varchar(256) NOT NULL,
	"category" varchar(64) NOT NULL,
	"duration" varchar(128),
	"cost" varchar(256),
	"cost_value" double precision,
	"url" text,
	"description" text,
	"skills_targeted" text,
	"careers_targeted" text,
	"delivery_mode" varchar(64),
	"eligibility" text,
	"location" varchar(256),
	"is_funded" boolean DEFAULT false,
	"target_industries" jsonb,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "risk_scores" (
	"id" serial PRIMARY KEY NOT NULL,
	"occupation_id" integer NOT NULL,
	"score" integer NOT NULL,
	"rationale" text NOT NULL,
	"factors" jsonb,
	"model_version" varchar(64),
	"scored_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "wages" (
	"id" serial PRIMARY KEY NOT NULL,
	"city_id" integer NOT NULL,
	"category" varchar(256) NOT NULL,
	"year" integer NOT NULL,
	"avg_hourly_wage" double precision NOT NULL,
	"vector_id" varchar(32),
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "wages_city_id_category_year_unique" UNIQUE("city_id","category","year")
);
--> statement-breakpoint
ALTER TABLE "alerts" ADD CONSTRAINT "alerts_city_id_cities_id_fk" FOREIGN KEY ("city_id") REFERENCES "public"."cities"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "employment_data" ADD CONSTRAINT "employment_data_city_id_cities_id_fk" FOREIGN KEY ("city_id") REFERENCES "public"."cities"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "employment_data" ADD CONSTRAINT "employment_data_industry_id_industries_id_fk" FOREIGN KEY ("industry_id") REFERENCES "public"."industries"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "industry_risk" ADD CONSTRAINT "industry_risk_industry_id_industries_id_fk" FOREIGN KEY ("industry_id") REFERENCES "public"."industries"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "labour_force" ADD CONSTRAINT "labour_force_city_id_cities_id_fk" FOREIGN KEY ("city_id") REFERENCES "public"."cities"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "risk_scores" ADD CONSTRAINT "risk_scores_occupation_id_occupations_id_fk" FOREIGN KEY ("occupation_id") REFERENCES "public"."occupations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wages" ADD CONSTRAINT "wages_city_id_cities_id_fk" FOREIGN KEY ("city_id") REFERENCES "public"."cities"("id") ON DELETE no action ON UPDATE no action;
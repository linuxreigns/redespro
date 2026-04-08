-- FASE 9: Subscription Plans Tables
-- Run this to create the new tables for subscription management

-- Create subscriptions table (new SaaS subscription tracking)
CREATE TABLE IF NOT EXISTS subscriptions (
  id varchar PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id varchar NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  
  -- Current plan
  plan varchar(20) NOT NULL DEFAULT 'emprende', -- emprende, crece, domina
  
  -- Subscription status
  status varchar(20) NOT NULL DEFAULT 'active', -- active, cancelled, expired, past_due
  
  -- Billing period
  billing_cycle varchar(20) NOT NULL DEFAULT 'monthly', -- monthly, annual
  current_period_start timestamp NOT NULL DEFAULT now(),
  current_period_end timestamp NOT NULL,
  
  -- WooCommerce integration
  woo_subscription_id varchar,
  woo_product_id varchar,
  
  -- Usage tracking
  usage jsonb,
  
  -- Metadata
  cancelled_at timestamp,
  cancel_reason text,
  ended_at timestamp,
  
  -- Timestamps
  created_at timestamp DEFAULT now(),
  updated_at timestamp DEFAULT now()
);

-- Create indexes for subscriptions
CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_plan ON subscriptions(plan);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON subscriptions(status);
CREATE INDEX IF NOT EXISTS idx_subscriptions_period_end ON subscriptions(current_period_end);

-- Create plan_limits table (seed data for plan features)
CREATE TABLE IF NOT EXISTS plan_limits (
  id varchar PRIMARY KEY DEFAULT gen_random_uuid(),
  plan varchar(20) NOT NULL UNIQUE, -- emprende, crece, domina
  
  -- Quantitative limits
  max_brands integer, -- null = unlimited
  max_users integer,
  max_social_accounts integer,
  max_posts_per_month integer,
  max_schedule_days integer,
  ai_captions_per_month integer,
  ai_images_per_month integer,
  library_files integer,
  
  -- Boolean features (JSON for flexibility)
  features jsonb,
  
  -- Pricing
  pricing jsonb,
  
  -- Metadata
  display_name varchar(50),
  description text,
  tagline varchar(100),
  badge varchar(50),
  recommended boolean DEFAULT false,
  
  -- Timestamps
  created_at timestamp DEFAULT now(),
  updated_at timestamp DEFAULT now()
);

-- Create index for plan_limits
CREATE INDEX IF NOT EXISTS idx_plan_limits_plan ON plan_limits(plan);

-- Seed plan_limits data
INSERT INTO plan_limits (plan, max_brands, max_users, max_social_accounts, max_posts_per_month, 
                          max_schedule_days, ai_captions_per_month, ai_images_per_month, 
                          library_files, features, pricing, display_name, description, tagline, badge, recommended)
VALUES 
  (
    'emprende',
    1, 1, 2, 30, 7, 20, 5, 100,
    '{"multi_brand":false,"multi_user":false,"multi_account":false,"ai_captions":true,"ai_images":true,"ai_hashtags":true,"ai_assistant":false,"ai_image_analysis":false,"calendar_view":"weekly","content_library":true,"advanced_scheduling":false,"basic_reports":true,"advanced_reports":false,"comparative_reports":false,"white_label_reports":false,"benchmark":false,"team_management":false,"advanced_roles":false,"audit_log":false,"api_access":false,"webhooks":false,"custom_integrations":false,"email_support":true,"chat_support":false,"slack_support":false,"priority_support":false,"dedicated_manager":false}'::jsonb,
    '{"monthly":25,"annual":250,"currency":"USD","trialDays":14,"savingsAnnual":2,"savingsPercentage":17}'::jsonb,
    'Emprende',
    'Todo lo que necesitas para empezar',
    'Perfecto para emprendedores individuales',
    NULL,
    false
  ),
  (
    'crece',
    3, 3, 6, 120, 30, 100, 30, 1000,
    '{"multi_brand":true,"multi_user":true,"multi_account":true,"ai_captions":true,"ai_images":true,"ai_hashtags":true,"ai_assistant":"basic","ai_image_analysis":false,"calendar_view":"monthly","content_library":true,"advanced_scheduling":true,"basic_reports":true,"advanced_reports":true,"comparative_reports":true,"white_label_reports":false,"benchmark":false,"team_management":true,"advanced_roles":false,"audit_log":false,"api_access":false,"webhooks":false,"custom_integrations":false,"email_support":true,"chat_support":true,"slack_support":false,"priority_support":false,"dedicated_manager":false}'::jsonb,
    '{"monthly":50,"annual":500,"currency":"USD","trialDays":14,"savingsAnnual":2,"savingsPercentage":17}'::jsonb,
    'Crece',
    'El plan de los negocios que van en serio',
    'El favorito de los negocios que crecen',
    'MÁS POPULAR',
    true
  ),
  (
    'domina',
    NULL, 10, 20, NULL, 90, NULL, 100, 10000,
    '{"multi_brand":true,"multi_user":true,"multi_account":true,"ai_captions":true,"ai_images":true,"ai_hashtags":true,"ai_assistant":"full","ai_image_analysis":true,"calendar_view":"quarterly","content_library":true,"advanced_scheduling":true,"basic_reports":true,"advanced_reports":true,"comparative_reports":true,"white_label_reports":true,"benchmark":true,"team_management":true,"advanced_roles":true,"audit_log":true,"api_access":true,"webhooks":true,"custom_integrations":true,"email_support":true,"chat_support":true,"slack_support":true,"priority_support":true,"dedicated_manager":true}'::jsonb,
    '{"monthly":100,"annual":1000,"currency":"USD","trialDays":14,"savingsAnnual":2,"savingsPercentage":17}'::jsonb,
    'Domina',
    'Sin límites. Sin compromisos. Domina tu industria.',
    'Para quienes quieren ser los mejores',
    NULL,
    false
  )
ON CONFLICT (plan) DO UPDATE SET
  max_brands = EXCLUDED.max_brands,
  max_users = EXCLUDED.max_users,
  max_social_accounts = EXCLUDED.max_social_accounts,
  max_posts_per_month = EXCLUDED.max_posts_per_month,
  max_schedule_days = EXCLUDED.max_schedule_days,
  ai_captions_per_month = EXCLUDED.ai_captions_per_month,
  ai_images_per_month = EXCLUDED.ai_images_per_month,
  library_files = EXCLUDED.library_files,
  features = EXCLUDED.features,
  pricing = EXCLUDED.pricing,
  display_name = EXCLUDED.display_name,
  description = EXCLUDED.description,
  tagline = EXCLUDED.tagline,
  badge = EXCLUDED.badge,
  recommended = EXCLUDED.recommended,
  updated_at = now();

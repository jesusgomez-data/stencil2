-- ============================================================================
-- STENCIL2 — Migración 003: Dashboard de Administración, Seguimiento y Correos
-- ============================================================================

-- 1. Ampliar tabla orders con campos de seguimiento de envío
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS carrier text,
  ADD COLUMN IF NOT EXISTS tracking_url text,
  ADD COLUMN IF NOT EXISTS shipped_at timestamptz,
  ADD COLUMN IF NOT EXISTS delivered_at timestamptz;

-- 2. Tabla de historial de correos enviados desde el dashboard
CREATE TABLE IF NOT EXISTS public.admin_email_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject text NOT NULL,
  eyebrow text,
  title text NOT NULL,
  body_text text NOT NULL,
  cta_label text,
  cta_url text,
  promo_code text,
  audience text NOT NULL DEFAULT 'single' CHECK (audience IN ('single', 'all_customers', 'newsletter', 'order_update', 'contact_reply', 'report')),
  recipients text[] NOT NULL DEFAULT '{}',
  recipient_count integer NOT NULL DEFAULT 0,
  sent_count integer NOT NULL DEFAULT 0,
  failed_count integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'sent' CHECK (status IN ('sent', 'partial', 'failed', 'draft')),
  resend_ids text[] NOT NULL DEFAULT '{}',
  related_order_number text,
  sent_by text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_email_logs_created_at
  ON public.admin_email_logs (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_admin_email_logs_audience
  ON public.admin_email_logs (audience, created_at DESC);

ALTER TABLE public.admin_email_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Service role full access admin_email_logs" ON public.admin_email_logs;
CREATE POLICY "Service role full access admin_email_logs" ON public.admin_email_logs
  FOR ALL USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

GRANT ALL ON public.admin_email_logs TO service_role;

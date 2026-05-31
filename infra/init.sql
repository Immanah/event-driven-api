-- Event-Driven API — Database Schema

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Resources
CREATE TABLE IF NOT EXISTS resources (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  name        VARCHAR(255) NOT NULL,
  description TEXT,
  status      VARCHAR(20)  NOT NULL DEFAULT 'active'
                CHECK (status IN ('active', 'inactive', 'archived')),
  metadata    JSONB        NOT NULL DEFAULT '{}',
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_resources_status     ON resources(status);
CREATE INDEX IF NOT EXISTS idx_resources_created_at ON resources(created_at DESC);

-- Webhook Subscriptions
CREATE TABLE IF NOT EXISTS webhook_subscriptions (
  id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  endpoint       TEXT        NOT NULL,
  events         JSONB       NOT NULL DEFAULT '[]',
  signing_secret TEXT        NOT NULL,
  is_active      BOOLEAN     NOT NULL DEFAULT true,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_webhooks_active ON webhook_subscriptions(is_active);

-- Webhook Delivery Logs
CREATE TABLE IF NOT EXISTS webhook_delivery_logs (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  webhook_id      UUID        NOT NULL REFERENCES webhook_subscriptions(id),
  event_id        UUID        NOT NULL,
  event_type      VARCHAR(100) NOT NULL,
  attempt_number  INT         NOT NULL DEFAULT 0,
  response_status INT,
  error_message   TEXT,
  outcome         VARCHAR(20) NOT NULL CHECK (outcome IN ('success', 'failed')),
  attempted_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wdl_webhook_id ON webhook_delivery_logs(webhook_id);
CREATE INDEX IF NOT EXISTS idx_wdl_outcome    ON webhook_delivery_logs(outcome);

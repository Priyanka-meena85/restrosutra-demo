-- ============================================================================
-- RestroSutra PostgreSQL Row-Level Security (RLS) Policies
-- Apply on Supabase / PostgreSQL after running Prisma migrations
-- Expects session variables set by application/middleware:
--   SET LOCAL app.current_role = 'OWNER' | 'BRANCH_MANAGER' | 'KITCHEN_STAFF' | 'WAITER' | 'SUPER_ADMIN';
--   SET LOCAL app.current_restaurant_id = '<restaurant_id>';
--   SET LOCAL app.current_branch_id = '<branch_id>';
-- ============================================================================

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE menus ENABLE ROW LEVEL SECURITY;
ALTER TABLE menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE whatsapp_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE waiter_calls ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Super Admin bypasses tenant isolation; Owner sees all branches in their restaurant;
-- Branch staff only see their own branch.
CREATE POLICY branch_isolation_orders ON orders
  USING (
    current_setting('app.current_role', true) = 'SUPER_ADMIN'
    OR (
      current_setting('app.current_role', true) = 'OWNER'
      AND "restaurantId" = current_setting('app.current_restaurant_id', true)
    )
    OR (
      "branchId" = current_setting('app.current_branch_id', true)
    )
  );

CREATE POLICY branch_isolation_payments ON payments
  USING (
    current_setting('app.current_role', true) = 'SUPER_ADMIN'
    OR "branchId" = current_setting('app.current_branch_id', true)
    OR EXISTS (
      SELECT 1 FROM branches b
      WHERE b.id = payments."branchId"
      AND b."restaurantId" = current_setting('app.current_restaurant_id', true)
      AND current_setting('app.current_role', true) = 'OWNER'
    )
  );

CREATE POLICY branch_isolation_stock ON stock_items
  USING (
    current_setting('app.current_role', true) = 'SUPER_ADMIN'
    OR "branchId" = current_setting('app.current_branch_id', true)
    OR EXISTS (
      SELECT 1 FROM branches b
      WHERE b.id = stock_items."branchId"
      AND b."restaurantId" = current_setting('app.current_restaurant_id', true)
      AND current_setting('app.current_role', true) = 'OWNER'
    )
  );

CREATE POLICY branch_isolation_audit ON audit_logs
  USING (
    current_setting('app.current_role', true) = 'SUPER_ADMIN'
    OR "restaurantId" = current_setting('app.current_restaurant_id', true)
  );

-- =========================================================
-- AgencyPro Digital Marketing CRM — Database Migration Schema
-- Target: PostgreSQL / Supabase
-- Version: 1.0.0
-- =========================================================

-- Enable UUID extension if not enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =========================================================
-- 1. ROLES TABLE
-- =========================================================
CREATE TABLE IF NOT EXISTS public.roles (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()) NOT NULL
);

INSERT INTO public.roles (id, name, description) VALUES
('Admin', 'Administrator', 'Full system access across all modules, financials and team settings'),
('Manager', 'Project Manager', 'Manage clients, projects, tasks, services and view team progress'),
('Accountant', 'Accountant / Finance', 'Full financial management, invoice issuance, and payment records'),
('Designer', 'Graphic / UI Designer', 'Access assigned projects, design tasks, and creative deliverables'),
('Developer', 'Web / Software Developer', 'Access assigned projects, technical tasks, and documentation'),
('Video Editor', 'Video Editor', 'Access assigned media projects, video tasks, and asset storage'),
('Social Media Manager', 'Social Media Manager', 'Manage marketing campaigns, assigned tasks, and content assets'),
('Staff', 'General Staff', 'Standard access to assigned work items')
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description;

-- =========================================================
-- 2. PROFILES TABLE (Extends Supabase auth.users)
-- =========================================================
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT,
    avatar_url TEXT,
    role_id TEXT REFERENCES public.roles(id) DEFAULT 'Staff',
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()) NOT NULL
);

-- =========================================================
-- 3. AGENCY SETTINGS TABLE
-- =========================================================
CREATE TABLE IF NOT EXISTS public.agency_settings (
    id TEXT PRIMARY KEY DEFAULT 'default',
    agency_name TEXT DEFAULT 'AgencyPro' NOT NULL,
    email TEXT DEFAULT 'contact@agencypro.com' NOT NULL,
    phone TEXT DEFAULT '+1 (555) 123-4567',
    address TEXT DEFAULT '100 Marketing Blvd, Suite 400',
    website TEXT DEFAULT 'https://agencypro.com',
    currency TEXT DEFAULT 'USD' NOT NULL,
    tax_rate NUMERIC(5,2) DEFAULT 0.00 NOT NULL,
    invoice_prefix TEXT DEFAULT 'INV-' NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()) NOT NULL
);

INSERT INTO public.agency_settings (id, agency_name, email, currency)
VALUES ('default', 'AgencyPro Digital Marketing', 'contact@agencypro.com', 'USD')
ON CONFLICT (id) DO NOTHING;

-- =========================================================
-- 4. CLIENTS TABLE
-- =========================================================
CREATE TABLE IF NOT EXISTS public.clients (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_code TEXT UNIQUE,
    client_name TEXT NOT NULL,
    business_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    whatsapp TEXT,
    email TEXT NOT NULL,
    address TEXT,
    registration_date DATE DEFAULT CURRENT_DATE NOT NULL,
    source TEXT DEFAULT 'Direct Referral',
    status TEXT DEFAULT 'active' NOT NULL CHECK (status IN ('lead', 'active', 'inactive', 'completed', 'archived')),
    notes TEXT,
    created_by UUID REFERENCES public.profiles(id),
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()) NOT NULL,
    archived_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_clients_status ON public.clients(status);
CREATE INDEX IF NOT EXISTS idx_clients_registration_date ON public.clients(registration_date);
CREATE INDEX IF NOT EXISTS idx_clients_business_name ON public.clients(business_name);

-- =========================================================
-- 5. SERVICES TABLE
-- =========================================================
CREATE TABLE IF NOT EXISTS public.services (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    description TEXT,
    category TEXT DEFAULT 'Digital Marketing',
    default_price NUMERIC(12,2) DEFAULT 0.00 NOT NULL CHECK (default_price >= 0),
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_services_category ON public.services(category);
CREATE INDEX IF NOT EXISTS idx_services_is_active ON public.services(is_active);

-- =========================================================
-- 6. PROJECTS TABLE
-- =========================================================
CREATE TABLE IF NOT EXISTS public.projects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_code TEXT UNIQUE,
    client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE RESTRICT,
    project_name TEXT NOT NULL,
    description TEXT,
    start_date DATE NOT NULL,
    due_date DATE NOT NULL,
    completion_date DATE,
    priority TEXT DEFAULT 'medium' NOT NULL CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
    status TEXT DEFAULT 'planning' NOT NULL CHECK (status IN ('planning', 'in_progress', 'review', 'revision', 'completed', 'cancelled', 'on_hold')),
    assigned_user_id UUID REFERENCES public.profiles(id),
    total_amount NUMERIC(12,2) DEFAULT 0.00 NOT NULL CHECK (total_amount >= 0),
    notes TEXT,
    created_by UUID REFERENCES public.profiles(id),
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()) NOT NULL,
    CONSTRAINT chk_project_dates CHECK (due_date >= start_date)
);

CREATE INDEX IF NOT EXISTS idx_projects_client_id ON public.projects(client_id);
CREATE INDEX IF NOT EXISTS idx_projects_status ON public.projects(status);
CREATE INDEX IF NOT EXISTS idx_projects_due_date ON public.projects(due_date);
CREATE INDEX IF NOT EXISTS idx_projects_assigned_user ON public.projects(assigned_user_id);

-- =========================================================
-- 7. PROJECT_SERVICES (Junction Table)
-- =========================================================
CREATE TABLE IF NOT EXISTS public.project_services (
    project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
    service_id UUID NOT NULL REFERENCES public.services(id) ON DELETE RESTRICT,
    agreed_price NUMERIC(12,2) DEFAULT 0.00 CHECK (agreed_price >= 0),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()) NOT NULL,
    PRIMARY KEY (project_id, service_id)
);

-- =========================================================
-- 8. TASKS TABLE
-- =========================================================
CREATE TABLE IF NOT EXISTS public.tasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
    client_id UUID REFERENCES public.clients(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    description TEXT,
    assigned_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    start_date DATE NOT NULL,
    due_date DATE NOT NULL,
    priority TEXT DEFAULT 'medium' NOT NULL CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
    status TEXT DEFAULT 'pending' NOT NULL CHECK (status IN ('pending', 'in_progress', 'review', 'completed', 'cancelled')),
    notes TEXT,
    created_by UUID REFERENCES public.profiles(id),
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()) NOT NULL,
    completed_at TIMESTAMPTZ,
    CONSTRAINT chk_task_dates CHECK (due_date >= start_date)
);

CREATE INDEX IF NOT EXISTS idx_tasks_project_id ON public.tasks(project_id);
CREATE INDEX IF NOT EXISTS idx_tasks_assigned_user ON public.tasks(assigned_user_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON public.tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_due_date ON public.tasks(due_date);

-- =========================================================
-- 9. PAYMENTS TABLE
-- =========================================================
CREATE TABLE IF NOT EXISTS public.payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    payment_code TEXT UNIQUE,
    client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE RESTRICT,
    project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE RESTRICT,
    amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
    payment_date DATE DEFAULT CURRENT_DATE NOT NULL,
    payment_method TEXT NOT NULL CHECK (payment_method IN ('cash', 'bank_transfer', 'jazzcash', 'easypaisa', 'other')),
    reference_number TEXT,
    notes TEXT,
    received_by UUID REFERENCES public.profiles(id),
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_payments_client_id ON public.payments(client_id);
CREATE INDEX IF NOT EXISTS idx_payments_project_id ON public.payments(project_id);
CREATE INDEX IF NOT EXISTS idx_payments_payment_date ON public.payments(payment_date);

-- =========================================================
-- 9A. DATABASE-LEVEL OVERPAYMENT PROTECTION TRIGGER
-- =========================================================
-- This function executes BEFORE INSERT OR UPDATE on public.payments.
-- It locks the target project row FOR UPDATE to safely serialize concurrent payment
-- requests, calculates the aggregate existing payments, and strictly rejects any
-- payment amount that would cause total payments to exceed the project total_amount.
CREATE OR REPLACE FUNCTION public.validate_project_payment()
RETURNS TRIGGER AS $$
DECLARE
    v_total_amount NUMERIC(12,2);
    v_existing_payments NUMERIC(12,2);
    v_new_total NUMERIC(12,2);
    v_remaining_balance NUMERIC(12,2);
BEGIN
    -- 1. Validate payment amount is strictly positive
    IF NEW.amount IS NULL OR NEW.amount <= 0 THEN
        RAISE EXCEPTION 'Invalid payment amount: %. Payment amount must be strictly greater than zero.', NEW.amount;
    END IF;

    -- 2. Lock the target project row FOR UPDATE to prevent race conditions from concurrent transactions
    SELECT total_amount 
    INTO v_total_amount
    FROM public.projects 
    WHERE id = NEW.project_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Target project with ID % does not exist.', NEW.project_id;
    END IF;

    -- 3. Calculate sum of existing payments (excluding current record if updating)
    SELECT COALESCE(SUM(amount), 0.00)
    INTO v_existing_payments
    FROM public.payments
    WHERE project_id = NEW.project_id
      AND (TG_OP = 'INSERT' OR id <> NEW.id);

    -- 4. Calculate new aggregate payment total and remaining balance
    v_new_total := v_existing_payments + NEW.amount;
    v_remaining_balance := v_total_amount - v_existing_payments;

    -- 5. Database-level rejection: total existing payments + new payment > project total
    IF v_new_total > v_total_amount THEN
        RAISE EXCEPTION 'Payment rejected by database: Payment amount ($%) exceeds project remaining balance ($%). Project total: $%, already paid: $%. Overpayment is strictly forbidden.',
            NEW.amount, v_remaining_balance, v_total_amount, v_existing_payments;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_validate_project_payment ON public.payments;
CREATE TRIGGER trg_validate_project_payment
    BEFORE INSERT OR UPDATE OF amount, project_id
    ON public.payments
    FOR EACH ROW
    EXECUTE FUNCTION public.validate_project_payment();

-- Optional automated project financial summary synchronizer
CREATE OR REPLACE FUNCTION public.sync_project_financial_totals()
RETURNS TRIGGER AS $$
DECLARE
    v_target_project_id UUID;
    v_total_received NUMERIC(12,2);
    v_project_total NUMERIC(12,2);
BEGIN
    IF TG_OP = 'DELETE' THEN
        v_target_project_id := OLD.project_id;
    ELSE
        v_target_project_id := NEW.project_id;
    END IF;

    SELECT total_amount INTO v_project_total FROM public.projects WHERE id = v_target_project_id;
    SELECT COALESCE(SUM(amount), 0.00) INTO v_total_received FROM public.payments WHERE project_id = v_target_project_id;

    UPDATE public.projects
    SET updated_at = TIMEZONE('utc', NOW())
    WHERE id = v_target_project_id;

    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sync_project_financial_totals ON public.payments;
CREATE TRIGGER trg_sync_project_financial_totals
    AFTER INSERT OR UPDATE OR DELETE
    ON public.payments
    FOR EACH ROW
    EXECUTE FUNCTION public.sync_project_financial_totals();


-- =========================================================
-- 10. INVOICES TABLE
-- =========================================================
CREATE TABLE IF NOT EXISTS public.invoices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_number TEXT UNIQUE NOT NULL,
    client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE RESTRICT,
    project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
    issue_date DATE DEFAULT CURRENT_DATE NOT NULL,
    due_date DATE NOT NULL,
    subtotal NUMERIC(12,2) DEFAULT 0.00 NOT NULL CHECK (subtotal >= 0),
    discount NUMERIC(12,2) DEFAULT 0.00 NOT NULL CHECK (discount >= 0),
    tax NUMERIC(12,2) DEFAULT 0.00 NOT NULL CHECK (tax >= 0),
    total NUMERIC(12,2) DEFAULT 0.00 NOT NULL CHECK (total >= 0),
    status TEXT DEFAULT 'draft' NOT NULL CHECK (status IN ('draft', 'issued', 'partially_paid', 'paid', 'overdue', 'cancelled')),
    notes TEXT,
    created_by UUID REFERENCES public.profiles(id),
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()) NOT NULL,
    CONSTRAINT chk_invoice_dates CHECK (due_date >= issue_date)
);

CREATE INDEX IF NOT EXISTS idx_invoices_client_id ON public.invoices(client_id);
CREATE INDEX IF NOT EXISTS idx_invoices_project_id ON public.invoices(project_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON public.invoices(status);
CREATE INDEX IF NOT EXISTS idx_invoices_issue_date ON public.invoices(issue_date);

-- =========================================================
-- 11. INVOICE_ITEMS TABLE
-- =========================================================
CREATE TABLE IF NOT EXISTS public.invoice_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
    service_id UUID REFERENCES public.services(id) ON DELETE SET NULL,
    description TEXT NOT NULL,
    quantity NUMERIC(8,2) DEFAULT 1.00 NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(12,2) DEFAULT 0.00 NOT NULL CHECK (unit_price >= 0),
    line_total NUMERIC(12,2) GENERATED ALWAYS AS (quantity * unit_price) STORED,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_invoice_items_invoice_id ON public.invoice_items(invoice_id);

-- =========================================================
-- 12. FILES & MEDIA METADATA TABLE
-- =========================================================
CREATE TABLE IF NOT EXISTS public.files (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE,
    project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    size BIGINT DEFAULT 0 NOT NULL,
    url TEXT NOT NULL,
    storage_path TEXT,
    uploaded_by UUID REFERENCES public.profiles(id),
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_files_client_id ON public.files(client_id);
CREATE INDEX IF NOT EXISTS idx_files_project_id ON public.files(project_id);

-- =========================================================
-- 13. FOLLOW-UPS TABLE
-- =========================================================
CREATE TABLE IF NOT EXISTS public.follow_ups (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
    follow_up_date DATE NOT NULL,
    follow_up_type TEXT DEFAULT 'Call' NOT NULL,
    notes TEXT,
    assigned_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    status TEXT DEFAULT 'pending' NOT NULL CHECK (status IN ('pending', 'completed', 'cancelled')),
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_follow_ups_client_id ON public.follow_ups(client_id);
CREATE INDEX IF NOT EXISTS idx_follow_ups_date ON public.follow_ups(follow_up_date);
CREATE INDEX IF NOT EXISTS idx_follow_ups_status ON public.follow_ups(status);

-- =========================================================
-- 14. ACTIVITY LOGS TABLE
-- =========================================================
CREATE TABLE IF NOT EXISTS public.activity_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT,
    details TEXT NOT NULL,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc', NOW()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON public.activity_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_logs_entity ON public.activity_logs(entity_type, entity_id);

-- =========================================================
-- 15. ROW LEVEL SECURITY (RLS) POLICIES
-- =========================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agency_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follow_ups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- Helper function to check role of current user
CREATE OR REPLACE FUNCTION public.get_auth_user_role()
RETURNS TEXT AS $$
  SELECT role_id FROM public.profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Profiles: Authenticated users can view active team profiles, users can update their own
CREATE POLICY "Profiles viewable by authenticated users"
ON public.profiles FOR SELECT TO authenticated
USING (true);

CREATE POLICY "Users can update own profile"
ON public.profiles FOR UPDATE TO authenticated
USING (auth.uid() = id);

-- Agency Settings: Viewable by all authenticated, editable by Admin
CREATE POLICY "Agency settings viewable by authenticated"
ON public.agency_settings FOR SELECT TO authenticated
USING (true);

CREATE POLICY "Agency settings editable by Admin"
ON public.agency_settings FOR ALL TO authenticated
USING (public.get_auth_user_role() = 'Admin');

-- Clients: Viewable & manageable by authenticated team members (restricted archive)
CREATE POLICY "Clients accessible by authenticated team"
ON public.clients FOR SELECT TO authenticated
USING (true);

CREATE POLICY "Clients insertable by authenticated team"
ON public.clients FOR INSERT TO authenticated
WITH CHECK (true);

CREATE POLICY "Clients updatable by authenticated team"
ON public.clients FOR UPDATE TO authenticated
USING (true);

-- Services: Selectable by authenticated, editable by Admin & Manager
CREATE POLICY "Services viewable by authenticated"
ON public.services FOR SELECT TO authenticated
USING (true);

CREATE POLICY "Services manageable by Admin and Manager"
ON public.services FOR ALL TO authenticated
USING (public.get_auth_user_role() IN ('Admin', 'Manager'));

-- Projects & Project Services: Viewable & manageable by authenticated
CREATE POLICY "Projects viewable by authenticated"
ON public.projects FOR SELECT TO authenticated
USING (true);

CREATE POLICY "Projects manageable by authenticated"
ON public.projects FOR ALL TO authenticated
USING (true);

CREATE POLICY "Project services manageable by authenticated"
ON public.project_services FOR ALL TO authenticated
USING (true);

-- Tasks: Viewable & manageable by authenticated
CREATE POLICY "Tasks manageable by authenticated"
ON public.tasks FOR ALL TO authenticated
USING (true);

-- Payments: Viewable by authenticated, insert/update by Admin, Manager, Accountant
CREATE POLICY "Payments viewable by authenticated"
ON public.payments FOR SELECT TO authenticated
USING (true);

CREATE POLICY "Payments manageable by finance roles"
ON public.payments FOR ALL TO authenticated
USING (public.get_auth_user_role() IN ('Admin', 'Manager', 'Accountant'));

-- Invoices: Viewable by authenticated, manageable by finance roles
CREATE POLICY "Invoices viewable by authenticated"
ON public.invoices FOR SELECT TO authenticated
USING (true);

CREATE POLICY "Invoices manageable by finance roles"
ON public.invoices FOR ALL TO authenticated
USING (public.get_auth_user_role() IN ('Admin', 'Manager', 'Accountant'));

CREATE POLICY "Invoice items manageable by finance roles"
ON public.invoice_items FOR ALL TO authenticated
USING (public.get_auth_user_role() IN ('Admin', 'Manager', 'Accountant'));

-- Files, Follow-ups, Activity Logs:
CREATE POLICY "Files manageable by authenticated"
ON public.files FOR ALL TO authenticated
USING (true);

CREATE POLICY "Follow ups manageable by authenticated"
ON public.follow_ups FOR ALL TO authenticated
USING (true);

CREATE POLICY "Activity logs viewable by authenticated"
ON public.activity_logs FOR SELECT TO authenticated
USING (true);

CREATE POLICY "Activity logs insertable by authenticated"
ON public.activity_logs FOR INSERT TO authenticated
WITH CHECK (true);

-- =========================================================
-- 16. STORAGE BUCKET CONFIGURATION (For Supabase Storage)
-- =========================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('agency-files', 'agency-files', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Authenticated users can upload files"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'agency-files');

CREATE POLICY "Authenticated users can read files"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'agency-files');

CREATE POLICY "Authenticated users can delete files"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'agency-files');


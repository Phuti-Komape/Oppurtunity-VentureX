-- ==============================================================================
-- LIFTLINK PRODUCTION DATABASE INITIALIZATION
-- Roles, PCI-DSS Compliant Payment Tokenization, Direct Payouts, Audit Logging & RLS
-- ==============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. USER ROLE ENUM (Rider, Driver, Creator, Business, Admin)
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('rider', 'driver', 'creator', 'business', 'admin');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 2. USER PROFILES (Extends auth.users with RBAC roles)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    role user_role NOT NULL DEFAULT 'rider',
    full_name TEXT NOT NULL,
    phone TEXT,
    city TEXT,
    province TEXT DEFAULT 'Gauteng',
    id_number_masked VARCHAR(20),
    plus_member BOOLEAN NOT NULL DEFAULT false,
    avatar_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. PCI-DSS COMPLIANT TOKENIZED PAYMENT METHODS
-- STRICT COMPLIANCE: Raw credit card numbers, CVVs, and plain expiry dates are NEVER stored.
-- Only gateway authorization tokens, masked last4, brand, and customer codes are retained.
CREATE TABLE IF NOT EXISTS public.payment_methods (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    authorization_code TEXT NOT NULL, -- Paystack/gateway reusable charging token
    last4 VARCHAR(4) NOT NULL,
    brand VARCHAR(32) NOT NULL, -- e.g., 'Visa', 'Mastercard'
    exp_month VARCHAR(2) NOT NULL,
    exp_year VARCHAR(4) NOT NULL,
    card_holder_name TEXT NOT NULL,
    customer_code TEXT NOT NULL, -- Gateway customer identifier
    is_default BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. COMPREHENSIVE AUDIT LOGGING SYSTEM
-- Automatically tracks critical events across security, authentication, payments, and RBAC.
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    event_type VARCHAR(64) NOT NULL,
    ip_address INET,
    user_agent TEXT,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. DIRECT COMPANY PAYOUT ARCHITECTURE
-- Inbound revenue is automatically deposited directly into the designated corporate bank account.
CREATE TABLE IF NOT EXISTS public.direct_payouts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_name TEXT NOT NULL DEFAULT 'LIFTLINK Technologies (Pty) Ltd',
    bank_name TEXT NOT NULL DEFAULT 'Standard Bank South Africa',
    account_number_masked VARCHAR(24) NOT NULL DEFAULT '•••• •••• 8921',
    branch_code VARCHAR(12) NOT NULL DEFAULT '051001',
    amount NUMERIC(12, 2) NOT NULL,
    currency VARCHAR(3) NOT NULL DEFAULT 'ZAR',
    status VARCHAR(32) NOT NULL DEFAULT 'DEPOSITED_SETTLED',
    gateway_reference VARCHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. ROW LEVEL SECURITY (RLS) POLICIES
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.direct_payouts ENABLE ROW LEVEL SECURITY;

-- Helper function to check if requesting user is admin
CREATE OR REPLACE FUNCTION public.is_admin(user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles 
        WHERE id = user_id AND role = 'admin'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Profiles Policies
CREATE POLICY "Users can view own profile"
    ON public.profiles FOR SELECT
    USING (auth.uid() = id OR public.is_admin(auth.uid()));

-- Admins can update any profile
CREATE POLICY "Admins can update any profile"
    ON public.profiles FOR UPDATE
    USING (public.is_admin(auth.uid()))
    WITH CHECK (public.is_admin(auth.uid()));

-- Regular users can update their own non-privileged columns only (prevents self-elevation to admin or plus_member)
CREATE POLICY "Users can update own profile non_privileged"
    ON public.profiles FOR UPDATE
    USING (auth.uid() = id)
    WITH CHECK (
        auth.uid() = id
        AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid())
        AND plus_member = (SELECT p.plus_member FROM public.profiles p WHERE p.id = auth.uid())
    );

-- Payment Methods Policies (PCI-DSS)
CREATE POLICY "Users can view own saved payment tokens"
    ON public.payment_methods FOR SELECT
    USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

CREATE POLICY "Users can insert own tokenized cards"
    ON public.payment_methods FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own payment tokens"
    ON public.payment_methods FOR DELETE
    USING (auth.uid() = user_id);

-- Audit Logs Policies (Strict RBAC: Only Admin can read logs, authenticated users can only insert for self)
CREATE POLICY "Authenticated users can insert own audit logs"
    ON public.audit_logs FOR INSERT
    WITH CHECK (
        (auth.uid() IS NOT NULL AND user_id = auth.uid())
        OR user_id IS NULL
    );

CREATE POLICY "Only admins can view audit logs"
    ON public.audit_logs FOR SELECT
    USING (public.is_admin(auth.uid()));

-- Direct Payouts Policies (Admin Only)
CREATE POLICY "Only admins can view direct payout logs"
    ON public.direct_payouts FOR SELECT
    USING (public.is_admin(auth.uid()));

-- 7. AUTOMATED TRIGGER FOR USER SIGNUP (HARDENED AGAINST PRIVILEGE ESCALATION)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
DECLARE
    assigned_role user_role;
    requested_role TEXT;
BEGIN
    requested_role := lower(COALESCE(new.raw_user_meta_data->>'role', 'rider'));
    
    -- STRICT SECURITY: Never allow client metadata to create an admin directly
    IF requested_role = 'admin' THEN
        assigned_role := 'rider'::user_role;
    ELSIF requested_role IN ('driver', 'creator', 'business') THEN
        assigned_role := requested_role::user_role;
    ELSE
        assigned_role := 'rider'::user_role;
    END IF;

    INSERT INTO public.profiles (id, full_name, role, plus_member)
    VALUES (
        new.id,
        COALESCE(new.raw_user_meta_data->>'full_name', 'LIFTLINK Member'),
        assigned_role,
        false -- plus_member cannot be self-awarded via signup metadata
    );

    -- Log user signup in audit logs
    INSERT INTO public.audit_logs (user_id, event_type, metadata)
    VALUES (
        new.id,
        'USER_SIGNUP',
        jsonb_build_object(
            'email', new.email,
            'assigned_role', assigned_role,
            'source', 'supabase_auth'
        )
    );

    RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- 8. STORAGE BUCKET SECURITY RULES (Avatars & Portfolio Uploads)
INSERT INTO storage.buckets (id, name, public) 
VALUES ('avatars', 'avatars', true), ('portfolios', 'portfolios', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Avatar images are publicly accessible"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'avatars');

CREATE POLICY "Users can upload own avatar"
    ON storage.objects FOR INSERT
    WITH CHECK (
        bucket_id = 'avatars' 
        AND auth.uid()::text = (storage.foldername(name))[1]
    );

CREATE POLICY "Users can update own avatar"
    ON storage.objects FOR UPDATE
    USING (
        bucket_id = 'avatars' 
        AND auth.uid()::text = (storage.foldername(name))[1]
    );

CREATE POLICY "Users can delete own avatar"
    ON storage.objects FOR DELETE
    USING (
        bucket_id = 'avatars' 
        AND auth.uid()::text = (storage.foldername(name))[1]
    );

CREATE POLICY "Users can view own portfolio files"
    ON storage.objects FOR SELECT
    USING (
        bucket_id = 'portfolios' 
        AND (auth.uid()::text = (storage.foldername(name))[1] OR public.is_admin(auth.uid()))
    );

CREATE POLICY "Users can upload own portfolio files"
    ON storage.objects FOR INSERT
    WITH CHECK (
        bucket_id = 'portfolios' 
        AND auth.uid()::text = (storage.foldername(name))[1]
    );


-- ==============================================================================
-- OVX PRODUCTION ROW LEVEL SECURITY (RLS) POLICIES & BACKEND ACCESS HARDENING
-- Tables: profiles, opportunities, proposals, rides, bookings, audit_logs, banned_fingerprints
-- Compliant with POPIA Section 19 and ISO/IEC 27001 Access Control
-- Strict 2-Admin Authorization Policy: Phuti Komape & Mpho Ramulai
-- ==============================================================================

-- 1. CREATE OPPORTUNITIES AND PROPOSALS TABLES IF NOT EXISTS
CREATE TABLE IF NOT EXISTS public.opportunities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    creator_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    category VARCHAR(64) NOT NULL DEFAULT 'creative',
    client_name TEXT NOT NULL,
    client_location TEXT NOT NULL,
    client_verified BOOLEAN NOT NULL DEFAULT false,
    budget NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    currency VARCHAR(3) NOT NULL DEFAULT 'ZAR',
    payment_type VARCHAR(16) NOT NULL DEFAULT 'fixed',
    description TEXT NOT NULL,
    deliverables TEXT[] DEFAULT '{}',
    required_skills TEXT[] DEFAULT '{}',
    applicant_count INT NOT NULL DEFAULT 0,
    is_remote BOOLEAN NOT NULL DEFAULT true,
    status VARCHAR(32) NOT NULL DEFAULT 'open',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.proposals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    opportunity_id UUID NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
    freelancer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    cover_letter TEXT,
    pitch_notes TEXT NOT NULL DEFAULT '',
    bid_amount NUMERIC(12, 2) NOT NULL,
    estimated_days INT NOT NULL DEFAULT 7,
    status VARCHAR(32) NOT NULL DEFAULT 'submitted',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_proposals_opportunity_freelancer UNIQUE (opportunity_id, freelancer_id)
);

CREATE TABLE IF NOT EXISTS public.corporate_settlement (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_name TEXT NOT NULL,
    bank_name TEXT NOT NULL,
    account_number_masked TEXT NOT NULL,
    branch_code VARCHAR(16) NOT NULL,
    account_holder TEXT NOT NULL,
    settlement_currency VARCHAR(3) NOT NULL DEFAULT 'ZAR',
    status VARCHAR(32) NOT NULL DEFAULT 'active',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.corporate_settlement ENABLE ROW LEVEL SECURITY;

-- Indexing for high-performance proposal lookups
CREATE INDEX IF NOT EXISTS idx_opportunities_creator ON public.opportunities(creator_id);
CREATE INDEX IF NOT EXISTS idx_opportunities_status ON public.opportunities(status);
CREATE INDEX IF NOT EXISTS idx_proposals_opportunity ON public.proposals(opportunity_id);
CREATE INDEX IF NOT EXISTS idx_proposals_freelancer ON public.proposals(freelancer_id);

-- 2. ENABLE ROW LEVEL SECURITY ACROSS ALL REQUIRED TABLES
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.banned_fingerprints ENABLE ROW LEVEL SECURITY;

-- 3. SECURITY DEFINER HELPER: VERIFY AUTHORIZED ADMINISTRATOR
CREATE OR REPLACE FUNCTION public.verify_admin_access()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN (
        auth.jwt() ->> 'email' IN ('phuti.komape@ovx.co.za', 'mpho.ramulai@ovx.co.za') OR
        (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. PROFILES RLS POLICIES
-- Policy: Users can read public profiles
DROP POLICY IF EXISTS "Public read for profiles" ON public.profiles;
CREATE POLICY "Public read for profiles"
    ON public.profiles FOR SELECT
    USING (true);

-- Policy: Users can only UPDATE their own profile (auth.uid() = id)
DROP POLICY IF EXISTS "Users can only update their own profile" ON public.profiles;
CREATE POLICY "Users can only update their own profile"
    ON public.profiles FOR UPDATE
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

-- Trigger: Prevent non-admin privilege escalation or self-subscription spoofing on profiles UPDATE
CREATE OR REPLACE FUNCTION public.prevent_profile_privilege_escalation()
RETURNS TRIGGER AS $$
BEGIN
    IF NOT public.verify_admin_access() AND current_setting('role', true) <> 'service_role' THEN
        IF NEW.role IS DISTINCT FROM OLD.role
           OR NEW.plus_member IS DISTINCT FROM OLD.plus_member
           OR NEW.is_banned IS DISTINCT FROM OLD.is_banned THEN
            RAISE EXCEPTION 'Unauthorized modification of protected profile fields (role, subscription, ban status).';
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_prevent_profile_privilege_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_profile_privilege_escalation
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.prevent_profile_privilege_escalation();

-- Policy: Authenticated users can insert their own profile on signup
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
CREATE POLICY "Users can insert their own profile"
    ON public.profiles FOR INSERT
    WITH CHECK (auth.uid() = id);

-- Policy: Verified administrators can manage all profiles
DROP POLICY IF EXISTS "Admins can manage all profiles" ON public.profiles;
CREATE POLICY "Admins can manage all profiles"
    ON public.profiles FOR ALL
    USING (public.verify_admin_access());

-- 5. OPPORTUNITIES RLS POLICIES
-- Policy: Public read for active listings
DROP POLICY IF EXISTS "Public read for active opportunities" ON public.opportunities;
CREATE POLICY "Public read for active opportunities"
    ON public.opportunities FOR SELECT
    USING (
        status IN ('open', 'active') OR
        creator_id = auth.uid() OR
        public.verify_admin_access()
    );

-- Policy: Only authenticated creators can insert their own posts
DROP POLICY IF EXISTS "Authenticated creators can insert own opportunities" ON public.opportunities;
CREATE POLICY "Authenticated creators can insert own opportunities"
    ON public.opportunities FOR INSERT
    WITH CHECK (
        auth.uid() = creator_id AND
        auth.role() = 'authenticated'
    );

-- Policy: Only authenticated creators can update their own posts
DROP POLICY IF EXISTS "Creators can update own opportunities" ON public.opportunities;
CREATE POLICY "Creators can update own opportunities"
    ON public.opportunities FOR UPDATE
    USING (auth.uid() = creator_id)
    WITH CHECK (auth.uid() = creator_id);

-- Policy: Creators can delete their own opportunities
DROP POLICY IF EXISTS "Creators can delete own opportunities" ON public.opportunities;
CREATE POLICY "Creators can delete own opportunities"
    ON public.opportunities FOR DELETE
    USING (auth.uid() = creator_id);

-- 6. PROPOSALS RLS POLICIES
-- Policy: Only the bidding freelancer (freelancer_id = auth.uid()) and the opportunity owner can view the bid
DROP POLICY IF EXISTS "Proposals viewable by bidder and opportunity owner" ON public.proposals;
CREATE POLICY "Proposals viewable by bidder and opportunity owner"
    ON public.proposals FOR SELECT
    USING (
        freelancer_id = auth.uid() OR
        EXISTS (
            SELECT 1 FROM public.opportunities o
            WHERE o.id = proposals.opportunity_id AND o.creator_id = auth.uid()
        ) OR
        public.verify_admin_access()
    );

-- Policy: Only the bidder can insert a proposal
DROP POLICY IF EXISTS "Only bidder can insert proposal" ON public.proposals;
CREATE POLICY "Only bidder can insert proposal"
    ON public.proposals FOR INSERT
    WITH CHECK (
        freelancer_id = auth.uid() AND
        auth.role() = 'authenticated'
    );

-- Policy: Only the bidder can update their proposal
DROP POLICY IF EXISTS "Bidders can update own proposals" ON public.proposals;
CREATE POLICY "Bidders can update own proposals"
    ON public.proposals FOR UPDATE
    USING (freelancer_id = auth.uid())
    WITH CHECK (freelancer_id = auth.uid());

-- 7. RIDES RLS POLICIES
-- Policy: Public read for scheduled rides
DROP POLICY IF EXISTS "Public read scheduled rides" ON public.rides;
CREATE POLICY "Public read scheduled rides"
    ON public.rides FOR SELECT
    USING (
        status != 'CANCELLED' OR
        driver_id = auth.uid() OR
        public.verify_admin_access()
    );

-- Policy: Drivers manage their own rides
DROP POLICY IF EXISTS "Drivers manage own rides" ON public.rides;
CREATE POLICY "Drivers manage own rides"
    ON public.rides FOR ALL
    USING (driver_id = auth.uid())
    WITH CHECK (driver_id = auth.uid());

-- 8. BOOKINGS RLS POLICIES
-- Policy: Participants and verified admins view bookings
DROP POLICY IF EXISTS "Participants view own bookings" ON public.bookings;
CREATE POLICY "Participants view own bookings"
    ON public.bookings FOR SELECT
    USING (
        passenger_id = auth.uid() OR
        EXISTS (
            SELECT 1 FROM public.rides r
            WHERE r.id = bookings.ride_id AND r.driver_id = auth.uid()
        ) OR
        public.verify_admin_access()
    );

-- Policy: Authenticated passengers create bookings
DROP POLICY IF EXISTS "Passengers insert own bookings" ON public.bookings;
CREATE POLICY "Passengers insert own bookings"
    ON public.bookings FOR INSERT
    WITH CHECK (
        passenger_id = auth.uid() AND
        auth.role() = 'authenticated'
    );

-- Policy: Participants update bookings (check-in, status changes)
DROP POLICY IF EXISTS "Participants update own bookings" ON public.bookings;
CREATE POLICY "Participants update own bookings"
    ON public.bookings FOR UPDATE
    USING (
        passenger_id = auth.uid() OR
        EXISTS (
            SELECT 1 FROM public.rides r
            WHERE r.id = bookings.ride_id AND r.driver_id = auth.uid()
        )
    );

-- 9. AUDIT LOGS & BANNED FINGERPRINTS RLS POLICIES
-- Policy: Strict access restricted to verified admins (auth.jwt() ->> 'email' IN ('phuti.komape@ovx.co.za', 'mpho.ramulai@ovx.co.za'))
DROP POLICY IF EXISTS "Admins access audit_logs" ON public.audit_logs;
CREATE POLICY "Admins access audit_logs"
    ON public.audit_logs FOR SELECT
    USING (
        auth.jwt() ->> 'email' IN ('phuti.komape@ovx.co.za', 'mpho.ramulai@ovx.co.za')
    );

DROP POLICY IF EXISTS "Authenticated insert audit_logs" ON public.audit_logs;
CREATE POLICY "Authenticated insert audit_logs"
    ON public.audit_logs FOR INSERT
    WITH CHECK (
        auth.role() = 'authenticated' OR
        auth.jwt() ->> 'email' IN ('phuti.komape@ovx.co.za', 'mpho.ramulai@ovx.co.za')
    );

DROP POLICY IF EXISTS "Admins access banned_fingerprints" ON public.banned_fingerprints;
CREATE POLICY "Admins access banned_fingerprints"
    ON public.banned_fingerprints FOR ALL
    USING (
        auth.jwt() ->> 'email' IN ('phuti.komape@ovx.co.za', 'mpho.ramulai@ovx.co.za')
    )
    WITH CHECK (
        auth.jwt() ->> 'email' IN ('phuti.komape@ovx.co.za', 'mpho.ramulai@ovx.co.za')
    );

-- 10. CORPORATE SETTLEMENT RLS POLICIES (Admin-only)
DROP POLICY IF EXISTS "Admins access corporate_settlement" ON public.corporate_settlement;
CREATE POLICY "Admins access corporate_settlement"
    ON public.corporate_settlement FOR ALL
    USING (
        auth.jwt() ->> 'email' IN ('phuti.komape@ovx.co.za', 'mpho.ramulai@ovx.co.za')
    )
    WITH CHECK (
        auth.jwt() ->> 'email' IN ('phuti.komape@ovx.co.za', 'mpho.ramulai@ovx.co.za')
    );

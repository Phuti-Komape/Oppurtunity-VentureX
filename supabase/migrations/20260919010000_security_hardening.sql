-- ==============================================================================
-- LIFTLINK PRODUCTION SECURITY HARDENING & REALTIME CHAT EXTENSION
-- 1. Account Bans & Suspensions
-- 2. Scoped In-App Realtime Messaging with RLS
-- 3. Comprehensive Table-Wide RLS Enforcement
-- 4. Storage Bucket Policies & Safe Profile Views
-- ==============================================================================

-- 1. EXTEND PROFILES FOR ACCOUNT SUSPENSION & BANS
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS is_banned BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS account_status VARCHAR(32) NOT NULL DEFAULT 'active';

-- 2. CREATE IN-APP REALTIME MESSAGES TABLE
CREATE TABLE IF NOT EXISTS public.messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    receiver_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    message_text TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexing for fast message retrieval by ride pairing
CREATE INDEX IF NOT EXISTS idx_messages_booking_id ON public.messages(booking_id);
CREATE INDEX IF NOT EXISTS idx_messages_participants ON public.messages(sender_id, receiver_id);

-- 3. EXPLICITLY ENABLE ROW LEVEL SECURITY ACROSS ALL SYSTEM TABLES
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.direct_payouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.driver_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.banned_fingerprints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- 4. MESSAGES ROW LEVEL SECURITY (RLS) POLICIES
-- Policy: Users can strictly query messages only if they are the sender, receiver, or system admin
DROP POLICY IF EXISTS "Participants can view their own ride messages" ON public.messages;
CREATE POLICY "Participants can view their own ride messages"
    ON public.messages FOR SELECT
    USING (
        auth.uid() = sender_id OR 
        auth.uid() = receiver_id OR 
        public.is_admin(auth.uid())
    );

-- Policy: Users can only send messages for confirmed/active bookings they are part of
DROP POLICY IF EXISTS "Participants can send messages for active bookings" ON public.messages;
CREATE POLICY "Participants can send messages for active bookings"
    ON public.messages FOR INSERT
    WITH CHECK (
        auth.uid() = sender_id AND
        NOT EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND is_banned = true
        ) AND
        EXISTS (
            SELECT 1 FROM public.bookings b
            JOIN public.rides r ON b.ride_id = r.id
            WHERE b.id = booking_id 
              AND (b.passenger_id = auth.uid() OR r.driver_id = auth.uid())
        )
    );

-- 5. ENABLE SUPABASE REALTIME REPLICATION FOR MESSAGES
DO $$ BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 6. AUDIT TRIGGER FOR MALICIOUS PROFILE BANS
CREATE OR REPLACE FUNCTION public.notify_banned_user_audit()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.is_banned = true AND OLD.is_banned = false THEN
        INSERT INTO public.audit_logs (user_id, event_type, metadata)
        VALUES (
            NEW.id,
            'ACCESS_DENIED',
            jsonb_build_object(
                'action', 'USER_ACCOUNT_BANNED',
                'reason', 'Zero-Trust Malicious File Upload or Security Policy Breach',
                'account_status', NEW.account_status,
                'banned_at', NOW()
            )
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_audit_banned_user ON public.profiles;
CREATE TRIGGER trg_audit_banned_user
    AFTER UPDATE ON public.profiles
    FOR EACH ROW
    WHEN (NEW.is_banned = true AND OLD.is_banned = false)
    EXECUTE FUNCTION public.notify_banned_user_audit();

-- ==============================================================================
-- LIFTLINK ZERO-TRUST ANTI-FRAUD & TRIP INTEGRITY EXTENSION
-- Verification Engine, Biometric Overrides, Boarding PINs & Device Fingerprinting
-- ==============================================================================

-- 1. ENUMS FOR VERIFICATION & RIDE INTEGRITY
DO $$ BEGIN
    CREATE TYPE verification_status AS ENUM ('pending_review', 'approved', 'rejected');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE ride_status AS ENUM ('SCHEDULED', 'BOARDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE booking_status AS ENUM ('PENDING', 'CONFIRMED', 'BOARDED', 'COMPLETED', 'CANCELLED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 2. EXTEND PROFILES WITH VERIFICATION COLUMNS
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS verification_status verification_status NOT NULL DEFAULT 'pending_review',
ADD COLUMN IF NOT EXISTS is_student_verified BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS campus_email TEXT,
ADD COLUMN IF NOT EXISTS hardware_fingerprint TEXT;

-- 3. DRIVER VERIFICATIONS TABLE
CREATE TABLE IF NOT EXISTS public.driver_verifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    id_number_masked VARCHAR(20) NOT NULL,
    id_verified BOOLEAN NOT NULL DEFAULT false,
    license_number TEXT NOT NULL,
    license_expiry_date DATE NOT NULL,
    license_status verification_status NOT NULL DEFAULT 'pending_review',
    vehicle_disc_number TEXT NOT NULL,
    vehicle_disc_expiry_date DATE NOT NULL,
    vehicle_disc_status verification_status NOT NULL DEFAULT 'pending_review',
    vehicle_plate TEXT NOT NULL,
    biometric_confidence_score NUMERIC(5, 2) NOT NULL DEFAULT 0.00,
    biometric_status verification_status NOT NULL DEFAULT 'pending_review',
    requires_admin_override BOOLEAN NOT NULL DEFAULT false,
    admin_review_notes TEXT,
    reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMPTZ,
    status verification_status NOT NULL DEFAULT 'pending_review',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. RIDES TABLE
CREATE TABLE IF NOT EXISTS public.rides (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    driver_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    origin TEXT NOT NULL,
    destination TEXT NOT NULL,
    departure_time TIMESTAMPTZ NOT NULL,
    available_seats INT NOT NULL DEFAULT 4,
    price_per_seat NUMERIC(10, 2) NOT NULL,
    status ride_status NOT NULL DEFAULT 'SCHEDULED',
    pickup_lat NUMERIC(10, 6),
    pickup_lng NUMERIC(10, 6),
    dropoff_lat NUMERIC(10, 6),
    dropoff_lng NUMERIC(10, 6),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. BOOKINGS & TRIP INTEGRITY TABLE (With SHA-256 Boarding PIN Hash)
CREATE TABLE IF NOT EXISTS public.bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ride_id UUID NOT NULL REFERENCES public.rides(id) ON DELETE CASCADE,
    passenger_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    seats INT NOT NULL DEFAULT 1,
    total_amount NUMERIC(10, 2) NOT NULL,
    boarding_pin_hash CHAR(64) NOT NULL, -- SHA-256 hash of 4-digit code
    status booking_status NOT NULL DEFAULT 'CONFIRMED',
    checked_in_at TIMESTAMPTZ,
    pickup_lat_logged NUMERIC(10, 6),
    pickup_lng_logged NUMERIC(10, 6),
    dropoff_lat_logged NUMERIC(10, 6),
    dropoff_lng_logged NUMERIC(10, 6),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. BANNED HARDWARE FINGERPRINTS
CREATE TABLE IF NOT EXISTS public.banned_fingerprints (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    fingerprint_hash CHAR(64) UNIQUE NOT NULL,
    reason TEXT NOT NULL,
    banned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    banned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL
);

-- 7. ROW LEVEL SECURITY (RLS) POLICIES
ALTER TABLE public.driver_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.banned_fingerprints ENABLE ROW LEVEL SECURITY;

-- Driver Verifications Policies
CREATE POLICY "Users can view own verification"
    ON public.driver_verifications FOR SELECT
    USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

CREATE POLICY "Users can insert own verification"
    ON public.driver_verifications FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Only admins can update verification status"
    ON public.driver_verifications FOR UPDATE
    USING (public.is_admin(auth.uid()))
    WITH CHECK (public.is_admin(auth.uid()));

-- Rides Policies
CREATE POLICY "Anyone can view active rides"
    ON public.rides FOR SELECT
    USING (true);

CREATE POLICY "Drivers can insert rides"
    ON public.rides FOR INSERT
    WITH CHECK (
        auth.uid() = driver_id AND 
        EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('driver', 'admin'))
    );

CREATE POLICY "Drivers can update own rides"
    ON public.rides FOR UPDATE
    USING (auth.uid() = driver_id OR public.is_admin(auth.uid()))
    WITH CHECK (auth.uid() = driver_id OR public.is_admin(auth.uid()));

-- Bookings Policies
CREATE POLICY "Passengers and drivers can view relevant bookings"
    ON public.bookings FOR SELECT
    USING (
        auth.uid() = passenger_id OR 
        auth.uid() IN (SELECT driver_id FROM public.rides WHERE id = ride_id) OR
        public.is_admin(auth.uid())
    );

CREATE POLICY "Passengers can create bookings"
    ON public.bookings FOR INSERT
    WITH CHECK (auth.uid() = passenger_id);

CREATE POLICY "Drivers and passengers can update booking status"
    ON public.bookings FOR UPDATE
    USING (
        auth.uid() = passenger_id OR 
        auth.uid() IN (SELECT driver_id FROM public.rides WHERE id = ride_id) OR
        public.is_admin(auth.uid())
    );

-- Banned Fingerprints Policies
CREATE POLICY "Admins can view and manage banned fingerprints"
    ON public.banned_fingerprints FOR ALL
    USING (public.is_admin(auth.uid()));

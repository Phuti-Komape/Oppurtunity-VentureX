export type Page = 
  | 'home'
  | 'marketplace'
  | 'pathways'
  | 'pricing'
  | 'register'
  | 'login'
  | 'post'
  | 'dashboard'
  | 'admin'
  | 'terms'
  | 'privacy'
  | 'refund'
  | 'cookies'
  | 'notfound';

export type UserRole = 'rider' | 'driver' | 'creator' | 'business' | 'admin';

export type VerificationStatus = 'pending_review' | 'approved' | 'rejected';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  phone?: string;
  city?: string;
  province?: string;
  plusMember: boolean;
  avatarUrl?: string;
  adminTitle?: 'Lead Developer' | 'OVX CEO' | string;
  verificationStatus?: VerificationStatus;
  isStudentVerified?: boolean;
  campusEmail?: string;
  idNumberMasked?: string;
  hardwareFingerprint?: string;
  isBanned?: boolean;
  accountStatus?: 'active' | 'suspended' | 'pending_verification';
  completedModules?: string[];
  subscriptionRenewsAt?: string;
}

export interface AuthorizedAdmin {
  id: string;
  email: string;
  fullName: string;
  adminTitle: 'Lead Developer' | 'OVX CEO';
  phone: string;
  avatarUrl: string;
}


export interface DriverVerificationData {
  id: string;
  userId: string;
  driverName?: string;
  idNumberMasked: string; // Non-sensitive masked ID reference (POPIA Section 19)
  idVerified: boolean;
  idMetadata?: {
    dob?: string;
    gender?: 'Female' | 'Male';
    citizenship?: 'South African Citizen' | 'Permanent Resident';
  };
  licenseNumber?: string;
  licenseNumberMasked?: string;
  licenseExpiryDate: string;
  licenseStatus: VerificationStatus;
  vehicleDiscNumber?: string;
  vehicleDiscNumberMasked?: string;
  vehicleDiscExpiryDate: string;
  vehicleDiscStatus: VerificationStatus;
  vehiclePlate: string;
  biometricConfidenceScore: number;
  biometricStatus: VerificationStatus;
  requiresAdminOverride: boolean;
  adminReviewNotes?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  status: VerificationStatus;
  createdAt: string;
  updatedAt: string;
}

export type RideStatus = 'SCHEDULED' | 'BOARDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export interface Ride {
  id: string;
  driverId: string;
  driverName: string;
  driverPhone?: string;
  origin: string;
  destination: string;
  departureTime: string;
  availableSeats: number;
  pricePerSeat: number;
  status: RideStatus;
  pickupCoords?: { latitude: number; longitude: number };
  dropoffCoords?: { latitude: number; longitude: number };
  createdAt: string;
}

export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'BOARDED' | 'COMPLETED' | 'CANCELLED';

export interface Booking {
  id: string;
  rideId: string;
  passengerId: string;
  passengerName: string;
  passengerPhone?: string;
  seats: number;
  totalAmount: number;
  boardingPinHash: string; // Salted SHA-256 hash
  status: BookingStatus;
  checkedInAt?: string;
  pickupCoordsLogged?: { latitude: number; longitude: number };
  dropoffCoordsLogged?: { latitude: number; longitude: number };
  createdAt: string;
}

export interface CampusVerificationRecord {
  email: string;
  domain: string;
  code: string;
  expiresAt: number;
  verified: boolean;
}

export interface BannedFingerprint {
  id: string;
  fingerprintHash: string;
  reason: string;
  bannedAt: string;
  bannedBy: string;
}

export interface ChatMessage {
  id: string;
  bookingId: string;
  senderId: string;
  receiverId: string;
  senderName: string;
  messageText: string;
  createdAt: string;
}

export interface FileUploadValidationResult {
  valid: boolean;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  error?: string;
  isMaliciousThreat?: boolean;
  detectedMagicByte?: string;
}

export interface StripeWebhookEvent {
  id: string;
  type: string;
  data: Record<string, any>;
  created: number;
}



export interface SavedPaymentMethod {
  id: string;
  userId: string;
  authorizationCode: string; // Gateway token (Paystack authorization_code)
  last4: string;
  brand: string; // 'Visa' | 'Mastercard'
  expMonth: string;
  expYear: string;
  cardHolderName: string;
  customerCode: string;
  isDefault: boolean;
  createdAt: string;
}

export type AuditEventType = 
  | 'LOGIN'
  | 'LOGOUT'
  | 'USER_SIGNUP'
  | 'PAYMENT_SUCCESS'
  | 'PAYMENT_FAILED'
  | 'TOKENIZED_CARD_SAVED'
  | 'SUBSCRIPTION_CREATED'
  | 'RIDE_CREATED'
  | 'PROFILE_UPDATE'
  | 'ROLE_UPDATED'
  | 'DIRECT_PAYOUT_INITIATED'
  | 'ACCESS_DENIED';

export interface AuditLogEntry {
  id: string;
  userId?: string;
  userEmail?: string;
  eventType: AuditEventType;
  ipAddress?: string;
  userAgent?: string;
  metadata: Record<string, any>;
  createdAt: string;
}

export interface CorporateSettlementConfig {
  companyName: string;
  bankName: string;
  accountNumberMasked: string;
  branchCode: string;
  accountHolder: string;
  settlementCurrency: string;
  status: 'active' | 'pending_verification';
  updatedAt: string;
}

export interface DirectPayoutRecord {
  id: string;
  companyName: string;
  bankName: string;
  accountNumberMasked: string;
  branchCode: string;
  amount: number;
  currency: string;
  status: 'DEPOSITED_SETTLED' | 'PENDING_SETTLEMENT';
  gatewayReference: string;
  createdAt: string;
}

export interface UserRegistrationData {
  role: UserRole;
  fullName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  category: string;
  experienceLevel: 'beginner' | 'intermediate' | 'expert';
  city: string;
  province: string;
  bio: string;
  portfolioUrl: string;
  idNumber: string; // South African ID or Passport for verification
  plusSubscription: boolean; // Opt-in to R79/mo
  termsConsent: boolean;
  popiaConsent: boolean;
}

export interface Opportunity {
  id: string;
  creator_id?: string;
  title: string;
  category: 'creative' | 'digital' | 'education' | 'local' | 'business';
  clientName: string;
  clientLocation: string;
  clientVerified: boolean;
  budget: number;
  currency: string;
  paymentType: 'fixed' | 'hourly';
  description: string;
  deliverables: string[];
  requiredSkills: string[];
  timeline?: string;
  postedDate: string;
  applicantCount: number;
  isRemote: boolean;
  status: 'open' | 'in_progress' | 'completed' | 'active';
  freelancer_id?: string;
  created_at?: string;
}

export interface MilestonePayment {
  id: string;
  contract_id?: string;
  opportunity_id?: string;
  freelancer_id: string;
  client_id?: string;
  title: string;
  amount: number;
  currency: string;
  status: 'pending' | 'in_escrow' | 'completed' | 'refunded';
  completed_at?: string;
  created_at: string;
}

export interface Contract {
  id: string;
  opportunity_id?: string;
  title: string;
  client_id?: string;
  freelancer_id: string;
  total_amount: number;
  status: 'active' | 'in_progress' | 'completed' | 'cancelled';
  created_at: string;
  completed_at?: string;
}

export interface Proposal {
  id: string;
  opportunity_id: string;
  opportunity_title?: string;
  freelancer_id: string;
  freelancer_name?: string;
  bid_amount: number;
  pitch_notes: string;
  status: 'submitted' | 'under_review' | 'accepted' | 'declined';
  created_at: string;
}

export interface CreatorProfile {
  id: string;
  name: string;
  roleTitle: string;
  category: 'creative' | 'digital' | 'education' | 'local' | 'business';
  city: string;
  province: string;
  bio: string;
  rating: number;
  reviewCount: number;
  completedProjects: number;
  hourlyRate: number;
  skills: string[];
  verified: boolean;
  plusMember: boolean;
  avatarInitials: string;
  pilotCohortMember: boolean;
}

export interface LearningStep {
  stepNumber: number;
  title: string;
  description: string;
  actionItem: string;
  timeEstimate: string;
  badgeAwarded: string;
}

export interface LearningPathway {
  id: string;
  title: string;
  category: 'creative' | 'digital' | 'education' | 'local' | 'business';
  targetRole: string;
  overview: string;
  duration: string;
  potentialEarningsGuidance: string; // Stated as an illustrative estimate, never guaranteed
  steps: LearningStep[];
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  message: string;
}

export interface CookiePreferences {
  essential: boolean;
  analytics: boolean;
  preferences: boolean;
  answered: boolean;
}

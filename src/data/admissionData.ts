export type DestinationKey = string;

export interface DestinationInfo {
  key: string;
  name: string;
  shortName: string;
  focus: string;
  intake: string;
  flagCode: string;
  summary: string;
}

export interface ServiceItem {
  number: string;
  title: string;
  description: string;
  deliverable: string;
}

export type PortfolioCategory = 'all' | string;

export type ArtworkVariant =
  | 'uk'
  | 'new-zealand'
  | 'cyprus'
  | 'turkey'
  | 'kyrgyzstan'
  | 'visa';

export interface PortfolioItem {
  id: string;
  title: string;
  destination: string;
  category: string;
  destinationLabel: string;
  intakeLabel: string;
  degreeLabel: string;
  outcomeMetric: string;
  summary: string;
  highlights: string[];
  featured?: boolean;
  imageUrl?: string;
  artworkVariant?: ArtworkVariant;
}

export type BookingStatus = 'Pending' | 'Confirmed' | 'Completed' | 'Cancelled';

export interface BookingRecord {
  id: string;
  reference: string;
  service: string;
  destination: string;
  mode: 'In-Office Visit' | 'Video Call' | 'Phone Call';
  dateLabel: string;
  timeSlot: string;
  fullName: string;
  phone: string;
  email: string;
  notes: string;
  status: BookingStatus;
  createdAt: string;
}

export interface SiteConfig {
  companyName: string;
  tagline: string;
  heroKicker: string;
  heroHeadline: string;
  heroDescription: string;
  heroImage: string;
  phone: string;
  sessionDuration: string;
  officeHours: string;
  footerSubtitle: string;
  whatsappEnabled: boolean;
  whatsappNumber: string;
  whatsappMessage: string;
  whatsappLabel: string;
  autoDriveSync: boolean;
  services: ServiceItem[];
  destinations: DestinationInfo[];
  portfolioItems: PortfolioItem[];
}

export const COMPANY_INFO = {
  name: 'Admission Inn',
  tagline: 'Turn Your Global Education Dream Into Reality',
  phone: '0300-1277472',
  phoneHref: 'tel:03001277472',
  heroImage: '/assets/aistudio/IMG-20261130-WA0001_a489622a.jpg',
};

export const DESTINATIONS: DestinationInfo[] = [
  {
    key: 'uk',
    name: 'United Kingdom (UK)',
    shortName: 'United Kingdom',
    focus: 'Undergraduate, Master’s & Foundation Routes',
    intake: 'September & January Intakes',
    flagCode: 'UK',
    summary:
      'Direct university applications, CAS preparation, and UKVI student visa documentation across London, Manchester, Birmingham, and Glasgow.',
  },
  {
    key: 'new-zealand',
    name: 'New Zealand',
    shortName: 'New Zealand',
    focus: 'Applied Sciences, IT & Business Degrees',
    intake: 'February & July Intakes',
    flagCode: 'NZ',
    summary:
      'Guided placement into New Zealand institutes and research universities with clear post-study work pathway briefings.',
  },
  {
    key: 'cyprus',
    name: 'Cyprus',
    shortName: 'Cyprus',
    focus: 'Hospitality, Business & European Credit Transfers',
    intake: 'Spring & Fall Intakes',
    flagCode: 'CY',
    summary:
      'Accessible European tuition structures, fast admission offer turnaround, and complete embassy file preparation.',
  },
  {
    key: 'turkey',
    name: 'Turkey',
    shortName: 'Turkey',
    focus: 'Engineering, Architecture & Merit Scholarships',
    intake: 'September Intake',
    flagCode: 'TR',
    summary:
      'English-taught programs at top Istanbul and Ankara campuses with tuition discount assessment and residence permit guidance.',
  },
  {
    key: 'kyrgyzstan',
    name: 'Kyrgyzstan',
    shortName: 'Kyrgyzstan',
    focus: 'MBBS, Medical & Allied Health Sciences',
    intake: 'September & February Intakes',
    flagCode: 'KG',
    summary:
      'Recognized medical university admissions with transparent fee schedules, hostel arrangements, and pre-departure orientation.',
  },
];

export const SERVICES: ServiceItem[] = [
  {
    number: '01.',
    title: 'Free Profile Assessment & Counseling',
    description:
      'A structured academic and financial evaluation before you commit to any university application, matching your grades and career goals to realistic admission options.',
    deliverable: 'Personalized eligibility roadmap within 1 session',
  },
  {
    number: '02.',
    title: 'Best Country & University Selection',
    description:
      'Side-by-side comparison of tuition, scholarship eligibility, living costs, and post-study opportunities across the UK, New Zealand, Cyprus, Turkey, and Kyrgyzstan.',
    deliverable: 'Shortlist of 3–5 verified degree programs',
  },
  {
    number: '03.',
    title: 'Complete Admission & Visa Guidance',
    description:
      'End-to-end document verification, statement of purpose structuring, offer-letter follow-up, and embassy-compliant financial and visa file preparation.',
    deliverable: 'Checklist audit & interview mock session',
  },
  {
    number: '04.',
    title: 'Step-by-Step Support',
    description:
      'Dedicated advisor tracking from initial inquiry through fee remittance, accommodation confirmation, pre-departure briefing, and arrival readiness.',
    deliverable: 'Direct counselor access via 0300-1277472',
  },
];

export const PORTFOLIO_ITEMS: PortfolioItem[] = [
  {
    id: 'admission-inn-global-showcase',
    title: 'Global Education Campaign & Five-Country Placement Desk',
    destination: 'global',
    category: 'uk',
    destinationLabel: 'UK · New Zealand · Cyprus · Turkey · Kyrgyzstan',
    intakeLabel: '2026–2027 Intakes',
    degreeLabel: 'Flagship Portfolio',
    outcomeMetric: '5 Destinations · End-to-End Visa Support',
    summary:
      'Admission Inn’s flagship student advisory showcase uniting academic counseling, university selection, and visa file accuracy under one dedicated desk.',
    highlights: [
      'Free academic & language profile assessment prior to filing',
      'Direct coordination for UK, New Zealand, Cyprus, Turkey, and Kyrgyzstan',
      'Transparent tuition, scholarship, and visa checklist briefings',
    ],
    featured: true,
    imageUrl: COMPANY_INFO.heroImage,
  },
  {
    id: 'uk-postgraduate-cohort',
    title: 'London & Midlands MSc Engineering & Business Admissions',
    destination: 'uk',
    category: 'uk',
    destinationLabel: 'United Kingdom (UK)',
    intakeLabel: 'September 2026',
    degreeLabel: 'BSc & MSc Routes',
    outcomeMetric: '14–21 Days Average Offer Turnaround',
    summary:
      'Structured UCAS and direct postgraduate placements paired with CAS credibility interview preparation and UKVI financial compliance checks.',
    highlights: [
      'Statement of Purpose editing and academic reference review',
      'Credibility interview coaching prior to CAS issuance',
      'Scholarship fee-waiver screening on eligible UK campuses',
    ],
    artworkVariant: 'uk',
  },
  {
    id: 'nz-applied-tech',
    title: 'Auckland & Canterbury Computing & Management Pathways',
    destination: 'new-zealand',
    category: 'new-zealand',
    destinationLabel: 'New Zealand',
    intakeLabel: 'July & February',
    degreeLabel: 'Level 7–9 Programs',
    outcomeMetric: 'Full INZ Financial & Medical Audit',
    summary:
      'Comprehensive file preparation for New Zealand degree and postgraduate diploma applicants, ensuring accurate sponsor documentation from day one.',
    highlights: [
      'Course-to-career alignment tailored to New Zealand skills demand',
      'FTS and sponsor bank-statement formatting verification',
      'Accommodation & airport arrival guidance',
    ],
    artworkVariant: 'new-zealand',
  },
  {
    id: 'cyprus-hospitality-business',
    title: 'Mediterranean Business, Tourism & Computing Cohort',
    destination: 'cyprus',
    category: 'cyprus',
    destinationLabel: 'Cyprus',
    intakeLabel: 'Fall & Spring',
    degreeLabel: 'Bachelor’s & MBA',
    outcomeMetric: 'Fast-Track Acceptance & Tuition Grants',
    summary:
      'Accessible English-medium European degree placements featuring streamlined document attestation and embassy visa filing.',
    highlights: [
      'Up to 50% merit-based tuition scholarship assessment',
      'Complete academic transcript legalization checklist',
      'Pre-departure housing & campus registration briefing',
    ],
    artworkVariant: 'cyprus',
  },
  {
    id: 'turkey-engineering-merit',
    title: 'Istanbul & Ankara Architecture and Software Engineering Desk',
    destination: 'turkey',
    category: 'turkey',
    destinationLabel: 'Turkey',
    intakeLabel: 'September Intake',
    degreeLabel: 'Undergraduate & Master’s',
    outcomeMetric: 'English-Taught Private & Public Campuses',
    summary:
      'Direct admission coordination for top Turkish universities with clear guidance on equivalency certificates and student residence permits.',
    highlights: [
      'University-specific scholarship negotiation on early applications',
      'Denklik (equivalency) and translation workflow guidance',
      'Dormitory and Istanbul/Ankara arrival orientation',
    ],
    artworkVariant: 'turkey',
  },
  {
    id: 'kyrgyzstan-medical-mbbs',
    title: 'Bishkek & Osh Recognized MBBS & Clinical Degree Placements',
    destination: 'kyrgyzstan',
    category: 'kyrgyzstan',
    destinationLabel: 'Kyrgyzstan',
    intakeLabel: 'Fall & Spring',
    degreeLabel: '5-Year / 6-Year MBBS',
    outcomeMetric: 'Direct University Seat Confirmation',
    summary:
      'Verified medical admissions with complete fee transparency, official invitation letters, hostel allocation, and airport reception.',
    highlights: [
      'Clear semester-by-semester tuition and hostel cost breakdown',
      'Official ministry invitation and student visa stamping support',
      'Dedicated parent & student pre-departure orientation',
    ],
    artworkVariant: 'kyrgyzstan',
  },
  {
    id: 'visa-file-architecture',
    title: 'Embassy-Ready Visa File & Credibility Interview Portfolio',
    destination: 'global',
    category: 'visa',
    destinationLabel: 'All 5 Study Destinations',
    intakeLabel: 'Year-Round Advisory',
    degreeLabel: 'Visa & Compliance',
    outcomeMetric: '4-Stage Verification Protocol',
    summary:
      'Every student application undergoes four independent reviews covering academic progression, sponsor income trail, SOP clarity, and mock questioning.',
    highlights: [
      'Four-checkpoint audit before embassy submission',
      'One-on-one mock visa interview with written feedback',
      'Travel insurance, ticketing, and pre-departure briefing',
    ],
    artworkVariant: 'visa',
  },
];

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  companyName: COMPANY_INFO.name,
  tagline: COMPANY_INFO.tagline,
  heroKicker: 'Study Abroad Advisory · Admission Inn',
  heroHeadline: 'Turn Your Global Education Dream Into Reality',
  heroDescription:
    'Dedicated international university admissions and student visa counseling for the United Kingdom, New Zealand, Cyprus, Turkey, and Kyrgyzstan—backed by free profile assessment and step-by-step file preparation.',
  heroImage: COMPANY_INFO.heroImage,
  phone: COMPANY_INFO.phone,
  sessionDuration: '30 Minutes · Free',
  officeHours: 'Mon – Sat · 10 AM – 6 PM',
  footerSubtitle:
    'Study Abroad Consultancy · UK · New Zealand · Cyprus · Turkey · Kyrgyzstan',
  whatsappEnabled: true,
  whatsappNumber: '923001277472',
  whatsappMessage:
    'Hello Admission Inn, I would like a free study abroad profile assessment.',
  whatsappLabel: 'WhatsApp Us',
  autoDriveSync: true,
  services: SERVICES,
  destinations: DESTINATIONS,
  portfolioItems: PORTFOLIO_ITEMS,
};

export function sanitizeSiteConfig(raw: Partial<SiteConfig>): SiteConfig {
  const clamp = (val: unknown, fallback: string, max: number): string => {
    if (typeof val !== 'string') return fallback;
    return val.slice(0, max);
  };
  const clampNonEmpty = (
    val: unknown,
    fallback: string,
    max: number
  ): string => {
    const s = clamp(val, fallback, max).trim();
    return s.length > 0 ? s : fallback;
  };

  const services = Array.isArray(raw.services)
    ? raw.services.slice(0, 20).map((s, idx) => ({
        number: clampNonEmpty(s?.number, `0${idx + 1}.`, 16),
        title: clampNonEmpty(s?.title, 'Advisory Service', 120),
        description: clampNonEmpty(s?.description, 'Consultation support.', 600),
        deliverable: clampNonEmpty(s?.deliverable, '1-on-1 review', 160),
      }))
    : DEFAULT_SITE_CONFIG.services;

  const destinations = Array.isArray(raw.destinations)
    ? raw.destinations.slice(0, 30).map((d, idx) => ({
        key: clampNonEmpty(d?.key, `dest-${idx + 1}`, 40),
        name: clampNonEmpty(d?.name, 'Study Destination', 100),
        shortName: clampNonEmpty(d?.shortName, 'Destination', 60),
        focus: clampNonEmpty(d?.focus, 'Degree Pathways', 160),
        intake: clampNonEmpty(d?.intake, 'Upcoming Intakes', 80),
        flagCode: clampNonEmpty(d?.flagCode, 'GL', 10),
        summary: clampNonEmpty(d?.summary, 'Complete admission guidance.', 600),
      }))
    : DEFAULT_SITE_CONFIG.destinations;

  const portfolioItems = Array.isArray(raw.portfolioItems)
    ? raw.portfolioItems.slice(0, 50).map((p, idx) => ({
        id: clampNonEmpty(p?.id, `item-${idx + 1}`, 80),
        title: clampNonEmpty(p?.title, 'Portfolio Showcase', 180),
        destination: clampNonEmpty(p?.destination, 'global', 60),
        category: clampNonEmpty(p?.category, 'uk', 60),
        destinationLabel: clampNonEmpty(p?.destinationLabel, 'Global', 120),
        intakeLabel: clampNonEmpty(p?.intakeLabel, '2026 Intake', 80),
        degreeLabel: clampNonEmpty(p?.degreeLabel, 'Degree Route', 80),
        outcomeMetric: clampNonEmpty(
          p?.outcomeMetric,
          'End-to-End Advisory',
          120
        ),
        summary: clampNonEmpty(p?.summary, 'Case study details.', 600),
        highlights: Array.isArray(p?.highlights)
          ? p.highlights
              .slice(0, 8)
              .map((h) => clampNonEmpty(h, 'Advisory support', 200))
          : ['Full document audit'],
        featured: Boolean(p?.featured),
        imageUrl: typeof p?.imageUrl === 'string' ? p.imageUrl.slice(0, 200000) : '',
        artworkVariant: (p?.artworkVariant || 'uk') as ArtworkVariant,
      }))
    : DEFAULT_SITE_CONFIG.portfolioItems;

  return {
    companyName: clampNonEmpty(
      raw.companyName,
      DEFAULT_SITE_CONFIG.companyName,
      100
    ),
    tagline: clampNonEmpty(raw.tagline, DEFAULT_SITE_CONFIG.tagline, 200),
    heroKicker: clamp(raw.heroKicker, DEFAULT_SITE_CONFIG.heroKicker, 150),
    heroHeadline: clampNonEmpty(
      raw.heroHeadline,
      DEFAULT_SITE_CONFIG.heroHeadline,
      200
    ),
    heroDescription: clampNonEmpty(
      raw.heroDescription,
      DEFAULT_SITE_CONFIG.heroDescription,
      1000
    ),
    heroImage: clamp(raw.heroImage, DEFAULT_SITE_CONFIG.heroImage, 500000),
    phone: clampNonEmpty(raw.phone, DEFAULT_SITE_CONFIG.phone, 40),
    sessionDuration: clampNonEmpty(
      raw.sessionDuration,
      DEFAULT_SITE_CONFIG.sessionDuration,
      80
    ),
    officeHours: clampNonEmpty(
      raw.officeHours,
      DEFAULT_SITE_CONFIG.officeHours,
      120
    ),
    footerSubtitle: clampNonEmpty(
      raw.footerSubtitle,
      DEFAULT_SITE_CONFIG.footerSubtitle,
      240
    ),
    whatsappEnabled:
      typeof raw.whatsappEnabled === 'boolean'
        ? raw.whatsappEnabled
        : DEFAULT_SITE_CONFIG.whatsappEnabled,
    whatsappNumber: clamp(
      raw.whatsappNumber,
      DEFAULT_SITE_CONFIG.whatsappNumber,
      30
    ),
    whatsappMessage: clamp(
      raw.whatsappMessage,
      DEFAULT_SITE_CONFIG.whatsappMessage,
      400
    ),
    whatsappLabel: clamp(
      raw.whatsappLabel,
      DEFAULT_SITE_CONFIG.whatsappLabel,
      60
    ),
    autoDriveSync:
      typeof raw.autoDriveSync === 'boolean'
        ? raw.autoDriveSync
        : DEFAULT_SITE_CONFIG.autoDriveSync,
    services,
    destinations,
    portfolioItems,
  };
}

export const CONSULTATION_MODES: Array<
  'In-Office Visit' | 'Video Call' | 'Phone Call'
> = ['In-Office Visit', 'Video Call', 'Phone Call'];

export const TIME_SLOTS = [
  '10:30 AM',
  '12:00 PM',
  '02:30 PM',
  '04:00 PM',
  '05:30 PM',
];

export function getUpcomingDates(
  count = 6
): Array<{ value: string; dayName: string; dateLabel: string }> {
  const result: Array<{ value: string; dayName: string; dateLabel: string }> =
    [];
  const base = new Date();
  let offset = 1;
  while (result.length < count) {
    const d = new Date(base);
    d.setDate(base.getDate() + offset);
    offset += 1;
    if (d.getDay() === 0) continue;
    const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
    const dateLabel = d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
    const value = `${dayName}, ${dateLabel}`;
    result.push({ value, dayName, dateLabel });
  }
  return result;
}

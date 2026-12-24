import {
  CleaningStaffMember,
  CleanupDrive,
  KarachiDistrict,
  ReportCategory,
  ReportStatus,
  SanitationReport,
  Severity,
  Volunteer,
  VolunteerRole,
  VolunteerStatus,
} from '../types';

export const HERO_IMAGE = '/src/assets/images/hero_clean_karachi_1798143217141.jpg';
export const IMG_WASTE_BIN = '/src/assets/images/report_waste_bin_1798143216223.jpg';
export const IMG_DRAIN = '/src/assets/images/report_drain_street_1798143217624.jpg';
export const IMG_COASTAL = '/src/assets/images/report_coastal_cleanup_1798143217133.jpg';
export const IMG_STREET_SWEPT = '/src/assets/images/report_street_swept_1798143219126.jpg';
export const IMG_PARK = '/src/assets/images/report_park_cleanup_1798143218921.jpg';
export const IMG_MANHOLE = '/src/assets/images/report_open_manhole_1798144228337.jpg';
export const IMG_SEWERAGE = '/src/assets/images/report_sewerage_street_1798144228415.jpg';
export const IMG_RUBBLE = '/src/assets/images/report_rubble_dump_1798144229753.jpg';
export const IMG_MARKET = '/src/assets/images/report_market_waste_1798144229529.jpg';
export const IMG_FLYOVER = '/src/assets/images/report_flyover_dump_1798144228858.jpg';
export const IMG_MANGROVE = '/src/assets/images/drive_mangrove_cleanup_1798144228724.jpg';

export const DISTRICT_COORDS: Record<KarachiDistrict, { x: number; y: number }> = {
  [KarachiDistrict.Keamari]: { x: 165, y: 365 },
  [KarachiDistrict.West]: { x: 225, y: 205 },
  [KarachiDistrict.Central]: { x: 385, y: 155 },
  [KarachiDistrict.South]: { x: 345, y: 375 },
  [KarachiDistrict.East]: { x: 515, y: 235 },
  [KarachiDistrict.Korangi]: { x: 555, y: 395 },
  [KarachiDistrict.Malir]: { x: 675, y: 260 },
};

export const KARACHI_CENTER = { lat: 24.8615, lng: 67.0099 };

export const KARACHI_BOUNDS = {
  south: 24.72,
  west: 66.75,
  north: 25.25,
  east: 67.4,
};

export const DISTRICT_LAT_LNG: Record<
  KarachiDistrict,
  { lat: number; lng: number; zoom: number }
> = {
  [KarachiDistrict.South]: { lat: 24.8243, lng: 67.0331, zoom: 13 },
  [KarachiDistrict.East]: { lat: 24.9167, lng: 67.0833, zoom: 13 },
  [KarachiDistrict.Central]: { lat: 24.9333, lng: 67.0446, zoom: 13 },
  [KarachiDistrict.West]: { lat: 24.95, lng: 66.9667, zoom: 13 },
  [KarachiDistrict.Korangi]: { lat: 24.8322, lng: 67.1299, zoom: 13 },
  [KarachiDistrict.Malir]: { lat: 24.885, lng: 67.205, zoom: 12 },
  [KarachiDistrict.Keamari]: { lat: 24.852, lng: 66.935, zoom: 12 },
};

export function getReportLatLng(report: SanitationReport): {
  lat: number;
  lng: number;
} {
  if (typeof report.lat === 'number' && typeof report.lng === 'number') {
    return { lat: report.lat, lng: report.lng };
  }
  const base = DISTRICT_LAT_LNG[report.district];
  const hash = report.id
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const dLat = (((hash * 17) % 100) - 50) * 0.00035;
  const dLng = (((hash * 29) % 100) - 50) * 0.0004;
  return { lat: base.lat + dLat, lng: base.lng + dLng };
}

export function getDriveLatLng(drive: CleanupDrive): {
  lat: number;
  lng: number;
} {
  if (typeof drive.lat === 'number' && typeof drive.lng === 'number') {
    return { lat: drive.lat, lng: drive.lng };
  }
  const base = DISTRICT_LAT_LNG[drive.district];
  return { lat: base.lat + 0.003, lng: base.lng - 0.003 };
}

export const DISTRICT_META: Record<
  KarachiDistrict,
  { neighborhoods: string; avgResponseHours: number }
> = {
  [KarachiDistrict.South]: {
    neighborhoods: 'Clifton, DHA, Saddar, Burns Road, Lyari',
    avgResponseHours: 14,
  },
  [KarachiDistrict.East]: {
    neighborhoods: 'Gulshan-e-Iqbal, PECHS, Bahadurabad, Jauhar',
    avgResponseHours: 18,
  },
  [KarachiDistrict.Central]: {
    neighborhoods: 'North Nazimabad, FB Area, Liaquatabad, Nazimabad',
    avgResponseHours: 22,
  },
  [KarachiDistrict.West]: {
    neighborhoods: 'Orangi Town, Manghopir, Mominabad, Qasba',
    avgResponseHours: 29,
  },
  [KarachiDistrict.Korangi]: {
    neighborhoods: 'Korangi, Landhi, Shah Faisal, Model Colony',
    avgResponseHours: 24,
  },
  [KarachiDistrict.Malir]: {
    neighborhoods: 'Malir Cantt, Saudabad, Quaidabad, Gadap',
    avgResponseHours: 31,
  },
  [KarachiDistrict.Keamari]: {
    neighborhoods: 'Keamari, Mauripur, Hawksbay, SITE, Baldia',
    avgResponseHours: 27,
  },
};

export const INITIAL_REPORTS: SanitationReport[] = [
  {
    id: 'SK-4821',
    title: 'Overflowing municipal waste skip outside Burns Road alley',
    description:
      'The shared steel skip near the corner bakery has not been lifted for three days. Cardboard cartons, organic waste, and plastic bags are spilling onto half of the pedestrian lane, attracting stray animals and blocking evening foot traffic.',
    category: ReportCategory.SolidWaste,
    status: ReportStatus.Dispatched,
    severity: Severity.High,
    district: KarachiDistrict.South,
    neighborhood: 'Burns Road',
    landmark: 'Opposite Fresco Bakery side lane',
    reporterName: 'Ahsan Siddiqui',
    createdAt: '2026-12-24T06:40:00Z',
    updatedAt: '2026-12-24T10:15:00Z',
    upvotes: 64,
    hasUpvoted: false,
    imageUrl: IMG_WASTE_BIN,
    imageAlt: 'Overflowing blue municipal steel waste skip on a residential curb',
    mapX: 332,
    mapY: 342,
    lat: 24.8567,
    lng: 67.0162,
    comments: [
      {
        id: 'c-1',
        author: 'Sana Tariq',
        text: 'Confirmed this morning at 8 AM. The lane smells strongly and bikes are forced onto the sidewalk.',
        createdAt: '2026-12-24T08:12:00Z',
      },
      {
        id: 'c-2',
        author: 'South District Desk',
        role: 'Field Coordinator',
        text: 'Compactor truck unit S-07 has been assigned to the noon pickup loop for Burns Road and Fresco Chowk.',
        createdAt: '2026-12-24T10:15:00Z',
      },
    ],
    history: [
      {
        status: ReportStatus.Reported,
        timestamp: '2026-12-24T06:40:00Z',
        note: 'Submitted by resident with street-level photograph.',
      },
      {
        status: ReportStatus.Verified,
        timestamp: '2026-12-24T08:25:00Z',
        note: 'Corroborated by two neighborhood residents.',
      },
      {
        status: ReportStatus.Dispatched,
        timestamp: '2026-12-24T10:15:00Z',
        note: 'Assigned to SSWMB South pickup vehicle S-07.',
      },
    ],
  },
  {
    id: 'SK-4817',
    title: 'Blocked roadside storm drain grate collecting standing water',
    description:
      'Silt, dry leaves, and plastic wrappers have sealed the roadside storm drain completely. Even light street runoff leaves a wide puddle blocking the curb ramp used by school vans and elderly pedestrians.',
    category: ReportCategory.BlockedDrain,
    status: ReportStatus.Verified,
    severity: Severity.Medium,
    district: KarachiDistrict.East,
    neighborhood: 'Gulshan-e-Iqbal Block 7',
    landmark: 'Near Maskaan Chowrangi service road',
    reporterName: 'Farah Mehmood',
    createdAt: '2026-12-23T15:20:00Z',
    updatedAt: '2026-12-23T19:05:00Z',
    upvotes: 49,
    hasUpvoted: false,
    imageUrl: IMG_DRAIN,
    imageAlt: 'Blocked roadside storm drain grate covered in leaves and debris',
    mapX: 525,
    mapY: 205,
    lat: 24.9207,
    lng: 67.0882,
    comments: [
      {
        id: 'c-3',
        author: 'Bilal Qureshi',
        text: 'This grate blocks every few weeks because nearby shop sweeps push silt straight toward the curb.',
        createdAt: '2026-12-23T17:40:00Z',
      },
    ],
    history: [
      {
        status: ReportStatus.Reported,
        timestamp: '2026-12-23T15:20:00Z',
        note: 'Logged via citizen photo report.',
      },
      {
        status: ReportStatus.Verified,
        timestamp: '2026-12-23T19:05:00Z',
        note: 'Inspection team flagged for manual desilting crew.',
      },
    ],
  },
  {
    id: 'SK-4809',
    title: 'Unresolved street sweeping and brick planter restoration completed',
    description:
      'Following repeated reports of uncollected leaf litter and construction sand along the residential lane, the neighborhood committee and sanitation crew completed sweeping, washed the curb line, and restored the neem tree brick planters.',
    category: ReportCategory.StreetSweeping,
    status: ReportStatus.Resolved,
    severity: Severity.Low,
    district: KarachiDistrict.East,
    neighborhood: 'PECHS Block 6',
    landmark: 'Off Shahrah-e-Faisal, Street 14',
    reporterName: 'Kamran Raza',
    createdAt: '2026-12-21T09:00:00Z',
    updatedAt: '2026-12-23T11:30:00Z',
    upvotes: 82,
    hasUpvoted: false,
    imageUrl: IMG_STREET_SWEPT,
    imageAlt: 'Freshly swept residential neighborhood street lined with neem trees and brick planters',
    mapX: 468,
    mapY: 272,
    lat: 24.8688,
    lng: 67.0614,
    comments: [
      {
        id: 'c-4',
        author: 'Nadia Hussain',
        text: 'Walked through this morning. The entire stretch looks remarkably clean and the drainage curbs are clear.',
        createdAt: '2026-12-23T11:45:00Z',
      },
    ],
    history: [
      {
        status: ReportStatus.Reported,
        timestamp: '2026-12-21T09:00:00Z',
        note: 'Reported by block resident association.',
      },
      {
        status: ReportStatus.Verified,
        timestamp: '2026-12-21T13:10:00Z',
        note: 'Added to East District morning sweeping schedule.',
      },
      {
        status: ReportStatus.Dispatched,
        timestamp: '2026-12-22T07:00:00Z',
        note: 'Six-person sweeping team arrived on site.',
      },
      {
        status: ReportStatus.Resolved,
        timestamp: '2026-12-23T11:30:00Z',
        note: 'Cleanup verified by residents with follow-up photograph.',
      },
    ],
  },
  {
    id: 'SK-4824',
    title: 'Missing concrete cover on main street manhole',
    description:
      'A circular manhole cover adjacent to the bus stop is completely missing, leaving an unprotected four-foot drop. Residents have placed a wooden crate as a temporary marker, but night visibility is dangerously low.',
    category: ReportCategory.OpenManhole,
    status: ReportStatus.Reported,
    severity: Severity.Critical,
    district: KarachiDistrict.Central,
    neighborhood: 'North Nazimabad Block H',
    landmark: 'Near Hyderi Market pedestrian crossing',
    reporterName: 'Zainab Akbar',
    createdAt: '2026-12-24T09:05:00Z',
    updatedAt: '2026-12-24T09:05:00Z',
    upvotes: 93,
    hasUpvoted: false,
    imageUrl: IMG_MANHOLE,
    imageAlt: 'Open circular concrete manhole missing its cover beside a bus stop marked with an orange cone',
    mapX: 372,
    mapY: 140,
    lat: 24.9333,
    lng: 67.0333,
    comments: [
      {
        id: 'c-5',
        author: 'Imran Shaikh',
        text: 'Marked with a reflective cone from our shop for now. Needs a reinforced replacement slab urgently.',
        createdAt: '2026-12-24T09:50:00Z',
      },
    ],
    history: [
      {
        status: ReportStatus.Reported,
        timestamp: '2026-12-24T09:05:00Z',
        note: 'Escalated automatically as critical pedestrian hazard.',
      },
    ],
  },
  {
    id: 'SK-4813',
    title: 'Continuous sewerage backflow near clinic entrance',
    description:
      'Wastewater has been seeping out of the lateral sewer line since Tuesday evening, pooling outside a ground-floor clinic and nearby medical store.',
    category: ReportCategory.SewerageOverflow,
    status: ReportStatus.Dispatched,
    severity: Severity.High,
    district: KarachiDistrict.Korangi,
    neighborhood: 'Korangi No. 4',
    landmark: 'Adjacent to Dawood Chowrangi service lane',
    reporterName: 'Dr. Adeel Farooq',
    createdAt: '2026-12-22T18:10:00Z',
    updatedAt: '2026-12-24T08:00:00Z',
    upvotes: 57,
    hasUpvoted: false,
    imageUrl: IMG_SEWERAGE,
    imageAlt: 'Leaking concrete sewer chamber with wastewater pooling along a Karachi street curb',
    mapX: 562,
    mapY: 382,
    lat: 24.8336,
    lng: 67.1595,
    comments: [],
    history: [
      {
        status: ReportStatus.Reported,
        timestamp: '2026-12-22T18:10:00Z',
        note: 'Reported by neighborhood clinic staff.',
      },
      {
        status: ReportStatus.Verified,
        timestamp: '2026-12-23T09:30:00Z',
        note: 'Sewerage suction request logged.',
      },
      {
        status: ReportStatus.Dispatched,
        timestamp: '2026-12-24T08:00:00Z',
        note: 'Jetting truck dispatched from Korangi depot.',
      },
    ],
  },
  {
    id: 'SK-4804',
    title: 'Construction rubble dumped beside vacant corner plot',
    description:
      'Multiple tractor trolleys unloaded concrete debris, broken tile sacks, and demolition dust overnight on the edge of the residential walkway.',
    category: ReportCategory.IllegalDumping,
    status: ReportStatus.Verified,
    severity: Severity.Medium,
    district: KarachiDistrict.South,
    neighborhood: 'Clifton Block 4',
    landmark: 'Behind Bilawal Park eastern wall',
    reporterName: 'Hira Mansoor',
    createdAt: '2026-12-22T07:20:00Z',
    updatedAt: '2026-12-22T16:40:00Z',
    upvotes: 38,
    hasUpvoted: false,
    imageUrl: IMG_RUBBLE,
    imageAlt: 'Construction rubble and woven debris sacks dumped beside a plastered neighborhood wall',
    mapX: 358,
    mapY: 422,
    lat: 24.8064,
    lng: 67.0301,
    comments: [],
    history: [
      {
        status: ReportStatus.Reported,
        timestamp: '2026-12-22T07:20:00Z',
        note: 'Submitted with location marker.',
      },
      {
        status: ReportStatus.Verified,
        timestamp: '2026-12-22T16:40:00Z',
        note: 'Area supervisor scheduled front-end loader clearance.',
      },
    ],
  },
  {
    id: 'SK-4799',
    title: 'Uncollected market waste pile along Mauripur Road',
    description:
      'Vegetable scraps and packaging crates accumulate daily after the morning wholesale market disperses, narrowing the left traffic lane.',
    category: ReportCategory.SolidWaste,
    status: ReportStatus.Reported,
    severity: Severity.High,
    district: KarachiDistrict.Keamari,
    neighborhood: 'Mauripur',
    landmark: 'Near Truck Stand Gate 2',
    reporterName: 'Salman Baloch',
    createdAt: '2026-12-23T11:10:00Z',
    updatedAt: '2026-12-23T11:10:00Z',
    upvotes: 41,
    hasUpvoted: false,
    imageUrl: IMG_MARKET,
    imageAlt: 'Wholesale produce market crates and organic debris piled along a roadside curb',
    mapX: 162,
    mapY: 348,
    lat: 24.868,
    lng: 66.918,
    comments: [],
    history: [
      {
        status: ReportStatus.Reported,
        timestamp: '2026-12-23T11:10:00Z',
        note: 'Logged by commuter.',
      },
    ],
  },
  {
    id: 'SK-4795',
    title: 'Cleared footpath and greenbelt around park entrance',
    description:
      'Park grounds team cleared weeks of accumulated wrappers and pruned overgrown shrubs obstructing the walking trail.',
    category: ReportCategory.StreetSweeping,
    status: ReportStatus.Resolved,
    severity: Severity.Low,
    district: KarachiDistrict.South,
    neighborhood: 'Civil Lines',
    landmark: 'Frere Hall western sandstone walkway',
    reporterName: 'Mariam Kamal',
    createdAt: '2026-12-20T07:30:00Z',
    updatedAt: '2026-12-22T10:15:00Z',
    upvotes: 71,
    hasUpvoted: false,
    imageUrl: IMG_PARK,
    imageAlt: 'Clean swept sandstone park walkway under lush banyan trees in Karachi',
    mapX: 382,
    mapY: 358,
    lat: 24.8439,
    lng: 67.0331,
    comments: [],
    history: [
      {
        status: ReportStatus.Reported,
        timestamp: '2026-12-20T07:30:00Z',
        note: 'Flagged by morning walkers group.',
      },
      {
        status: ReportStatus.Verified,
        timestamp: '2026-12-20T14:00:00Z',
        note: 'Added to parks maintenance cycle.',
      },
      {
        status: ReportStatus.Dispatched,
        timestamp: '2026-12-21T06:30:00Z',
        note: 'Grounds team started trail cleanup.',
      },
      {
        status: ReportStatus.Resolved,
        timestamp: '2026-12-22T10:15:00Z',
        note: 'Walkway reopened clean and unobstructed.',
      },
    ],
  },
  {
    id: 'SK-4811',
    title: 'Plastic waste choking drainage culvert near bus terminal',
    description:
      'Single-use packaging and discarded sacks have piled up inside the roadside culvert mouth, slowing runoff across the main approach road.',
    category: ReportCategory.BlockedDrain,
    status: ReportStatus.Reported,
    severity: Severity.High,
    district: KarachiDistrict.West,
    neighborhood: 'Orangi Town Sector 11',
    landmark: 'Near Banaras link road turn',
    reporterName: 'Tariq Mahmood',
    createdAt: '2026-12-23T12:45:00Z',
    updatedAt: '2026-12-23T12:45:00Z',
    upvotes: 36,
    hasUpvoted: false,
    imageUrl: IMG_DRAIN,
    imageAlt: 'Blocked roadside drainage culvert choked with urban litter and silt',
    mapX: 235,
    mapY: 198,
    lat: 24.95,
    lng: 66.9667,
    comments: [],
    history: [
      {
        status: ReportStatus.Reported,
        timestamp: '2026-12-23T12:45:00Z',
        note: 'Submitted by neighborhood volunteer.',
      },
    ],
  },
  {
    id: 'SK-4792',
    title: 'Illegal evening dumping under flyover pillars',
    description:
      'Commercial vendors have begun leaving dry trash bags beneath the central flyover spans where street lighting is dim.',
    category: ReportCategory.IllegalDumping,
    status: ReportStatus.Dispatched,
    severity: Severity.Medium,
    district: KarachiDistrict.Central,
    neighborhood: 'Liaquatabad',
    landmark: 'Dak Khana flyover south span',
    reporterName: 'Usman Ghani',
    createdAt: '2026-12-21T20:15:00Z',
    updatedAt: '2026-12-23T14:20:00Z',
    upvotes: 29,
    hasUpvoted: false,
    imageUrl: IMG_FLYOVER,
    imageAlt: 'Illegal garbage bags dumped beneath concrete urban flyover pillars',
    mapX: 396,
    mapY: 224,
    lat: 24.9002,
    lng: 67.0446,
    comments: [],
    history: [
      {
        status: ReportStatus.Reported,
        timestamp: '2026-12-21T20:15:00Z',
        note: 'Logged via mobile browser.',
      },
      {
        status: ReportStatus.Verified,
        timestamp: '2026-12-22T11:00:00Z',
        note: 'Verified during evening patrol.',
      },
      {
        status: ReportStatus.Dispatched,
        timestamp: '2026-12-23T14:20:00Z',
        note: 'Scheduled for tractor clearance and signage placement.',
      },
    ],
  },
  {
    id: 'SK-4788',
    title: 'Overflowing sewer chamber resolved near school gate',
    description:
      'Main sewer chamber outside the primary school gate was desilted, flushed, and fitted with a tight-sealing cover before morning classes resumed.',
    category: ReportCategory.SewerageOverflow,
    status: ReportStatus.Resolved,
    severity: Severity.High,
    district: KarachiDistrict.Malir,
    neighborhood: 'Saudabad',
    landmark: 'Near RC Road Girls Primary School',
    reporterName: 'Rubina Akram',
    createdAt: '2026-12-19T10:00:00Z',
    updatedAt: '2026-12-21T16:00:00Z',
    upvotes: 54,
    hasUpvoted: false,
    imageUrl: IMG_SEWERAGE,
    imageAlt: 'Sewer chamber inspected and cleared along a residential lane',
    mapX: 668,
    mapY: 268,
    lat: 24.9,
    lng: 67.2,
    comments: [],
    history: [
      {
        status: ReportStatus.Reported,
        timestamp: '2026-12-19T10:00:00Z',
        note: 'Reported by school parent council.',
      },
      {
        status: ReportStatus.Verified,
        timestamp: '2026-12-19T15:30:00Z',
        note: 'Confirmed blockage.',
      },
      {
        status: ReportStatus.Dispatched,
        timestamp: '2026-12-20T09:00:00Z',
        note: 'KWSB Malir crew dispatched.',
      },
      {
        status: ReportStatus.Resolved,
        timestamp: '2026-12-21T16:00:00Z',
        note: 'Line cleared and area disinfected.',
      },
    ],
  },
  {
    id: 'SK-4820',
    title: 'Domestic garbage heap blocking storm channel edge',
    description:
      'Plastic waste bags are regularly left next to the open walkway beside the rainwater channel, reducing safe pedestrian width for evening commuters.',
    category: ReportCategory.SolidWaste,
    status: ReportStatus.Verified,
    severity: Severity.Medium,
    district: KarachiDistrict.Malir,
    neighborhood: 'Quaidabad',
    landmark: 'Adjacent to Dawood Chali bus bay',
    reporterName: 'Junaid Ahmed',
    createdAt: '2026-12-23T16:15:00Z',
    updatedAt: '2026-12-24T07:50:00Z',
    upvotes: 27,
    hasUpvoted: false,
    imageUrl: IMG_WASTE_BIN,
    imageAlt: 'Overflowing domestic waste heap piled along a neighborhood curb',
    mapX: 695,
    mapY: 318,
    lat: 24.8578,
    lng: 67.2141,
    comments: [],
    history: [
      {
        status: ReportStatus.Reported,
        timestamp: '2026-12-23T16:15:00Z',
        note: 'Submitted by daily commuter.',
      },
      {
        status: ReportStatus.Verified,
        timestamp: '2026-12-24T07:50:00Z',
        note: 'Added to district pickup queue.',
      },
    ],
  },
  {
    id: 'SK-4801',
    title: 'Shoreline plastic accumulation along jetty promenade',
    description:
      'Post-high-tide debris and discarded fishing nets washed up along a 300-meter strip near the public promenade benches.',
    category: ReportCategory.SolidWaste,
    status: ReportStatus.Resolved,
    severity: Severity.Medium,
    district: KarachiDistrict.Keamari,
    neighborhood: 'Hawksbay',
    landmark: 'Hut row 18 to 26 shoreline',
    reporterName: 'Coastal Watch Collective',
    createdAt: '2026-12-18T08:00:00Z',
    updatedAt: '2026-12-20T12:15:00Z',
    upvotes: 76,
    hasUpvoted: false,
    imageUrl: IMG_COASTAL,
    imageAlt: 'Community volunteers collecting plastic litter in burlap sacks on the beach at sunrise',
    mapX: 112,
    mapY: 405,
    lat: 24.8602,
    lng: 66.8637,
    comments: [],
    history: [
      {
        status: ReportStatus.Reported,
        timestamp: '2026-12-18T08:00:00Z',
        note: 'Logged ahead of weekend drive.',
      },
      {
        status: ReportStatus.Verified,
        timestamp: '2026-12-18T14:00:00Z',
        note: 'Volunteer team scheduled sunrise cleanup.',
      },
      {
        status: ReportStatus.Dispatched,
        timestamp: '2026-12-20T06:30:00Z',
        note: '42 volunteers collected 68 bags of sorted plastic.',
      },
      {
        status: ReportStatus.Resolved,
        timestamp: '2026-12-20T12:15:00Z',
        note: 'Bags handed over to recycling drop-off point.',
      },
    ],
  },
  {
    id: 'SK-4816',
    title: 'Open inspection pit near Korangi Industrial crossing',
    description:
      'A broken utility chamber rim along the left shoulder creates a sharp hazard for motorcyclists turning onto the link road.',
    category: ReportCategory.OpenManhole,
    status: ReportStatus.Verified,
    severity: Severity.Critical,
    district: KarachiDistrict.Korangi,
    neighborhood: 'Korangi Industrial Area',
    landmark: 'Sector 15 main turn',
    reporterName: 'Noman Siddiq',
    createdAt: '2026-12-23T08:25:00Z',
    updatedAt: '2026-12-23T13:10:00Z',
    upvotes: 68,
    hasUpvoted: false,
    imageUrl: IMG_MANHOLE,
    imageAlt: 'Open inspection pit near street corner marked with a traffic cone',
    mapX: 522,
    mapY: 432,
    lat: 24.8351,
    lng: 67.0999,
    comments: [],
    history: [
      {
        status: ReportStatus.Reported,
        timestamp: '2026-12-23T08:25:00Z',
        note: 'Reported by factory commuter.',
      },
      {
        status: ReportStatus.Verified,
        timestamp: '2026-12-23T13:10:00Z',
        note: 'Priority replacement cover requested.',
      },
    ],
  },
];

export const INITIAL_DRIVES: CleanupDrive[] = [
  {
    id: 'drive-clifton-dawn',
    title: 'Clifton Beach Dawn Shoreline Sweep',
    district: KarachiDistrict.South,
    location: 'Sea View, Nishan-e-Pakistan Promenade',
    lat: 24.8035,
    lng: 67.0205,
    date: '2026-12-27',
    time: '06:45 AM – 09:30 AM',
    organizer: 'Karachi Coastal Stewards',
    description:
      'Monthly early-morning shoreline cleanup sorting single-use plastics, caps, and fishing twine for direct handoff to local recyclers. Gloves, burlap sacks, and drinking water stations provided.',
    targetVolunteers: 80,
    volunteersCount: 54,
    hasJoined: false,
    imageUrl: IMG_COASTAL,
    imageAlt: 'Volunteers collecting coastal litter into burlap sacks at sunrise',
    suppliesProvided: ['Cotton work gloves', 'Woven burlap sacks', 'Drinking water refill'],
  },
  {
    id: 'drive-frere-gardens',
    title: 'Frere Hall Grounds & Walkway Care',
    district: KarachiDistrict.South,
    location: 'Frere Hall, Abdullah Haroon Road entrance',
    lat: 24.8475,
    lng: 67.0328,
    date: '2026-12-28',
    time: '07:30 AM – 10:00 AM',
    organizer: 'Civil Lines Heritage Circle',
    description:
      'Focused litter collection along sandstone walkways, bench pockets, and perimeter flowerbeds before the Sunday book bazaar opens.',
    targetVolunteers: 45,
    volunteersCount: 31,
    hasJoined: false,
    imageUrl: IMG_PARK,
    imageAlt: 'Clean swept sandstone walkway under mature banyan trees at Frere Hall',
    suppliesProvided: ['Hand pickers', 'Compost bags', 'First-aid kit'],
  },
  {
    id: 'drive-pechs-lane',
    title: 'PECHS Block 6 Tree-Planter & Alley Sweep',
    district: KarachiDistrict.East,
    location: 'Street 14 Corner, near Nursery Market',
    lat: 24.8688,
    lng: 67.0614,
    date: '2027-01-03',
    time: '08:00 AM – 10:30 AM',
    organizer: 'Block 6 Residents Committee',
    description:
      'Joint citizen effort to clear fallen leaves, wash out curbside planters, and place uniform recycling bins along three connecting residential streets.',
    targetVolunteers: 35,
    volunteersCount: 22,
    hasJoined: false,
    imageUrl: IMG_STREET_SWEPT,
    imageAlt: 'Clean tree-lined residential street with brick planters in Karachi',
    suppliesProvided: ['Brooms', 'Waste sacks', 'Limewash brushes'],
  },
  {
    id: 'drive-hyderi-drain',
    title: 'Hyderi Service Lane Drain Clearance',
    district: KarachiDistrict.Central,
    location: 'North Nazimabad Block H, behind Market Plaza',
    lat: 24.9333,
    lng: 67.0333,
    date: '2027-01-04',
    time: '08:30 AM – 11:00 AM',
    organizer: 'North Nazimabad Youth Forum',
    description:
      'Awareness walk with local shopkeepers combined with surface clearing around blocked storm grates prior to winter showers.',
    targetVolunteers: 50,
    volunteersCount: 19,
    hasJoined: false,
    imageUrl: IMG_DRAIN,
    imageAlt: 'Roadside storm drain grate being inspected for debris',
    suppliesProvided: ['Heavy-duty gloves', 'Long rakes', 'Safety vests'],
  },
  {
    id: 'drive-korangi-creek',
    title: 'Korangi Creek Mangrove Edge Cleanup',
    district: KarachiDistrict.Korangi,
    location: 'Ibrahim Hyderi approach jetty',
    lat: 24.7989,
    lng: 67.1542,
    date: '2027-01-10',
    time: '07:00 AM – 10:30 AM',
    organizer: 'Indus Delta Friends',
    description:
      'Clearing trapped polyethylene bags and foam packaging from the tidal mangrove edge to protect local marine nurseries.',
    targetVolunteers: 60,
    volunteersCount: 37,
    hasJoined: false,
    imageUrl: IMG_MANGROVE,
    imageAlt: 'Volunteers clearing trapped plastic litter near green coastal mangroves along a tidal creek at sunrise',
    suppliesProvided: ['Wading boots', 'Gloves', 'Sorting tarps'],
  },
];

export const INITIAL_VOLUNTEERS: Volunteer[] = [
  {
    id: 'VOL-101',
    name: 'Ayesha Siddiqui',
    email: 'ayesha.siddiqui@karachicivic.pk',
    phone: '0321-4821903',
    district: KarachiDistrict.South,
    neighborhood: 'Clifton Block 4',
    role: VolunteerRole.TeamLead,
    status: VolunteerStatus.Active,
    drivesJoined: 11,
    hoursContributed: 36,
    bagsCollected: 48,
    joinedDate: '2026-08-14',
    assignedDrive: 'Clifton Beach Dawn Shoreline Sweep',
  },
  {
    id: 'VOL-102',
    name: 'Bilal Qureshi',
    email: 'bilal.qureshi@karachicivic.pk',
    phone: '0300-2918471',
    district: KarachiDistrict.East,
    neighborhood: 'Gulshan-e-Iqbal Block 7',
    role: VolunteerRole.Coordinator,
    status: VolunteerStatus.Active,
    drivesJoined: 9,
    hoursContributed: 30,
    bagsCollected: 39,
    joinedDate: '2026-09-02',
    assignedDrive: 'PECHS Block 6 Tree-Planter & Alley Sweep',
  },
  {
    id: 'VOL-103',
    name: 'Zainab Akbar',
    email: 'zainab.akbar@karachicivic.pk',
    phone: '0333-8471209',
    district: KarachiDistrict.Central,
    neighborhood: 'North Nazimabad Block H',
    role: VolunteerRole.YouthAmbassador,
    status: VolunteerStatus.Scheduled,
    drivesJoined: 7,
    hoursContributed: 22,
    bagsCollected: 31,
    joinedDate: '2026-09-19',
    assignedDrive: 'Hyderi Service Lane Drain Clearance',
  },
  {
    id: 'VOL-104',
    name: 'Salman Baloch',
    email: 'salman.baloch@karachicivic.pk',
    phone: '0345-6102938',
    district: KarachiDistrict.Keamari,
    neighborhood: 'Hawksbay',
    role: VolunteerRole.EquipmentLead,
    status: VolunteerStatus.Active,
    drivesJoined: 14,
    hoursContributed: 46,
    bagsCollected: 67,
    joinedDate: '2026-07-05',
    assignedDrive: 'Clifton Beach Dawn Shoreline Sweep',
  },
  {
    id: 'VOL-105',
    name: 'Nadia Hussain',
    email: 'nadia.hussain@karachicivic.pk',
    phone: '0322-7740182',
    district: KarachiDistrict.East,
    neighborhood: 'PECHS Block 6',
    role: VolunteerRole.FieldVolunteer,
    status: VolunteerStatus.Completed,
    drivesJoined: 6,
    hoursContributed: 18,
    bagsCollected: 24,
    joinedDate: '2026-10-03',
    assignedDrive: 'PECHS Block 6 Tree-Planter & Alley Sweep',
  },
  {
    id: 'VOL-106',
    name: 'Imran Shaikh',
    email: 'imran.shaikh@karachicivic.pk',
    phone: '0312-9034411',
    district: KarachiDistrict.Central,
    neighborhood: 'Liaquatabad',
    role: VolunteerRole.FieldVolunteer,
    status: VolunteerStatus.Scheduled,
    drivesJoined: 4,
    hoursContributed: 12,
    bagsCollected: 19,
    joinedDate: '2026-10-21',
    assignedDrive: 'Hyderi Service Lane Drain Clearance',
  },
  {
    id: 'VOL-107',
    name: 'Dr. Adeel Farooq',
    email: 'adeel.farooq@karachicivic.pk',
    phone: '0301-5582740',
    district: KarachiDistrict.Korangi,
    neighborhood: 'Korangi No. 4',
    role: VolunteerRole.TeamLead,
    status: VolunteerStatus.Active,
    drivesJoined: 10,
    hoursContributed: 33,
    bagsCollected: 44,
    joinedDate: '2026-08-28',
    assignedDrive: 'Korangi Creek Mangrove Edge Cleanup',
  },
  {
    id: 'VOL-108',
    name: 'Mariam Kamal',
    email: 'mariam.kamal@karachicivic.pk',
    phone: '0334-1198204',
    district: KarachiDistrict.South,
    neighborhood: 'Civil Lines',
    role: VolunteerRole.Coordinator,
    status: VolunteerStatus.Active,
    drivesJoined: 12,
    hoursContributed: 38,
    bagsCollected: 51,
    joinedDate: '2026-07-29',
    assignedDrive: 'Frere Hall Grounds & Walkway Care',
  },
  {
    id: 'VOL-109',
    name: 'Tariq Mahmood',
    email: 'tariq.mahmood@karachicivic.pk',
    phone: '0342-8840153',
    district: KarachiDistrict.West,
    neighborhood: 'Orangi Town Sector 11',
    role: VolunteerRole.FieldVolunteer,
    status: VolunteerStatus.Active,
    drivesJoined: 5,
    hoursContributed: 16,
    bagsCollected: 27,
    joinedDate: '2026-10-12',
    assignedDrive: 'Hyderi Service Lane Drain Clearance',
  },
  {
    id: 'VOL-110',
    name: 'Rubina Akram',
    email: 'rubina.akram@karachicivic.pk',
    phone: '0305-4432917',
    district: KarachiDistrict.Malir,
    neighborhood: 'Saudabad',
    role: VolunteerRole.YouthAmbassador,
    status: VolunteerStatus.Scheduled,
    drivesJoined: 6,
    hoursContributed: 19,
    bagsCollected: 22,
    joinedDate: '2026-09-25',
    assignedDrive: 'Korangi Creek Mangrove Edge Cleanup',
  },
  {
    id: 'VOL-111',
    name: 'Hamza Raza',
    email: 'hamza.raza@karachicivic.pk',
    phone: '0315-7729104',
    district: KarachiDistrict.Korangi,
    neighborhood: 'Shah Faisal Colony',
    role: VolunteerRole.EquipmentLead,
    status: VolunteerStatus.Completed,
    drivesJoined: 8,
    hoursContributed: 26,
    bagsCollected: 35,
    joinedDate: '2026-09-08',
    assignedDrive: 'Korangi Creek Mangrove Edge Cleanup',
  },
  {
    id: 'VOL-112',
    name: 'Hira Mansoor',
    email: 'hira.mansoor@karachicivic.pk',
    phone: '0323-6615092',
    district: KarachiDistrict.South,
    neighborhood: 'DHA Phase 6',
    role: VolunteerRole.FieldVolunteer,
    status: VolunteerStatus.Active,
    drivesJoined: 7,
    hoursContributed: 21,
    bagsCollected: 29,
    joinedDate: '2026-10-01',
    assignedDrive: 'Frere Hall Grounds & Walkway Care',
  },
];

export function formatRelativeTime(isoDate: string): string {
  const now = new Date('2026-12-24T12:15:00Z').getTime();
  const then = new Date(isoDate).getTime();
  const diffMs = Math.max(0, now - then);
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 60) {
    return diffMins <= 1 ? 'Just now' : `${diffMins}m ago`;
  }
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) {
    return `${diffHours}h ago`;
  }
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  return `${diffDays}d ago`;
}

export function formatShortDate(dateStr: string): string {
  const d = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00Z`);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function getStatusColorClasses(status: ReportStatus): {
  text: string;
  dot: string;
  softBg: string;
} {
  switch (status) {
    case ReportStatus.Resolved:
      return {
        text: 'text-[#15803D] dark:text-[#4ADE80]',
        dot: 'bg-[#15803D] dark:bg-[#22C55E]',
        softBg: 'bg-[#E7F6EC] dark:bg-[#143022]',
      };
    case ReportStatus.Dispatched:
      return {
        text: 'text-[#1D4ED8] dark:text-[#60A5FA]',
        dot: 'bg-[#1D4ED8] dark:bg-[#3B82F6]',
        softBg: 'bg-[#E0EAFF] dark:bg-[#172B52]',
      };
    case ReportStatus.Verified:
      return {
        text: 'text-[#B45309] dark:text-[#FBBF24]',
        dot: 'bg-[#B45309] dark:bg-[#F59E0B]',
        softBg: 'bg-[#FEF3E2] dark:bg-[#382714]',
      };
    case ReportStatus.Reported:
    default:
      return {
        text: 'text-[#B91C1C] dark:text-[#F87171]',
        dot: 'bg-[#B91C1C] dark:bg-[#EF4444]',
        softBg: 'bg-[#FDECEC] dark:bg-[#3A191B]',
      };
  }
}

export function getStatusHex(status: ReportStatus): string {
  switch (status) {
    case ReportStatus.Resolved:
      return '#16A34A';
    case ReportStatus.Dispatched:
      return '#2563EB';
    case ReportStatus.Verified:
      return '#D97706';
    case ReportStatus.Reported:
    default:
      return '#DC2626';
  }
}

export const INITIAL_CLEANING_STAFF: CleaningStaffMember[] = [
  {
    id: 'STF-201',
    name: 'Kamran Baloch',
    phone: '0300-2418912',
    role: 'Crew Supervisor',
    crewUnit: 'South Crew A',
    district: KarachiDistrict.South,
    vehicle: 'Compactor Truck',
    shift: 'Morning (06:00–14:00)',
    status: 'Dispatched',
    joinedDate: '2024-03-15',
  },
  {
    id: 'STF-202',
    name: 'Rashid Mehmood',
    phone: '0312-9084421',
    role: 'Jetting Operator',
    crewUnit: 'East Crew B',
    district: KarachiDistrict.East,
    vehicle: 'Jetting Machine',
    shift: 'Morning (06:00–14:00)',
    status: 'On Duty',
    joinedDate: '2023-11-04',
  },
  {
    id: 'STF-203',
    name: 'Tariq Siddiqui',
    phone: '0333-4510928',
    role: 'Drain Technician',
    crewUnit: 'Central Drain Unit',
    district: KarachiDistrict.Central,
    vehicle: 'Suction Unit',
    shift: 'Afternoon (14:00–22:00)',
    status: 'Dispatched',
    joinedDate: '2024-01-22',
  },
  {
    id: 'STF-204',
    name: 'Imran Qureshi',
    phone: '0321-7765403',
    role: 'Sweep Lead',
    crewUnit: 'West Sweep Team',
    district: KarachiDistrict.West,
    vehicle: 'Manual Sweep Crew',
    shift: 'Morning (06:00–14:00)',
    status: 'On Duty',
    joinedDate: '2024-06-10',
  },
  {
    id: 'STF-205',
    name: 'Sajid Hussain',
    phone: '0345-6120984',
    role: 'Compactor Driver',
    crewUnit: 'Korangi Ops Unit',
    district: KarachiDistrict.Korangi,
    vehicle: 'Loader Tractor',
    shift: 'Afternoon (14:00–22:00)',
    status: 'On Duty',
    joinedDate: '2023-08-19',
  },
  {
    id: 'STF-206',
    name: 'Waqas Ahmed',
    phone: '0301-8834210',
    role: 'Crew Supervisor',
    crewUnit: 'Malir Rapid Crew',
    district: KarachiDistrict.Malir,
    vehicle: 'Manhole Repair Van',
    shift: 'Night (22:00–06:00)',
    status: 'Off Duty',
    joinedDate: '2025-02-01',
  },
  {
    id: 'STF-207',
    name: 'Nadeem Afridi',
    phone: '0315-5591024',
    role: 'Sanitation Worker',
    crewUnit: 'Keamari Coastal Unit',
    district: KarachiDistrict.Keamari,
    vehicle: 'Compactor Truck',
    shift: 'Morning (06:00–14:00)',
    status: 'On Duty',
    joinedDate: '2024-09-12',
  },
  {
    id: 'STF-208',
    name: 'Bilal Sheikh',
    phone: '0304-3902187',
    role: 'Drain Technician',
    crewUnit: 'South Crew A',
    district: KarachiDistrict.South,
    vehicle: 'Manhole Repair Van',
    shift: 'Afternoon (14:00–22:00)',
    status: 'On Duty',
    joinedDate: '2025-01-08',
  },
];


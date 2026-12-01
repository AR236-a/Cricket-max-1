import { PitchCondition, StadiumId, StadiumInfo, StadiumRegion } from './types';

export const STADIUM_STORAGE_KEY = 'cricket_max_selected_stadium_v1';

export const WORLD_STADIUMS: StadiumInfo[] = [
  {
    id: 'lords',
    name: "Lord's Cricket Ground",
    shortName: "Lord's",
    city: 'London',
    country: 'England',
    region: 'europe',
    capacityLabel: '31,100',
    signatureTrait: 'Victorian Pavilion · Iconic Slope & Seam',
    recommendedPitch: 'green',
    standTheme: 'pavilion',
    standColorPrimary: '#7c2d12',
    standColorSecondary: '#fef3c7',
    turfTintEven: '#145a30',
    turfTintOdd: '#114d28',
    boundaryStretchX: 0.96,
    boundaryStretchY: 1.03,
  },
  {
    id: 'mcg',
    name: 'Melbourne Cricket Ground',
    shortName: 'MCG',
    city: 'Melbourne',
    country: 'Australia',
    region: 'oceania',
    capacityLabel: '100,024',
    signatureTrait: 'Colosseum Bowl · 6 Towering Light Pylons',
    recommendedPitch: 'hard',
    standTheme: 'colosseum',
    standColorPrimary: '#1e3a8a',
    standColorSecondary: '#38bdf8',
    turfTintEven: '#156233',
    turfTintOdd: '#12532b',
    boundaryStretchX: 1.04,
    boundaryStretchY: 0.98,
  },
  {
    id: 'eden_gardens',
    name: 'Eden Gardens',
    shortName: 'Eden Gardens',
    city: 'Kolkata',
    country: 'India',
    region: 'asia',
    capacityLabel: '68,000',
    signatureTrait: 'Twin-Tier Electric Atmosphere · True Bounce',
    recommendedPitch: 'hard',
    standTheme: 'twin_tiers',
    standColorPrimary: '#312e81',
    standColorSecondary: '#facc15',
    turfTintEven: '#156334',
    turfTintOdd: '#11522b',
    boundaryStretchX: 1.0,
    boundaryStretchY: 1.0,
  },
  {
    id: 'wankhede',
    name: 'Wankhede Stadium',
    shortName: 'Wankhede',
    city: 'Mumbai',
    country: 'India',
    region: 'asia',
    capacityLabel: '33,100',
    signatureTrait: 'Arabian Sea Breeze · Red-Soil Carry & Sixes',
    recommendedPitch: 'hard',
    standTheme: 'coastal',
    standColorPrimary: '#0369a1',
    standColorSecondary: '#fb923c',
    turfTintEven: '#166534',
    turfTintOdd: '#13532c',
    boundaryStretchX: 0.95,
    boundaryStretchY: 0.98,
  },
  {
    id: 'narendra_modi',
    name: 'Narendra Modi Stadium',
    shortName: 'Ahmedabad',
    city: 'Ahmedabad',
    country: 'India',
    region: 'asia',
    capacityLabel: '132,000',
    signatureTrait: 'World’s Largest Arena · Continuous LED Halo Roof',
    recommendedPitch: 'dry',
    standTheme: 'led_bowl',
    standColorPrimary: '#0f766e',
    standColorSecondary: '#f59e0b',
    turfTintEven: '#155e32',
    turfTintOdd: '#124e2a',
    boundaryStretchX: 1.02,
    boundaryStretchY: 1.01,
  },
  {
    id: 'scg',
    name: 'Sydney Cricket Ground',
    shortName: 'SCG',
    city: 'Sydney',
    country: 'Australia',
    region: 'oceania',
    capacityLabel: '48,000',
    signatureTrait: 'Heritage Members Stand · Classic Spin Turn',
    recommendedPitch: 'dry',
    standTheme: 'heritage_stand',
    standColorPrimary: '#0e7490',
    standColorSecondary: '#e2e8f0',
    turfTintEven: '#156235',
    turfTintOdd: '#11512c',
    boundaryStretchX: 0.98,
    boundaryStretchY: 1.0,
  },
  {
    id: 'the_oval',
    name: 'Kennington Oval',
    shortName: 'The Oval',
    city: 'London',
    country: 'England',
    region: 'europe',
    capacityLabel: '27,500',
    signatureTrait: 'Historic Gasometers · WTC Final Home',
    recommendedPitch: 'hard',
    standTheme: 'gasometer',
    standColorPrimary: '#1e293b',
    standColorSecondary: '#38bdf8',
    turfTintEven: '#145b30',
    turfTintOdd: '#114d28',
    boundaryStretchX: 1.01,
    boundaryStretchY: 0.99,
  },
  {
    id: 'newlands',
    name: 'Newlands Cricket Ground',
    shortName: 'Newlands',
    city: 'Cape Town',
    country: 'South Africa',
    region: 'africa',
    capacityLabel: '25,000',
    signatureTrait: 'Table Mountain Backdrop · Lush Green Seam',
    recommendedPitch: 'green',
    standTheme: 'mountain',
    standColorPrimary: '#15803d',
    standColorSecondary: '#fde047',
    turfTintEven: '#156a36',
    turfTintOdd: '#125a2e',
    boundaryStretchX: 0.97,
    boundaryStretchY: 1.0,
  },
  {
    id: 'wanderers',
    name: 'The Wanderers Stadium',
    shortName: 'Wanderers',
    city: 'Johannesburg',
    country: 'South Africa',
    region: 'africa',
    capacityLabel: '34,000',
    signatureTrait: 'The Bullring · High-Altitude Pace & Steep Tiers',
    recommendedPitch: 'hard',
    standTheme: 'bullring',
    standColorPrimary: '#991b1b',
    standColorSecondary: '#fbbf24',
    turfTintEven: '#145a31',
    turfTintOdd: '#104927',
    boundaryStretchX: 0.97,
    boundaryStretchY: 0.99,
  },
  {
    id: 'kensington_oval',
    name: 'Kensington Oval',
    shortName: 'Kensington Oval',
    city: 'Bridgetown',
    country: 'West Indies',
    region: 'americas',
    capacityLabel: '28,000',
    signatureTrait: 'Caribbean Coral Stands · Sea Breeze & Pace',
    recommendedPitch: 'hard',
    standTheme: 'caribbean',
    standColorPrimary: '#7f1d1d',
    standColorSecondary: '#22d3ee',
    turfTintEven: '#156737',
    turfTintOdd: '#12562d',
    boundaryStretchX: 0.99,
    boundaryStretchY: 0.97,
  },
  {
    id: 'gaddafi',
    name: 'Gaddafi Stadium',
    shortName: 'Gaddafi',
    city: 'Lahore',
    country: 'Pakistan',
    region: 'asia',
    capacityLabel: '27,000',
    signatureTrait: 'Mughal Arch Colonnade · Flat Batting Deck',
    recommendedPitch: 'hard',
    standTheme: 'mughal_arch',
    standColorPrimary: '#9a3412',
    standColorSecondary: '#fcd34d',
    turfTintEven: '#166033',
    turfTintOdd: '#12502a',
    boundaryStretchX: 1.0,
    boundaryStretchY: 1.0,
  },
  {
    id: 'galle',
    name: 'Galle International Stadium',
    shortName: 'Galle Fort',
    city: 'Galle',
    country: 'Sri Lanka',
    region: 'asia',
    capacityLabel: '35,000',
    signatureTrait: 'Dutch Fort Ramparts · Indian Ocean Spin',
    recommendedPitch: 'dry',
    standTheme: 'fort',
    standColorPrimary: '#78350f',
    standColorSecondary: '#38bdf8',
    turfTintEven: '#166337',
    turfTintOdd: '#13532d',
    boundaryStretchX: 0.98,
    boundaryStretchY: 0.98,
  },
  {
    id: 'basin_reserve',
    name: 'Basin Reserve',
    shortName: 'Basin Reserve',
    city: 'Wellington',
    country: 'New Zealand',
    region: 'oceania',
    capacityLabel: '11,600',
    signatureTrait: 'Lush Grass Banks · Blustery Wellington Swing',
    recommendedPitch: 'green',
    standTheme: 'grass_bank',
    standColorPrimary: '#166534',
    standColorSecondary: '#f8fafc',
    turfTintEven: '#166c38',
    turfTintOdd: '#12592e',
    boundaryStretchX: 1.0,
    boundaryStretchY: 0.96,
  },
  {
    id: 'dubai',
    name: 'Dubai International Stadium',
    shortName: 'Dubai Ring',
    city: 'Dubai',
    country: 'UAE',
    region: 'asia',
    capacityLabel: '25,000',
    signatureTrait: 'Ring of Fire Canopy · Dew-Kissed Night Finishes',
    recommendedPitch: 'dry',
    standTheme: 'desert_ring',
    standColorPrimary: '#b45309',
    standColorSecondary: '#fef08a',
    turfTintEven: '#155e33',
    turfTintOdd: '#114f2b',
    boundaryStretchX: 1.0,
    boundaryStretchY: 1.0,
  },
];

export const STADIUM_REGION_LABELS: Array<{ id: StadiumRegion; label: string }> = [
  { id: 'all', label: 'All World' },
  { id: 'asia', label: 'Asia' },
  { id: 'europe', label: 'Europe' },
  { id: 'oceania', label: 'Oceania' },
  { id: 'africa', label: 'Africa' },
  { id: 'americas', label: 'Americas' },
];

export const DEFAULT_STADIUM_ID: StadiumId = 'lords';

export function isValidStadiumId(id: string | null | undefined): id is StadiumId {
  return Boolean(id && WORLD_STADIUMS.some((s) => s.id === id));
}

export function getStadiumById(id?: string | null): StadiumInfo {
  const found = WORLD_STADIUMS.find((s) => s.id === id);
  return found ?? WORLD_STADIUMS[0];
}

export function filterStadiumsByRegion(region: StadiumRegion): StadiumInfo[] {
  if (region === 'all') return WORLD_STADIUMS;
  return WORLD_STADIUMS.filter((s) => s.region === region);
}

export function getDefaultStadiumIdForTeam(teamId?: string | null): StadiumId {
  switch (teamId) {
    case 'ind':
    case 'mi':
      return 'wankhede';
    case 'kkr':
      return 'eden_gardens';
    case 'gt':
      return 'narendra_modi';
    case 'aus':
      return 'mcg';
    case 'eng':
      return 'lords';
    case 'sa':
      return 'newlands';
    case 'nz':
      return 'basin_reserve';
    case 'pak':
      return 'gaddafi';
    case 'sl':
      return 'galle';
    case 'wi':
      return 'kensington_oval';
    default:
      return 'eden_gardens';
  }
}

export function resolveStadiumFromVenue(venue?: string | null, homeTeamId?: string | null): StadiumId {
  const v = (venue ?? '').toLowerCase();
  if (!v) return getDefaultStadiumIdForTeam(homeTeamId);
  if (v.includes("lord's") || v.includes('lords')) return 'lords';
  if (v.includes('the oval') || v.includes('oval, london') || v.includes('kennington')) return 'the_oval';
  if (v.includes('mcg') || v.includes('melbourne')) return 'mcg';
  if (v.includes('scg') || v.includes('sydney')) return 'scg';
  if (v.includes('eden gardens') || v.includes('kolkata')) return 'eden_gardens';
  if (v.includes('wankhede') || v.includes('mumbai')) return 'wankhede';
  if (v.includes('narendra modi') || v.includes('ahmedabad')) return 'narendra_modi';
  if (v.includes('newlands') || v.includes('cape town')) return 'newlands';
  if (v.includes('wanderers') || v.includes('johannesburg') || v.includes('centurion')) return 'wanderers';
  if (v.includes('kensington') || v.includes('bridgetown') || v.includes('barbados')) return 'kensington_oval';
  if (v.includes('gaddafi') || v.includes('lahore')) return 'gaddafi';
  if (v.includes('galle')) return 'galle';
  if (v.includes('basin reserve') || v.includes('wellington')) return 'basin_reserve';
  if (v.includes('dubai')) return 'dubai';
  return getDefaultStadiumIdForTeam(homeTeamId);
}

export function getStadiumPitchLabel(pitch: PitchCondition): string {
  if (pitch === 'green') return 'Seam & Swing';
  if (pitch === 'dry') return 'Spin & Turn';
  return 'True Bounce';
}

export function loadSavedStadiumId(): StadiumId {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return DEFAULT_STADIUM_ID;
    const raw = window.localStorage.getItem(STADIUM_STORAGE_KEY);
    return isValidStadiumId(raw) ? raw : DEFAULT_STADIUM_ID;
  } catch {
    return DEFAULT_STADIUM_ID;
  }
}

export function saveSelectedStadiumId(stadiumId: StadiumId): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(STADIUM_STORAGE_KEY, stadiumId);
  } catch {
    // Ignore storage errors
  }
}

// Demo people around Daffodil Smart City (DIU) for showing the app: npm run seed:demo -w server
// Nothing here is a real person. The ID cards are clearly marked as samples.

export const DIU = { name: 'Daffodil Smart City', lat: 23.8791, lng: 90.3215 };

export interface DemoPerson {
  name: string;
  phone: string;
  woman?: boolean;
}

export interface DemoKarigor extends DemoPerson {
  area: string;
  serviceIds: string[];
  // false: waiting for the admin to check the ID card
  approved: boolean;
  experienceYears: number;
  ratingAvg: number;
  ratingCount: number;
  // jobs done in each service, in the same order as serviceIds
  jobs: number[];
  radiusKm: number;
  hours: { start: string; end: string };
}

export const DEMO_CUSTOMERS: DemoPerson[] = [
  { name: 'Rafiq Ahmed', phone: '01810000001' },
  { name: 'Nadia Islam', phone: '01810000002', woman: true },
];

const DAY = { start: '07:00', end: '23:00' };
const LONG_DAY = { start: '06:00', end: '23:59' };
const SHOP_HOURS = { start: '08:00', end: '22:00' };

export const DEMO_KARIGORS: DemoKarigor[] = [
  // plumbers
  {
    name: 'Abdul Karim',
    phone: '01710000001',
    area: 'Khagan',
    serviceIds: ['plumber'],
    approved: true,
    experienceYears: 9,
    ratingAvg: 4.8,
    ratingCount: 46,
    jobs: [112],
    radiusKm: 10,
    hours: LONG_DAY,
  },
  {
    name: 'Mizanur Rahman',
    phone: '01710000002',
    area: 'Akran',
    serviceIds: ['plumber', 'gas-fitter'],
    approved: true,
    experienceYears: 12,
    ratingAvg: 4.6,
    ratingCount: 38,
    jobs: [74, 29],
    radiusKm: 12,
    hours: DAY,
  },
  {
    name: 'Shahin Alam',
    phone: '01710000003',
    area: 'Ashulia',
    serviceIds: ['plumber'],
    approved: true,
    experienceYears: 5,
    ratingAvg: 4.5,
    ratingCount: 17,
    jobs: [41],
    radiusKm: 8,
    hours: SHOP_HOURS,
  },
  {
    name: 'Rubel Hossain',
    phone: '01710000004',
    area: 'Kumkumari',
    serviceIds: ['plumber'],
    approved: false,
    experienceYears: 3,
    ratingAvg: 0,
    ratingCount: 0,
    jobs: [0],
    radiusKm: 8,
    hours: DAY,
  },
  // electricians
  {
    name: 'Jahid Hasan',
    phone: '01710000005',
    area: 'Chandgaon',
    serviceIds: ['electrician'],
    approved: true,
    experienceYears: 8,
    ratingAvg: 4.9,
    ratingCount: 52,
    jobs: [131],
    radiusKm: 10,
    hours: LONG_DAY,
  },
  {
    name: 'Masud Rana',
    phone: '01710000006',
    area: 'Khagan',
    serviceIds: ['electrician', 'ac-repair'],
    approved: true,
    experienceYears: 10,
    ratingAvg: 4.7,
    ratingCount: 33,
    jobs: [68, 37],
    radiusKm: 12,
    hours: DAY,
  },
  {
    name: 'Tanvir Ahmed',
    phone: '01710000007',
    area: 'Gouripur',
    serviceIds: ['electrician'],
    approved: true,
    experienceYears: 4,
    ratingAvg: 4.4,
    ratingCount: 12,
    jobs: [27],
    radiusKm: 8,
    hours: SHOP_HOURS,
  },
  {
    name: 'Habibur Rahman',
    phone: '01710000008',
    area: 'Zirabo',
    serviceIds: ['electrician'],
    approved: false,
    experienceYears: 6,
    ratingAvg: 0,
    ratingCount: 0,
    jobs: [0],
    radiusKm: 10,
    hours: DAY,
  },
  // painters
  {
    name: 'Kamal Uddin',
    phone: '01710000009',
    area: 'Birulia',
    serviceIds: ['painter'],
    approved: true,
    experienceYears: 15,
    ratingAvg: 4.8,
    ratingCount: 41,
    jobs: [96],
    radiusKm: 15,
    hours: DAY,
  },
  {
    name: 'Nazrul Islam',
    phone: '01710000010',
    area: 'Kumkumari',
    serviceIds: ['painter'],
    approved: true,
    experienceYears: 7,
    ratingAvg: 4.5,
    ratingCount: 22,
    jobs: [48],
    radiusKm: 10,
    hours: SHOP_HOURS,
  },
  {
    name: 'Delwar Hossain',
    phone: '01710000011',
    area: 'Akran',
    serviceIds: ['painter', 'carpenter'],
    approved: true,
    experienceYears: 11,
    ratingAvg: 4.6,
    ratingCount: 29,
    jobs: [35, 44],
    radiusKm: 12,
    hours: DAY,
  },
  {
    name: 'Faruk Ahmed',
    phone: '01710000012',
    area: 'Ashulia',
    serviceIds: ['painter'],
    approved: false,
    experienceYears: 2,
    ratingAvg: 0,
    ratingCount: 0,
    jobs: [0],
    radiusKm: 8,
    hours: DAY,
  },
  // gas fitters
  {
    name: 'Jamal Mia',
    phone: '01710000013',
    area: 'Gouripur',
    serviceIds: ['gas-fitter'],
    approved: true,
    experienceYears: 13,
    ratingAvg: 4.9,
    ratingCount: 36,
    jobs: [88],
    radiusKm: 10,
    hours: LONG_DAY,
  },
  {
    name: 'Saiful Islam',
    phone: '01710000014',
    area: 'Chandgaon',
    serviceIds: ['gas-fitter'],
    approved: true,
    experienceYears: 6,
    ratingAvg: 4.4,
    ratingCount: 15,
    jobs: [32],
    radiusKm: 8,
    hours: DAY,
  },
  {
    name: 'Babul Sheikh',
    phone: '01710000015',
    area: 'Khagan',
    serviceIds: ['gas-fitter'],
    approved: false,
    experienceYears: 4,
    ratingAvg: 0,
    ratingCount: 0,
    jobs: [0],
    radiusKm: 8,
    hours: DAY,
  },
  // AC repair
  {
    name: 'Arif Hossain',
    phone: '01710000016',
    area: 'Daffodil Smart City',
    serviceIds: ['ac-repair'],
    approved: true,
    experienceYears: 7,
    ratingAvg: 4.7,
    ratingCount: 26,
    jobs: [59],
    radiusKm: 10,
    hours: LONG_DAY,
  },
  {
    name: 'Rakib Hasan',
    phone: '01710000017',
    area: 'Ashulia',
    serviceIds: ['ac-repair'],
    approved: true,
    experienceYears: 5,
    ratingAvg: 4.5,
    ratingCount: 19,
    jobs: [40],
    radiusKm: 12,
    hours: SHOP_HOURS,
  },
  {
    name: 'Imran Kabir',
    phone: '01710000018',
    area: 'Zirabo',
    serviceIds: ['ac-repair'],
    approved: false,
    experienceYears: 3,
    ratingAvg: 0,
    ratingCount: 0,
    jobs: [0],
    radiusKm: 10,
    hours: DAY,
  },
  // carpenters
  {
    name: 'Monir Hossain',
    phone: '01710000019',
    area: 'Kumkumari',
    serviceIds: ['carpenter'],
    approved: true,
    experienceYears: 14,
    ratingAvg: 4.8,
    ratingCount: 39,
    jobs: [92],
    radiusKm: 10,
    hours: DAY,
  },
  {
    name: 'Liton Das',
    phone: '01710000020',
    area: 'Birulia',
    serviceIds: ['carpenter'],
    approved: true,
    experienceYears: 6,
    ratingAvg: 4.5,
    ratingCount: 18,
    jobs: [37],
    radiusKm: 12,
    hours: LONG_DAY,
  },
  {
    name: 'Alamgir Kabir',
    phone: '01710000021',
    area: 'Gouripur',
    serviceIds: ['carpenter'],
    approved: false,
    experienceYears: 9,
    ratingAvg: 0,
    ratingCount: 0,
    jobs: [0],
    radiusKm: 8,
    hours: DAY,
  },
  // cleaners
  {
    name: 'Rina Akter',
    phone: '01710000022',
    woman: true,
    area: 'Khagan',
    serviceIds: ['cleaner'],
    approved: true,
    experienceYears: 6,
    ratingAvg: 4.9,
    ratingCount: 44,
    jobs: [103],
    radiusKm: 8,
    hours: SHOP_HOURS,
  },
  {
    name: 'Shirin Begum',
    phone: '01710000023',
    woman: true,
    area: 'Akran',
    serviceIds: ['cleaner'],
    approved: true,
    experienceYears: 8,
    ratingAvg: 4.6,
    ratingCount: 27,
    jobs: [64],
    radiusKm: 10,
    hours: DAY,
  },
  {
    name: 'Salma Khatun',
    phone: '01710000024',
    woman: true,
    area: 'Chandgaon',
    serviceIds: ['cleaner'],
    approved: true,
    experienceYears: 4,
    ratingAvg: 4.4,
    ratingCount: 14,
    jobs: [30],
    radiusKm: 8,
    hours: LONG_DAY,
  },
  {
    name: 'Morium Begum',
    phone: '01710000025',
    woman: true,
    area: 'Ashulia',
    serviceIds: ['cleaner'],
    approved: false,
    experienceYears: 2,
    ratingAvg: 0,
    ratingCount: 0,
    jobs: [0],
    radiusKm: 8,
    hours: DAY,
  },
  // people who do two kinds of work
  {
    name: 'Nurul Amin',
    phone: '01710000026',
    area: 'Daffodil Smart City',
    serviceIds: ['electrician', 'plumber'],
    approved: true,
    experienceYears: 9,
    ratingAvg: 4.6,
    ratingCount: 31,
    jobs: [52, 26],
    radiusKm: 10,
    hours: DAY,
  },
  {
    name: 'Hasan Mahmud',
    phone: '01710000027',
    area: 'Zirabo',
    serviceIds: ['ac-repair', 'electrician'],
    approved: true,
    experienceYears: 7,
    ratingAvg: 4.5,
    ratingCount: 21,
    jobs: [45, 33],
    radiusKm: 15,
    hours: DAY,
  },
];

// filled in the profile but have not uploaded the NID photo yet,
// so the admin can't approve them until they do
export const DEMO_NO_NID: DemoKarigor[] = [
  {
    name: 'Sumon Mia',
    phone: '01710000028',
    area: 'Kumkumari',
    serviceIds: ['plumber'],
    approved: false,
    experienceYears: 4,
    ratingAvg: 0,
    ratingCount: 0,
    jobs: [0],
    radiusKm: 8,
    hours: DAY,
  },
  {
    name: 'Rasel Ahmed',
    phone: '01710000029',
    area: 'Ashulia',
    serviceIds: ['electrician'],
    approved: false,
    experienceYears: 6,
    ratingAvg: 0,
    ratingCount: 0,
    jobs: [0],
    radiusKm: 10,
    hours: SHOP_HOURS,
  },
  {
    name: 'Kawsar Hamid',
    phone: '01710000030',
    area: 'Khagan',
    serviceIds: ['ac-repair'],
    approved: false,
    experienceYears: 3,
    ratingAvg: 0,
    ratingCount: 0,
    jobs: [0],
    radiusKm: 10,
    hours: DAY,
  },
  {
    name: 'Jasim Uddin',
    phone: '01710000031',
    area: 'Akran',
    serviceIds: ['carpenter', 'painter'],
    approved: false,
    experienceYears: 8,
    ratingAvg: 0,
    ratingCount: 0,
    jobs: [0, 0],
    radiusKm: 12,
    hours: DAY,
  },
  {
    name: 'Sharmin Akter',
    phone: '01710000032',
    woman: true,
    area: 'Gouripur',
    serviceIds: ['cleaner'],
    approved: false,
    experienceYears: 2,
    ratingAvg: 0,
    ratingCount: 0,
    jobs: [0],
    radiusKm: 8,
    hours: SHOP_HOURS,
  },
];

// only signed up: they still have to fill in the profile and upload the NID photo
export const DEMO_SIGNED_UP: DemoPerson[] = [
  { name: 'Polash Sarkar', phone: '01710000033' },
  { name: 'Bilal Hossain', phone: '01710000034' },
];

// every day of the week, so the demo works on any day
export const DEMO_WORKING_DAYS = [0, 1, 2, 3, 4, 5, 6];

// spread people a few hundred metres around the area centre, the same way on every run
export function demoSpot(area: { lat: number; lng: number }, index: number) {
  const lat = area.lat + ((index % 3) - 1) * 0.004;
  const lng = area.lng + ((Math.floor(index / 3) % 3) - 1) * 0.004;
  return { lat: Math.round(lat * 1e6) / 1e6, lng: Math.round(lng * 1e6) / 1e6 };
}

// most skills of each service; the first one is left out for every third person so lists differ
export function demoSkills(serviceSkills: string[][], index: number) {
  return serviceSkills.flatMap((skills) =>
    index % 3 === 2 && skills.length > 4 ? skills.slice(1) : skills,
  );
}

const SKIN = ['d08b5b', 'ae5d29', 'edb98a', '614335'];
const MAN_HAIR = ['shortFlat', 'shortRound', 'shortWaved', 'theCaesar', 'sides', 'shortCurly'];
const BEARD = ['beardLight', 'beardMedium', 'moustacheFancy'];
const SHIRT = ['shirtCrewNeck', 'collarAndSweater', 'shirtVNeck', 'hoodie', 'blazerAndShirt'];
const SCARF = ['25557c', '3c4f5c', '929598', 'ff488e', '65c9ff'];
const BACKGROUND = ['b6e3f4', 'c0aede', 'd1d4f9', 'ffd5dc', 'ffdfbf'];

// a free cartoon face from DiceBear (avataaars style); the seed copies it into Cloudinary
export function demoAvatarUrl(person: DemoPerson, index: number) {
  const pick = <T>(list: T[], shift = 0) => list[(index + shift) % list.length]!;
  const params = new URLSearchParams({
    seed: `demo-${index}`,
    size: '256',
    radius: '50',
    skinColor: pick(SKIN),
    backgroundColor: pick(BACKGROUND, 2),
    clothing: pick(SHIRT, 1),
    eyes: index % 2 === 0 ? 'happy' : 'default',
    eyebrows: 'defaultNatural',
    mouth: 'smile',
    accessoriesProbability: '0',
  });
  if (person.woman) {
    params.set('top', 'hijab');
    params.set('hatColor', pick(SCARF));
    params.set('facialHairProbability', '0');
  } else {
    params.set('top', pick(MAN_HAIR));
    params.set('hairColor', '2c1b18');
    params.set('facialHair', pick(BEARD));
    params.set('facialHairColor', '2c1b18');
    params.set('facialHairProbability', index % 4 === 3 ? '0' : '100');
  }
  return `https://api.dicebear.com/9.x/avataaars/png?${params.toString()}`;
}

function escapeXml(text: string) {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

// a made-up ID card picture for testing the admin check; it is not a real document
export function sampleIdCardSvg(person: DemoPerson, index: number) {
  const number = `DEMO ${String(1000 + index).padStart(4, '0')} ${person.phone.slice(-4)}`;
  const born = `${String((index % 27) + 1).padStart(2, '0')} ${
    ['Jan', 'Mar', 'May', 'Jul', 'Sep', 'Nov'][index % 6]
  } ${1980 + (index % 18)}`;
  const name = escapeXml(person.name);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="860" height="540" viewBox="0 0 860 540">
  <rect width="860" height="540" rx="28" fill="#f4f8f5"/>
  <rect x="10" y="10" width="840" height="520" rx="22" fill="none" stroke="#2e6b55" stroke-width="4"/>
  <rect x="10" y="10" width="840" height="86" rx="22" fill="#2e6b55"/>
  <rect x="10" y="70" width="840" height="26" fill="#2e6b55"/>
  <text x="430" y="52" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="30" font-weight="700" fill="#ffffff">SAMPLE ID CARD</text>
  <text x="430" y="82" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="18" fill="#d9efe5">For testing the Karigor app only. Not a real document.</text>
  <rect x="48" y="130" width="200" height="240" rx="14" fill="#dfe9e3" stroke="#9fbfb0" stroke-width="2"/>
  <circle cx="148" cy="215" r="52" fill="#9fbfb0"/>
  <path d="M68 360 C 72 290, 112 270, 148 270 C 184 270, 224 290, 228 360 Z" fill="#9fbfb0"/>
  <g font-family="Arial, Helvetica, sans-serif" fill="#1e1e20">
    <text x="290" y="160" font-size="18" fill="#5b6b63">Name</text>
    <text x="290" y="196" font-size="34" font-weight="700">${name}</text>
    <text x="290" y="246" font-size="18" fill="#5b6b63">Date of birth</text>
    <text x="290" y="278" font-size="26">${born}</text>
    <text x="290" y="328" font-size="18" fill="#5b6b63">ID number</text>
    <text x="290" y="362" font-size="28" font-weight="700" letter-spacing="2">${number}</text>
  </g>
  <rect x="48" y="410" width="764" height="80" rx="12" fill="#fff3d6" stroke="#e0b84a" stroke-width="2"/>
  <text x="430" y="460" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="22" font-weight="700" fill="#8a5a00">SAMPLE · DEMO DATA · DO NOT USE AS IDENTITY</text>
  <text x="560" y="330" text-anchor="middle" transform="rotate(-18 560 330)" font-family="Arial, Helvetica, sans-serif" font-size="120" font-weight="800" fill="#c0392b" fill-opacity="0.12">SAMPLE</text>
</svg>`;
}

import type { EventCategory, EventStatus } from '../utils/validation.ts';

function futureIsoDate(daysFromNow: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString().slice(0, 10);
}

export interface SeedEventSpec {
  title: string;
  description: string;
  category: EventCategory;
  posterUrl: string;
  date: string;
  startTime: string;
  endTime: string;
  venue: string;
  registrationDeadline: string;
  maxParticipants: number;
  registeredCount: number;
  organizer: string;
  isFree: boolean;
  price: number;
  featured: boolean;
  rules: string[];
  status: EventStatus;
}

export const SEED_EVENTS: SeedEventSpec[] = [
  {
    title: 'Horizon Hack 2026: 36-Hour Campus Buildathon',
    description:
      'An intensive overnight engineering marathon bringing together student developers, designers, and hardware builders to prototype impactful campus and civic solutions. Mentors from partner engineering teams will host architecture reviews throughout the night.',
    category: 'Hackathons',
    posterUrl: '/src/assets/images/poster_hackathon_1797094360259.jpg',
    date: futureIsoDate(5),
    startTime: '09:00',
    endTime: '21:00',
    venue: 'North Atrium Innovation Hall',
    registrationDeadline: futureIsoDate(4),
    maxParticipants: 180,
    registeredCount: 142,
    organizer: 'ACM Student Chapter',
    isFree: true,
    price: 0,
    featured: true,
    rules: [
      'Teams of 2 to 4 enrolled students; cross-department teams encouraged.',
      'All source code and hardware schematics must be created during the 36-hour window.',
      'Bring a valid student ID card and personal laptop for check-in.',
    ],
    status: 'upcoming',
  },
  {
    title: 'Autonomous Systems & Robotics Showcase',
    description:
      'Live obstacle navigation trials, inverse-kinematics arm precision demos, and technical teardown sessions led by the University Robotics Collective. Inspect rover telemetry pipelines and compete in the mini-autonomous sprint.',
    category: 'Technical',
    posterUrl: '/src/assets/images/poster_robotics_1797094360259.jpg',
    date: futureIsoDate(8),
    startTime: '14:00',
    endTime: '18:30',
    venue: 'Mechatronics Lab, Block C',
    registrationDeadline: futureIsoDate(7),
    maxParticipants: 90,
    registeredCount: 64,
    organizer: 'Robotics & Automation Society',
    isFree: true,
    price: 0,
    featured: true,
    rules: [
      'Safety goggles are provided at lab entry and must be worn near active test rigs.',
      'Autonomous challenge entrants must submit firmware safety checklists 24 hours prior.',
    ],
    status: 'upcoming',
  },
  {
    title: 'Solstice Twilight Amphitheater & Cultural Gala',
    description:
      'Our flagship evening celebration of live student ensembles, contemporary choreography, acoustic sets, and visual stage design under the open sky at the Central Campus Amphitheater.',
    category: 'Cultural',
    posterUrl: '/src/assets/images/poster_cultural_night_1797094361387.jpg',
    date: futureIsoDate(11),
    startTime: '18:30',
    endTime: '22:30',
    venue: 'Central Campus Amphitheater',
    registrationDeadline: futureIsoDate(10),
    maxParticipants: 450,
    registeredCount: 318,
    organizer: 'Student Cultural Council',
    isFree: false,
    price: 12,
    featured: true,
    rules: [
      'Digital entry pass from CampusConnect Dashboard is scanned at Gate A and Gate B.',
      'Outside professional tripods and flash photography are not permitted near the stage.',
    ],
    status: 'upcoming',
  },
  {
    title: 'Geometric Topology & Applied AI Symposium',
    description:
      'Faculty researchers and visiting industry engineers present recent advances in manifold learning, structured reasoning systems, and verifiable software pipelines, followed by a Q&A colloquium.',
    category: 'Seminars',
    posterUrl: '/src/assets/images/poster_hackathon_1797094360259.jpg',
    date: futureIsoDate(6),
    startTime: '10:30',
    endTime: '13:00',
    venue: 'Turing Lecture Auditorium 101',
    registrationDeadline: futureIsoDate(5),
    maxParticipants: 220,
    registeredCount: 155,
    organizer: 'Department of Computer Science',
    isFree: true,
    price: 0,
    featured: false,
    rules: [
      'Doors close 10 minutes after keynote start to avoid audio disruption.',
      'Attendance certificates are issued to registered participants who check in.',
    ],
    status: 'upcoming',
  },
  {
    title: 'Founders Studio: Zero-to-One Startup Pitch Night',
    description:
      'Twelve student-founded teams present early product prototypes and unit-economics models to alumni venture partners and incubator directors for micro-grant funding and studio workspace fellowships.',
    category: 'Entrepreneurship',
    posterUrl: '/src/assets/images/poster_startup_pitch_1797094360663.jpg',
    date: futureIsoDate(14),
    startTime: '17:00',
    endTime: '20:30',
    venue: 'Founders Glass Pavilion',
    registrationDeadline: futureIsoDate(12),
    maxParticipants: 110,
    registeredCount: 79,
    organizer: 'Venture & Innovation Cell',
    isFree: true,
    price: 0,
    featured: false,
    rules: [
      'Pitching teams have strictly 5 minutes for live demonstration and 3 minutes for panel Q&A.',
      'Audience seats are reserved on a first-registered basis.',
    ],
    status: 'upcoming',
  },
  {
    title: 'Inter-Collegiate Arena Esports & Athletics Finals',
    description:
      'Championship bracket finals inside the main university arena featuring collegiate tactical esports squads, live shoutcasting, and inter-hostel indoor athletic exhibition matches.',
    category: 'Sports',
    posterUrl: '/src/assets/images/poster_sports_esports_1797094360361.jpg',
    date: futureIsoDate(17),
    startTime: '15:00',
    endTime: '21:00',
    venue: 'University Indoor Arena',
    registrationDeadline: futureIsoDate(15),
    maxParticipants: 320,
    registeredCount: 210,
    organizer: 'Varsity Sports & Esports Guild',
    isFree: false,
    price: 8,
    featured: false,
    rules: [
      'Players must arrive 45 minutes prior to bracket lock for peripheral verification.',
      'Standard collegiate sportsmanship code applies across all arena seating.',
    ],
    status: 'upcoming',
  },
  {
    title: 'Full-Stack WebGL & Interactive Graphics Workshop',
    description:
      'Hands-on engineering workshop covering PBR materials, shader uniforms, and real-time 3D scene optimization in modern browsers. Participants leave with a deployed interactive 3D project.',
    category: 'Workshops',
    posterUrl: '/src/assets/images/poster_robotics_1797094360259.jpg',
    date: futureIsoDate(9),
    startTime: '13:30',
    endTime: '17:00',
    venue: 'Design & Graphics Studio 204',
    registrationDeadline: futureIsoDate(8),
    maxParticipants: 60,
    registeredCount: 48,
    organizer: 'Creative Computing Guild',
    isFree: true,
    price: 0,
    featured: false,
    rules: [
      'Basic familiarity with TypeScript or JavaScript is recommended.',
      'Bring a laptop with Node.js 20+ installed.',
    ],
    status: 'upcoming',
  },
  {
    title: 'Midnight Acoustic & Electronic Sessions',
    description:
      'An intimate late-evening showcase curated by campus sound engineers and student indie bands, pairing live acoustic instrumentation with modular synthesizer sets.',
    category: 'Music and Entertainment',
    posterUrl: '/src/assets/images/poster_cultural_night_1797094361387.jpg',
    date: futureIsoDate(21),
    startTime: '19:30',
    endTime: '23:00',
    venue: 'West Courtyard Stage',
    registrationDeadline: futureIsoDate(19),
    maxParticipants: 200,
    registeredCount: 112,
    organizer: 'Campus Music Collective',
    isFree: false,
    price: 5,
    featured: false,
    rules: [
      'Valid university ID required along with registration QR.',
      'Seating opens 30 minutes before the opening act.',
    ],
    status: 'upcoming',
  },
];

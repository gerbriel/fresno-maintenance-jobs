// Sample data used by `npm run demo` and by the unit tests. These are NOT real
// listings — they're clearly marked source "SAMPLE" so nobody mistakes them for
// live jobs. They exercise the filter (some are intentionally dropped: too
// low pay, remote, off-topic, out of area).

const iso = (daysAgo) => new Date(Date.now() - daysAgo * 86400000).toISOString();

export const DEMO_JOBS = [
  {
    id: 'sample-1', title: 'Industrial Maintenance Technician',
    company: 'Central Valley Food Processing', location: 'Fresno, CA',
    url: 'https://example.com/apply/1', source: 'SAMPLE', postedAt: iso(1),
    description: 'Troubleshoot and repair production machinery, PLC-controlled equipment, and conveyor systems. Welding a plus.',
    salaryText: '$31/hr', hourlyMin: 31, hourlyMax: 34, wageKnown: true, remote: false,
  },
  {
    id: 'sample-2', title: 'Facilities Maintenance Mechanic',
    company: 'Clovis Unified School District', location: 'Clovis, CA',
    url: 'https://example.com/apply/2', source: 'SAMPLE', postedAt: iso(2),
    description: 'General building maintenance: electrical, plumbing, HVAC, and preventive maintenance across district sites.',
    salaryText: '$27–$33/hr', hourlyMin: 27, hourlyMax: 33, wageKnown: true, remote: false,
  },
  {
    id: 'sample-3', title: 'Maintenance Technician II',
    company: 'Fresno County', location: 'Fresno, CA',
    url: 'https://example.com/apply/3', source: 'SAMPLE', postedAt: iso(3),
    description: 'Journey-level facility maintenance for county buildings. Forklift and OSHA experience preferred.',
    salaryText: '$28.50/hr', hourlyMin: 28.5, hourlyMax: 28.5, wageKnown: true, remote: false,
  },
  {
    id: 'sample-4', title: 'HVAC/R Service Technician',
    company: 'Valley Air Mechanical', location: 'Fresno, CA',
    url: 'https://example.com/apply/4', source: 'SAMPLE', postedAt: iso(0),
    description: 'Install and service commercial refrigeration and HVAC. EPA cert required. Company truck provided.',
    salaryText: '$30–$42/hr', hourlyMin: 30, hourlyMax: 42, wageKnown: true, remote: false,
  },
  {
    id: 'sample-5', title: 'Maintenance Welder / Fabricator',
    company: 'Sanger Steel Works', location: 'Sanger, CA',
    url: 'https://example.com/apply/5', source: 'SAMPLE', postedAt: iso(5),
    description: 'MIG/TIG welding, light fabrication, and repair of plant equipment.',
    salaryText: '$26–$32/hr', hourlyMin: 26, hourlyMax: 32, wageKnown: true, remote: false,
  },
  {
    id: 'sample-6', title: 'Building Maintenance Worker',
    company: 'Fresno Housing Authority', location: 'Fresno, CA',
    url: 'https://example.com/apply/6', source: 'SAMPLE', postedAt: iso(7),
    description: 'Turnover repairs, appliance installs, drywall, painting, and general upkeep of housing units.',
    salaryText: undefined, hourlyMin: null, hourlyMax: null, wageKnown: false, remote: false,
  },
  {
    id: 'sample-7', title: 'Preventive Maintenance Technician (Night Shift)',
    company: 'Ruiz Foods', location: 'Dinuba, CA',
    url: 'https://example.com/apply/7', source: 'SAMPLE', postedAt: iso(4),
    description: 'Preventive maintenance on packaging and processing lines. $2/hr shift differential.',
    salaryText: '$29/hr', hourlyMin: 29, hourlyMax: 35, wageKnown: true, remote: false,
  },
  {
    id: 'sample-8', title: 'Groundskeeper / Grounds Maintenance',
    company: 'Fresno State', location: 'Fresno, CA',
    url: 'https://example.com/apply/8', source: 'SAMPLE', postedAt: iso(6),
    description: 'Maintain campus grounds, irrigation, and landscape equipment.',
    salaryText: '$25.75/hr', hourlyMin: 25.75, hourlyMax: 25.75, wageKnown: true, remote: false,
  },
  {
    id: 'sample-9', title: 'Forklift Mechanic / Maintenance Tech',
    company: 'West Coast Warehousing', location: 'Fresno, CA',
    url: 'https://example.com/apply/9', source: 'SAMPLE', postedAt: iso(2),
    description: 'Diagnose and repair forklifts and material-handling equipment.',
    salaryText: '$30/hr', hourlyMin: 30, hourlyMax: 30, wageKnown: true, remote: false,
  },
  {
    id: 'sample-10', title: 'Custodian / Facilities Support',
    company: 'Community Regional Medical Center', location: 'Fresno, CA',
    url: 'https://example.com/apply/10', source: 'SAMPLE', postedAt: iso(9),
    description: 'Facility cleaning and light maintenance support in a hospital setting.',
    salaryText: undefined, hourlyMin: null, hourlyMax: null, wageKnown: false, remote: false,
  },
  // ---- The following SHOULD be filtered out ----
  {
    id: 'sample-x1', title: 'Maintenance Helper', // too low pay
    company: 'Quick Lube Express', location: 'Fresno, CA',
    url: 'https://example.com/apply/x1', source: 'SAMPLE', postedAt: iso(1),
    description: 'Entry-level shop helper.',
    salaryText: '$18/hr', hourlyMin: 18, hourlyMax: 19, wageKnown: true, remote: false,
  },
  {
    id: 'sample-x2', title: 'Software Maintenance Engineer', // off-topic
    company: 'TechCorp', location: 'Fresno, CA',
    url: 'https://example.com/apply/x2', source: 'SAMPLE', postedAt: iso(1),
    description: 'Maintain backend software services.',
    salaryText: '$55/hr', hourlyMin: 55, hourlyMax: 60, wageKnown: true, remote: false,
  },
  {
    id: 'sample-x3', title: 'Remote Maintenance Coordinator', // remote
    company: 'National Facilities Inc', location: 'Remote',
    url: 'https://example.com/apply/x3', source: 'SAMPLE', postedAt: iso(1),
    description: 'Coordinate maintenance vendors from home.',
    salaryText: '$28/hr', hourlyMin: 28, hourlyMax: 30, wageKnown: true, remote: true,
  },
  {
    id: 'sample-x4', title: 'Maintenance Technician', // out of area
    company: 'Bay Area Logistics', location: 'Oakland, CA',
    url: 'https://example.com/apply/x4', source: 'SAMPLE', postedAt: iso(1),
    description: 'Facility maintenance in Oakland.',
    salaryText: '$34/hr', hourlyMin: 34, hourlyMax: 38, wageKnown: true, remote: false,
  },
];

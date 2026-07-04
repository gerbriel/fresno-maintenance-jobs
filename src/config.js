// Central configuration for the Fresno/Clovis maintenance-job scraper.
// Tuned to Ignacio's resume: 10+ yrs industrial/facilities maintenance,
// welding, forklift/OSHA, electrical & plumbing.

export const CONFIG = {
  // Minimum acceptable pay. Listings priced below this (when pay is known)
  // are dropped. Listings with NO posted pay are kept but flagged, because
  // many good in-person jobs simply don't publish a wage.
  minHourly: 25,
  includeUnknownWage: true,

  // Where to search. distanceMiles is how far out from Fresno to look.
  location: {
    where: 'Fresno, CA',
    distanceMiles: 40,
  },

  // Cities we consider "local / in-person" for the Fresno-Clovis area.
  // Used to sanity-check a listing's location string.
  localCities: [
    'fresno', 'clovis', 'madera', 'sanger', 'selma', 'kerman',
    'kingsburg', 'reedley', 'fowler', 'parlier', 'san joaquin',
    'mendota', 'firebaugh', 'chowchilla', 'dinuba', 'visalia',
  ],

  // Search phrases sent to each job source (one query per phrase, merged).
  searchTerms: [
    'maintenance technician',
    'facilities maintenance',
    'industrial maintenance',
    'maintenance mechanic',
    'building maintenance',
    'general maintenance',
    'preventive maintenance',
    'hvac technician',
    'groundskeeper',
    'custodian',
    'forklift',
    'welder',
  ],

  // A listing's TITLE must contain at least one of these to be considered
  // relevant. Matched as whole words (case-insensitive).
  relevanceKeywords: [
    'maintenance', 'facilities', 'facility', 'technician', 'tech',
    'mechanic', 'hvac', 'custodian', 'custodial', 'janitor', 'janitorial',
    'groundskeeper', 'grounds', 'electrician', 'plumber', 'plumbing',
    'industrial', 'millwright', 'repair', 'handyman', 'engineer',
    'forklift', 'welder', 'welding', 'fabricator', 'equipment',
    'utility', 'operator', 'refrigeration', 'boiler', 'installer',
    'groundsman', 'porter', 'housekeeping',
  ],

  // Hard excludes: if the TITLE contains any of these whole words, drop it.
  // Keeps out software/IT/medical/sales roles that share words like
  // "technician" or "engineer".
  negativeKeywords: [
    'software', 'developer', 'devops', 'database', 'cyber', 'network engineer',
    'systems engineer', 'application', 'data', 'qa', 'sql', 'cloud',
    'nurse', 'rn', 'medical', 'pharmacy', 'dental', 'physician',
    'sales', 'account executive', 'recruiter', 'insurance',
    'aircraft', 'aviation', 'avionics', 'flight',
    'remote', 'work from home', 'telecommute',
    'teacher', 'tutor', 'attorney', 'accountant', 'financial',
  ],

  // How many listings to keep in the final page.
  maxResults: 200,

  // Output directory (also what GitHub Pages publishes).
  outDir: 'public',

  // Branding shown on the page.
  candidateName: 'Ignacio',
  areaLabel: 'Fresno / Clovis',
};

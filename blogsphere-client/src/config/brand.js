/**
 * Brand Configuration
 * Change these values to rebrand the platform without touching components.
 */
const brand = {
  name: 'BlogSphere Mag',
  tagline: 'Where Ideas Find Their World',
  description:
    'Sourced guides to Odisha and Indian food, culture and festivals, and the traditional herbal plants of India.',
  // Home page <title> and meta description (also used by functions/_middleware.js and public/index.html).
  // No em or en dashes in user-facing text.
  homeTitle: 'BlogSphere Mag: Odisha and Indian Food, Culture and Herbs',
  homeDescription:
    'Sourced guides to Odisha and Indian food, festivals, arts and culture, and traditional herbal plants, written by a named author and updated when facts change.',
  // Public address of the site on your own domain (set REACT_APP_SITE_URL before building).
  // Used for canonical links and Open Graph URLs; falls back to the current origin.
  url: (process.env.REACT_APP_SITE_URL ||
    (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000')).replace(/\/+$/, ''),
  // Public contact address shown on Contact / Privacy / Terms pages
  email: process.env.REACT_APP_CONTACT_EMAIL || 'contact@blogspheremag.com',
  // Date the legal pages (Privacy, Terms, Cookies) were last reviewed - update when you edit them
  legalLastUpdated: 'November 11, 2026',
  // Your own social profiles. Icons only appear in the footer for the ones you set.
  social: {
    twitter: process.env.REACT_APP_SOCIAL_TWITTER || '',
    instagram: process.env.REACT_APP_SOCIAL_INSTAGRAM || '',
    linkedin: process.env.REACT_APP_SOCIAL_LINKEDIN || 'https://www.linkedin.com/company/blogspheremag/',
  },
  // Founder: used for schema.org author sameAs when the profile has no social links yet
  founder: {
    username: 'sairanjan',
    name: 'Sairanjan Biswal',
    // Shown on /about, the writer profile and article author cards (overrides the shorter profile bio)
    bio: 'Sairanjan Biswal is from Balasore, Odisha. He completed his MCA at NIIS Institute of Business Administration, Bhubaneswar, in 2026, and writes about Odisha and Indian food, culture and festivals, and traditional Indian herbal plants.',
    sameAs: ['https://www.linkedin.com/in/sairanjan-biswal/'],
  },
  // Revenue sharing, configurable by admin in Phase 7
  revenueShare: {
    writerPool: 70,   // % of eligible ad revenue distributed to writers
    platformShare: 30, // % retained by platform
  },
};

export default brand;

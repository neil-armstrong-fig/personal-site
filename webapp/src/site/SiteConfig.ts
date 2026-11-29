interface NavigationItem {
  href: string;
  label: string;
  // A different site opened in a new tab, styled to stand out from the section links.
  external?: boolean;
}

interface SocialLink {
  href: string;
  label: string;
}

interface SiteIdentity {
  baseCity: string;
  country: string;
  location: string;
  locationLabel: string;
  name: string;
  publicTitle: string;
}

interface SiteSocialLinks {
  github: SocialLink;
  instagram: SocialLink;
  linkedIn: SocialLink;
  strava: SocialLink;
}

interface ContactFormConfiguration {
  // The contact Worker, on its own Cloudflare custom domain because the apex is served by GitHub Pages.
  endpoint: string;
  // Public by design: the widget's site key. The matching secret lives only in the Worker.
  turnstileSiteKey: string;
}

interface EmployerReference {
  name: string;
  // The company's LinkedIn page, which is also what the Person structured data uses as the employer's `sameAs`.
  href: string;
}

interface SiteConfiguration {
  alternateSiteNames: readonly string[];
  contactForm: ContactFormConfiguration;
  description: string;
  formerEmployer: EmployerReference;
  identity: SiteIdentity;
  navigation: readonly NavigationItem[];
  origin: string;
  siteName: string;
  socialLinks: SiteSocialLinks;
  title: string;
}

const navigation: readonly NavigationItem[] = [
  {label: "Home", href: "/"},
  {label: "Software", href: "/software/"},
  {label: "Cycling", href: "/cycling/"},
  {label: "About", href: "/about/"},
  {label: "Contact", href: "/contact/"},
  {label: "Play Janggi", href: "https://janggi.neilarmstrong.dev/", external: true},
];

const baseCity = "London";
const country = "United Kingdom";
const name = "Neil Armstrong";

export const siteConfig = {
  alternateSiteNames: ["neilarmstrong.dev"],
  contactForm: {
    endpoint: "https://contact.neilarmstrong.dev/",
    turnstileSiteKey: "0x4AAAAAAFKqAHuA_va64uY7",
  },
  description: `${name} is a software architect based in ${baseCity} who builds new products, transforms critical systems, and leads teams with readable tests and AI-native engineering. He also cycles long trips.`,
  formerEmployer: {name: "Instil Software", href: "https://www.linkedin.com/company/instilhq"},
  identity: {
    baseCity,
    country,
    location: `${baseCity}, ${country}`,
    locationLabel: `${baseCity} / Belfast`,
    name,
    publicTitle: "Software architect and developer",
  },
  navigation,
  origin: "https://neilarmstrong.dev",
  siteName: name,
  socialLinks: {
    linkedIn: {label: "LinkedIn", href: "https://www.linkedin.com/in/neil-armstrong-dev/"},
    github: {label: "GitHub", href: "https://github.com/neil-armstrong-fig"},
    strava: {label: "Strava", href: "https://www.strava.com/athletes/105635309"},
    instagram: {label: "Instagram", href: "https://www.instagram.com/neil_armstrong_slf/"},
  },
  title: `${name} | Software Architect & Developer in ${baseCity}`,
} as const satisfies SiteConfiguration;

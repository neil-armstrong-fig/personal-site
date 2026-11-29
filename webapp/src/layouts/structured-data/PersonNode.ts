import {siteConfig} from "@src/site/SiteConfig";
import {absoluteUrl} from "@src/site/urls/AbsoluteUrl";
import {siteIdentifiers} from "@src/site/structured-data/SiteIdentifiers";
import type {JsonLdNode} from "@src/site/structured-data/types/JsonLdNode";
import portraitImageUrl from "@src/assets/portrait/neil-armstrong.jpg?url";

export function buildPersonNode(): JsonLdNode {
  return {
    "@type": "Person",
    "@id": siteIdentifiers.person,
    name: siteConfig.identity.name,
    jobTitle: siteConfig.identity.publicTitle,
    description: siteConfig.description,
    url: absoluteUrl("/"),
    image: absoluteUrl(portraitImageUrl),
    homeLocation: {"@type": "Place", name: siteConfig.identity.location},
    contactPoint: {"@type": "ContactPoint", contactType: "professional enquiries", url: absoluteUrl("/contact/")},
    // alumniOf is the schema.org property for a past organisation. worksFor would claim a current job.
    alumniOf: [
      {"@type": "CollegeOrUniversity", name: "Ulster University"},
      {"@type": "Organization", name: siteConfig.formerEmployer.name, sameAs: siteConfig.formerEmployer.href},
    ],
    sameAs: Object.values(siteConfig.socialLinks).map(link => link.href),
  };
}

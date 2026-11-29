import type {APIRoute} from "astro";

import {getHomepageContent} from "@src/pages/_components/homepage-content/GetHomepageContent";
import {homepageCopy} from "@src/pages/_components/homepage-content/HomepageCopy";
import {siteConfig} from "@src/site/SiteConfig";
import {absoluteUrl} from "@src/site/urls/AbsoluteUrl";

interface Entry {
  id: string;
  data: EntryCopy;
}

interface EntryCopy {
  title: string;
  summary: string;
}

export const GET: APIRoute = async () => {
  const {caseStudies, featuredProjects, featuredTrip, homepageBlogPosts} = await getHomepageContent();
  const sections = [
    `# ${siteConfig.identity.name}`,
    homepageCopy.introduction,
    homepageCopy.experience,
    `## ${homepageCopy.caseStudiesHeading}\n\n${caseStudies.map(entry => entryLine(entry, "software")).join("\n")}`,
  ];

  if (homepageBlogPosts.length > 0) {
    sections.push(
      `## ${homepageCopy.blogHeading}\n\n${homepageBlogPosts.map(entry => entryLine(entry, "blog")).join("\n")}`,
    );
  }

  sections.push(
    `## ${homepageCopy.projectsHeading}\n\n${featuredProjects.map(entry => entryLine(entry, "software")).join("\n")}`,
  );
  if (featuredTrip) sections.push(`## Cycling\n\n${entryLine(featuredTrip, "cycling")}`);

  sections.push(
    [
      "## Explore the site",
      "",
      `- [Software](${absoluteUrl("/software/")})`,
      `- [All cycling trips](${absoluteUrl("/cycling/")})`,
      `- [About](${absoluteUrl("/about/")})`,
      `- [Contact](${absoluteUrl("/contact/")})`,
      `- [Site index for agents](${absoluteUrl("/llms.txt")})`,
    ].join("\n"),
  );

  return new Response(`${sections.join("\n\n")}\n`, {headers: {"Content-Type": "text/markdown; charset=utf-8"}});
};

function entryLine({id, data}: Entry, section: string): string {
  const title = data.title.replace(/[\\[\]\\]/g, "\\$&");
  return `- [${title}](${absoluteUrl(`/${section}/${id}/`)}): ${data.summary.replace(/\s+/g, " ").trim()}`;
}

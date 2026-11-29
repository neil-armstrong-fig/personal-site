import {getPublishedBlogPosts} from "@src/content/blog/GetPublishedBlogPosts";
import {getPublishedProfessionalCaseStudies} from "@src/content/professional-case-study/GetPublishedProfessionalCaseStudies";
import {getPublishedProjects} from "@src/content/project/GetPublishedProjects";
import {getPublishedTrips} from "@src/content/trip/GetPublishedTrips";
import {selectHomepageBlogPosts} from "@src/pages/_components/featured-blog-posts/homepage-blog-posts/SelectHomepageBlogPosts";
import {selectHomepageCaseStudies} from "@src/pages/_components/featured-case-studies/homepage-case-studies/SelectHomepageCaseStudies";

interface HomepageContent {
  caseStudies: Awaited<ReturnType<typeof getPublishedProfessionalCaseStudies>>;
  featuredProjects: Awaited<ReturnType<typeof getPublishedProjects>>;
  featuredTrip: Awaited<ReturnType<typeof getPublishedTrips>>[number] | undefined;
  homepageBlogPosts: Awaited<ReturnType<typeof getPublishedBlogPosts>>;
}

export async function getHomepageContent(): Promise<HomepageContent> {
  const [caseStudies, projects, posts, trips] = await Promise.all([
    getPublishedProfessionalCaseStudies(),
    getPublishedProjects(),
    getPublishedBlogPosts(),
    getPublishedTrips(),
  ]);

  return {
    caseStudies: selectHomepageCaseStudies(caseStudies),
    featuredProjects: projects.filter(project => project.data.featured),
    featuredTrip: trips.find(trip => trip.data.featured),
    homepageBlogPosts: selectHomepageBlogPosts(posts),
  };
}

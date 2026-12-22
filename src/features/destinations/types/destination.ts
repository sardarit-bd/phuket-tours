export interface PublicDestination {
  id: string;
  name: string;
  slug: string;
  description: string;
  seoTitle: string;
  metaDescription: string;
  heroImage: string;
  isPublished: boolean;
  tourIds: string[];
  tourCount: number;
  publishedTourCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PublicDestinationsApiResponse {
  success: boolean;
  message?: string;
  data: PublicDestination[];
}

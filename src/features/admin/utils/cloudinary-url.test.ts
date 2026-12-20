import { describe, it, expect } from "vitest";
import {
  getOptimizedCloudinaryUrl,
  getMediaThumbnailUrl,
  getMediaPreviewUrl,
  getCardImageUrl,
  getHeroImageUrl,
  getGalleryThumbnailUrl,
  getGalleryImageUrl,
  getLightboxImageUrl,
} from "./cloudinary-url";

const MASTER_URL = "https://res.cloudinary.com/demo/image/upload/v1700000000/phukettours/sample.jpg";

describe("Cloudinary delivery presets", () => {
  it("generates standardized on-demand CDN URLs without altering stored master URLs", () => {
    expect(getMediaThumbnailUrl(MASTER_URL)).toContain("/c_fill,w_400,h_400,f_auto,q_auto,g_auto/");
    expect(getGalleryThumbnailUrl(MASTER_URL)).toContain("/c_fill,w_300,h_200,f_auto,q_auto,g_auto/");
    expect(getCardImageUrl(MASTER_URL)).toContain("/c_fill,w_640,h_360,f_auto,q_auto,g_auto/");
    expect(getMediaPreviewUrl(MASTER_URL)).toContain("/c_limit,w_1200,f_auto,q_auto/");
    expect(getGalleryImageUrl(MASTER_URL)).toContain("/c_limit,w_1200,f_auto,q_auto/");
    expect(getHeroImageUrl(MASTER_URL)).toContain("/c_limit,w_1600,f_auto,q_auto/");
    expect(getLightboxImageUrl(MASTER_URL)).toContain("/c_limit,w_1920,f_auto,q_auto/");
  });

  it("does not duplicate transformations when URL is already transformed", () => {
    const once = getCardImageUrl(MASTER_URL);
    const twice = getCardImageUrl(once);
    expect(twice).toBe(once);
  });

  it("safely returns non-Cloudinary URLs unaltered", () => {
    const external = "https://cdn.example.com/images/tour.jpg";
    expect(getOptimizedCloudinaryUrl(external, { width: 640 })).toBe(external);
    expect(getHeroImageUrl("/images/hero/local.jpg")).toBe("/images/hero/local.jpg");
    expect(getCardImageUrl(null)).toBe("");
  });
});

import * as React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { ManageDestinationsDialog } from "./manage-destinations-dialog";
import * as cloudinaryUploadModule from "../../utils/cloudinary-upload";

const mockUseGetAdminTourDestinationsQuery = vi.fn();
const mockUseGetAdminMinimalToursQuery = vi.fn();
const mockTriggerMinimalTours = vi.fn();
const mockCreateDestination = vi.fn();
const mockUpdateDestination = vi.fn();
const mockDeleteDestination = vi.fn();
const mockCreateSignature = vi.fn();
const mockConfirmMedia = vi.fn();

vi.mock("../../api/admin-api", () => ({
  useGetAdminTourDestinationsQuery: (...args: unknown[]) =>
    mockUseGetAdminTourDestinationsQuery(...args),
  useGetAdminMinimalToursQuery: (...args: unknown[]) =>
    mockUseGetAdminMinimalToursQuery(...args),
  useLazyGetAdminMinimalToursQuery: () => [mockTriggerMinimalTours],
  useCreateAdminTourDestinationMutation: () => [
    mockCreateDestination,
    { isLoading: false },
  ],
  useUpdateAdminTourDestinationMutation: () => [
    mockUpdateDestination,
    { isLoading: false },
  ],
  useDeleteAdminTourDestinationMutation: () => [
    mockDeleteDestination,
    { isLoading: false },
  ],
}));

vi.mock("../../api/admin-media-api", () => ({
  useCreateUploadSignatureMutation: () => [
    mockCreateSignature,
    { isLoading: false },
  ],
  useConfirmUploadedMediaMutation: () => [
    mockConfirmMedia,
    { isLoading: false },
  ],
}));

const existingDestination = {
  id: "dest-1",
  name: "Jet Ski Phuket",
  slug: "jet-ski-phuket",
  description: "Guided jet ski adventures in Phuket.",
  seoTitle: "Custom Jet Ski SEO Title",
  metaDescription: "Custom meta description for jet ski.",
  heroImage: "https://res.cloudinary.com/demo/image/upload/v1/jetski.jpg",
  isPublished: true,
  tourIds: ["tour-1"],
  tourCount: 1,
  publishedTourCount: 1,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-02T00:00:00.000Z",
};

describe("ManageDestinationsDialog (Simplified UX + Image Upload + Collapsed SEO)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseGetAdminTourDestinationsQuery.mockReturnValue({
      data: { data: [existingDestination] },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });
    mockUseGetAdminMinimalToursQuery.mockReturnValue({
      data: {
        data: {
          items: [
            { id: "tour-1", name: "5-Island Jet Ski", status: "PUBLISHED" },
            { id: "tour-2", name: "7-Island Jet Ski", status: "PUBLISHED" },
          ],
          pagination: {
            page: 1,
            limit: 20,
            total: 2,
            totalPages: 1,
            nextCursor: null,
            hasMore: false,
          },
        },
      },
      isLoading: false,
      isFetching: false,
    });
    mockTriggerMinimalTours.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({
        success: true,
        data: {
          items: [
            { id: "tour-1", name: "5-Island Jet Ski", status: "PUBLISHED" },
            { id: "tour-2", name: "7-Island Jet Ski", status: "PUBLISHED" },
          ],
          pagination: {
            page: 1,
            limit: 20,
            total: 2,
            totalPages: 1,
            nextCursor: null,
            hasMore: false,
          },
        },
      }),
      abort: vi.fn(),
    });
    mockCreateDestination.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({ success: true }),
    });
    mockUpdateDestination.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({ success: true }),
    });
  });

  it("hides Advanced SEO fields by default and auto-generates slug, seoTitle, and metaDescription on create", async () => {
    render(
      <ManageDestinationsDialog isOpen={true} onClose={vi.fn()} canEdit={true} />
    );

    fireEvent.click(screen.getByTestId("create-destination-button"));

    // Advanced SEO panel is collapsed by default
    expect(screen.queryByTestId("advanced-seo-panel")).not.toBeInTheDocument();

    // Fill only basic info + select a tour + publish
    fireEvent.change(screen.getByTestId("destination-name-input"), {
      target: { value: "Phi Phi & Maya Bay!" },
    });
    fireEvent.change(screen.getByTestId("destination-description-input"), {
      target: { value: "Crystal clear lagoons and speedboat island hopping." },
    });
    fireEvent.click(await screen.findByTestId("select-tour-tour-2"));
    fireEvent.click(screen.getByTestId("destination-published-checkbox"));

    fireEvent.click(screen.getByTestId("save-destination-button"));

    await waitFor(() => {
      expect(mockCreateDestination).toHaveBeenCalledWith({
        name: "Phi Phi & Maya Bay!",
        slug: "phi-phi-maya-bay",
        description: "Crystal clear lagoons and speedboat island hopping.",
        seoTitle: "Phi Phi & Maya Bay! Tours",
        metaDescription: "Crystal clear lagoons and speedboat island hopping.",
        heroImage: "",
        isPublished: true,
        tourIds: ["tour-2"],
      });
    });
  });

  it("avoids duplicate slugs automatically when creating a destination with a matching name", async () => {
    render(
      <ManageDestinationsDialog isOpen={true} onClose={vi.fn()} canEdit={true} />
    );

    fireEvent.click(screen.getByTestId("create-destination-button"));
    fireEvent.change(screen.getByTestId("destination-name-input"), {
      target: { value: "Jet Ski Phuket" },
    });
    fireEvent.click(screen.getByTestId("save-destination-button"));

    await waitFor(() => {
      expect(mockCreateDestination).toHaveBeenCalledWith(
        expect.objectContaining({
          name: "Jet Ski Phuket",
          slug: "jet-ski-phuket-2",
        })
      );
    });
  });

  it("uploads cover image via Cloudinary signature + upload + confirm pipeline and shows preview", async () => {
    vi.spyOn(
      cloudinaryUploadModule,
      "validateImageDimensions"
    ).mockResolvedValueOnce({ valid: true });
    mockCreateSignature.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({
        success: true,
        data: {
          apiKey: "key",
          timestamp: 123,
          signature: "sig",
          folder: "phukettours/tours",
          publicId: "dest-cover-1",
          uploadToken: "tok-1",
          uploadUrl: "https://api.cloudinary.com/upload",
        },
      }),
    });
    vi.spyOn(
      cloudinaryUploadModule,
      "uploadToCloudinaryWithProgress"
    ).mockResolvedValue({
      public_id: "dest-cover-1",
      asset_id: "asset-1",
      secure_url: "https://res.cloudinary.com/demo/image/upload/v1/new-cover.jpg",
    } as any);
    mockConfirmMedia.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({
        success: true,
        data: {
          secureUrl:
            "https://res.cloudinary.com/demo/image/upload/v1/new-cover.jpg",
        },
      }),
    });

    render(
      <ManageDestinationsDialog isOpen={true} onClose={vi.fn()} canEdit={true} />
    );
    fireEvent.click(screen.getByTestId("create-destination-button"));

    const file = new File(["image-bytes"], "cover.jpg", { type: "image/jpeg" });
    fireEvent.change(screen.getByTestId("destination-cover-image-input"), {
      target: { files: [file] },
    });

    await waitFor(() => {
      expect(screen.getByTestId("destination-cover-preview")).toBeInTheDocument();
    });

    // Remove image works
    fireEvent.click(screen.getByTestId("remove-cover-image-button"));
    expect(
      screen.queryByTestId("destination-cover-preview")
    ).not.toBeInTheDocument();
  });

  it("rejects corrupted or oversized cover images before requesting upload signature", async () => {
    vi.spyOn(
      cloudinaryUploadModule,
      "validateImageDimensions"
    ).mockResolvedValueOnce({
      valid: false,
      error: "Image dimensions (9000x9000) exceed the maximum allowed 8000x8000px.",
    });

    render(
      <ManageDestinationsDialog isOpen={true} onClose={vi.fn()} canEdit={true} />
    );
    fireEvent.click(screen.getByTestId("create-destination-button"));

    const file = new File(["image-bytes"], "huge.jpg", { type: "image/jpeg" });
    fireEvent.change(screen.getByTestId("destination-cover-image-input"), {
      target: { files: [file] },
    });

    await waitFor(() => {
      expect(screen.getByTestId("cover-image-upload-error")).toHaveTextContent(
        "exceed the maximum allowed 8000x8000px"
      );
    });
    expect(mockCreateSignature).not.toHaveBeenCalled();
  });

  it("preserves existing SEO values on edit and does not overwrite slug when renaming", async () => {
    render(
      <ManageDestinationsDialog isOpen={true} onClose={vi.fn()} canEdit={true} />
    );

    fireEvent.click(screen.getByTestId("edit-destination-jet-ski-phuket"));

    // Rename destination
    fireEvent.change(screen.getByTestId("destination-name-input"), {
      target: { value: "Jet Ski Adventures Phuket" },
    });

    fireEvent.click(screen.getByTestId("save-destination-button"));

    await waitFor(() => {
      expect(mockUpdateDestination).toHaveBeenCalledWith({
        destinationId: "dest-1",
        body: expect.objectContaining({
          name: "Jet Ski Adventures Phuket",
          slug: "jet-ski-phuket",
          seoTitle: "Custom Jet Ski SEO Title",
          metaDescription: "Custom meta description for jet ski.",
          heroImage: existingDestination.heroImage,
          tourIds: ["tour-1"],
        }),
      });
    });
  });

  it("allows manually customizing Advanced SEO fields when expanded", async () => {
    render(
      <ManageDestinationsDialog isOpen={true} onClose={vi.fn()} canEdit={true} />
    );

    fireEvent.click(screen.getByTestId("edit-destination-jet-ski-phuket"));
    fireEvent.click(screen.getByTestId("advanced-seo-toggle"));

    expect(screen.getByTestId("advanced-seo-panel")).toBeInTheDocument();

    fireEvent.change(screen.getByTestId("destination-slug-input"), {
      target: { value: "phuket-jet-ski-tours" },
    });
    fireEvent.change(screen.getByTestId("destination-seo-title-input"), {
      target: { value: "Best Phuket Jet Ski Tours" },
    });
    fireEvent.change(screen.getByTestId("destination-meta-description-input"), {
      target: { value: "Updated custom meta description." },
    });

    fireEvent.click(screen.getByTestId("save-destination-button"));

    await waitFor(() => {
      expect(mockUpdateDestination).toHaveBeenCalledWith({
        destinationId: "dest-1",
        body: expect.objectContaining({
          slug: "phuket-jet-ski-tours",
          seoTitle: "Best Phuket Jet Ski Tours",
          metaDescription: "Updated custom meta description.",
        }),
      });
    });
  });
});

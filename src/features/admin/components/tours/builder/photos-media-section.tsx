"use client";

import * as React from "react";
import {
  Image as ImageIcon,
  Plus,
  Trash2,
  ArrowLeft,
  ArrowRight,
  Star,
  Pencil,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog } from "@/components/ui/dialog";
import { TourMediaPickerDialog } from "../tour-editor/tour-media-picker-dialog";

export interface PhotosMediaSectionProps {
  featuredImage?: string | null;
  images: string[];
  imageAlts: Record<string, string>;
  onChange: (updates: {
    featuredImage?: string | null;
    images?: string[];
    imageAlts?: Record<string, string>;
  }) => void;
}

const COMPACT_LIMIT = 8;

export function PhotosMediaSection({
  featuredImage,
  images,
  imageAlts,
  onChange,
}: PhotosMediaSectionProps) {
  const [picker, setPicker] = React.useState<{
    isOpen: boolean;
    mode: "cover" | "gallery";
  }>({ isOpen: false, mode: "cover" });
  const [isExpanded, setIsExpanded] = React.useState(false);
  const [editingIndex, setEditingIndex] = React.useState<number | null>(null);

  const visibleImages = isExpanded ? images : images.slice(0, COMPACT_LIMIT);
  const editingUrl =
    editingIndex !== null && editingIndex >= 0 && editingIndex < images.length
      ? images[editingIndex]
      : null;

  const handleSelectCover = (url: string) => {
    const nextImages = images.includes(url) ? images : [url, ...images];
    onChange({ featuredImage: url, images: nextImages });
  };

  const handleAddGallery = (urls: string[]) => {
    const existing = new Set(images);
    const next = [...images];
    urls.forEach((u) => {
      if (!existing.has(u)) next.push(u);
    });
    onChange({
      images: next,
      featuredImage: featuredImage || next[0] || null,
    });
  };

  const handleRemoveImage = (index: number) => {
    const removed = images[index];
    const next = images.filter((_, i) => i !== index);
    const nextAlts = { ...imageAlts };
    delete nextAlts[removed];
    onChange({
      images: next,
      imageAlts: nextAlts,
      featuredImage: featuredImage === removed ? next[0] || null : featuredImage,
    });
    if (editingIndex === index) {
      setEditingIndex(null);
    } else if (editingIndex !== null && editingIndex > index) {
      setEditingIndex(editingIndex - 1);
    }
  };

  const handleMove = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= images.length) return;
    const next = [...images];
    const tmp = next[index];
    next[index] = next[target];
    next[target] = tmp;
    onChange({ images: next });
    if (editingIndex === index) {
      setEditingIndex(target);
    }
  };

  const handleAltChange = (url: string, alt: string) => {
    onChange({
      imageAlts: {
        ...imageAlts,
        [url]: alt,
      },
    });
  };

  return (
    <div className="space-y-6" data-testid="section-photos-media">
      <div className="rounded-2xl border border-[#E5EAED] bg-white p-5 sm:p-6 shadow-2xs space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-[#18282A]">Photos &amp; Gallery</h2>
            <p className="text-sm text-[#74818A] mt-0.5">
              Choose a cover photo and arrange your gallery. Click Edit on any thumbnail to update alt text or reorder.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setPicker({ isOpen: true, mode: "cover" })}
              className="inline-flex items-center gap-1.5 rounded-xl border-[#C9D6D8] px-3 py-2 text-xs font-semibold text-[#176779] cursor-pointer"
            >
              <ImageIcon className="h-3.5 w-3.5" />
              <span>Select Cover</span>
            </Button>
            <Button
              type="button"
              onClick={() => setPicker({ isOpen: true, mode: "gallery" })}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#176779] px-3 py-2 text-xs font-semibold text-white hover:bg-[#125261] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Gallery Photos</span>
            </Button>
          </div>
        </div>

        {images.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#C9D6D8] bg-[#F8FAFB] p-6 text-center">
            <p className="text-sm font-medium text-[#526069]">No photos added yet.</p>
            <p className="text-xs text-[#74818A] mt-1">
              Upload new images or select from the Cloudinary Media Library.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Compact Responsive Thumbnail Grid: 2 cols mobile, 3 cols tablet, 4 cols desktop */}
            <div
              data-testid="compact-gallery-grid"
              className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4"
            >
              {visibleImages.map((url, idx) => {
                const isCover = featuredImage === url;
                return (
                  <div
                    key={url}
                    data-testid={`gallery-thumb-${idx}`}
                    className={`group relative overflow-hidden rounded-xl border bg-white transition-colors ${
                      isCover ? "border-[#176779] ring-1 ring-[#176779]" : "border-[#E5EAED]"
                    }`}
                  >
                    <div className="relative aspect-[4/3] w-full bg-[#EEF3F5]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={url}
                        alt={imageAlts[url] || `Tour photo ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                      {isCover && (
                        <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded-full bg-[#176779] px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
                          <Star className="h-2.5 w-2.5 fill-current" />
                          Cover
                        </span>
                      )}
                      <span className="absolute right-1.5 top-1.5 rounded-full bg-black/60 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                        {idx + 1}
                      </span>
                    </div>

                    {/* Compact Action Bar */}
                    <div className="flex items-center justify-between gap-1 px-2 py-1.5 bg-[#F8FAFB] border-t border-[#E5EAED]">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleMove(idx, -1)}
                          disabled={idx === 0}
                          aria-label="Move photo left"
                          className="rounded p-1 text-[#526069] hover:bg-white disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowLeft className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMove(idx, 1)}
                          disabled={idx === images.length - 1}
                          aria-label="Move photo right"
                          className="rounded p-1 text-[#526069] hover:bg-white disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setEditingIndex(idx)}
                          aria-label={`Edit photo ${idx + 1}`}
                          data-testid={`edit-photo-${idx}`}
                          className="inline-flex items-center gap-1 rounded-md border border-[#C9D6D8] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#176779] hover:bg-[#E8F6F8] cursor-pointer"
                        >
                          <Pencil className="h-2.5 w-2.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(idx)}
                          aria-label={`Remove photo ${idx + 1}`}
                          className="rounded-md border border-red-200 bg-white p-1 text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Expand / Collapse Control when > 8 images */}
            {images.length > COMPACT_LIMIT && (
              <div className="flex justify-center pt-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsExpanded((prev) => !prev)}
                  data-testid="toggle-gallery-expand-button"
                  className="inline-flex items-center gap-1.5 rounded-xl border-[#C9D6D8] px-4 py-2 text-xs font-semibold text-[#176779] hover:bg-[#E8F6F8] cursor-pointer"
                >
                  {isExpanded ? (
                    <>
                      <ChevronUp className="h-3.5 w-3.5" />
                      <span>Show Less</span>
                    </>
                  ) : (
                    <>
                      <ChevronDown className="h-3.5 w-3.5" />
                      <span>View All ({images.length})</span>
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Compact Image Edit Modal */}
      <Dialog
        isOpen={editingUrl !== null}
        onClose={() => setEditingIndex(null)}
        title={`Edit Photo ${editingIndex !== null ? `#${editingIndex + 1}` : ""}`}
        size="sm"
      >
        {editingUrl && editingIndex !== null && (
          <div className="space-y-4" data-testid="edit-photo-modal">
            <div className="aspect-video w-full overflow-hidden rounded-xl bg-[#EEF3F5]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={editingUrl}
                alt={imageAlts[editingUrl] || `Tour photo ${editingIndex + 1}`}
                className="h-full w-full object-cover"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#18282A]">
                Alt Text (Accessibility &amp; SEO)
              </label>
              <Input
                value={imageAlts[editingUrl] ?? ""}
                onChange={(e) => handleAltChange(editingUrl, e.target.value)}
                placeholder="Describe this photo..."
                data-testid="modal-photo-alt-input"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5EAED] pt-3">
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleMove(editingIndex, -1)}
                  disabled={editingIndex === 0}
                  className="rounded-lg border-[#C9D6D8] px-2.5 py-1.5 text-xs text-[#526069] disabled:opacity-40 cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleMove(editingIndex, 1)}
                  disabled={editingIndex === images.length - 1}
                  className="rounded-lg border-[#C9D6D8] px-2.5 py-1.5 text-xs text-[#526069] disabled:opacity-40 cursor-pointer"
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
                {featuredImage !== editingUrl && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => onChange({ featuredImage: editingUrl })}
                    className="inline-flex items-center gap-1 rounded-lg border-[#C9D6D8] px-2.5 py-1.5 text-xs font-semibold text-[#176779] hover:bg-[#E8F6F8] cursor-pointer"
                  >
                    <Star className="h-3.5 w-3.5" />
                    <span>Set as Cover</span>
                  </Button>
                )}
              </div>

              <Button
                type="button"
                variant="outline"
                onClick={() => handleRemoveImage(editingIndex)}
                className="inline-flex items-center gap-1 rounded-lg border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </Button>
            </div>
          </div>
        )}
      </Dialog>

      <TourMediaPickerDialog
        isOpen={picker.isOpen}
        onClose={() => setPicker((prev) => ({ ...prev, isOpen: false }))}
        selectionMode={picker.mode}
        onSelectCover={handleSelectCover}
        onSelectGallery={handleAddGallery}
        currentCover={featuredImage || undefined}
        currentGallery={images}
      />
    </div>
  );
}

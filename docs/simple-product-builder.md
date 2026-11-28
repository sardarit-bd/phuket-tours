# PhuketTours — Simple Product Builder Documentation

## 1. Architecture
The Simple Product Builder provides a streamlined 5-section product creation and editing workflow that runs in parallel with legacy tour builders (`create-jetski`, `create-aquathrill`, `create-sirey-elephants`, `create-standard`, `create-atv`, `create-buggy`).

- **Equal Access**: Admin and Staff roles share the same Builder UI and permission-gated backend endpoints (`tours.view` / `tours.edit`).
- **5 Main Sections**:
  1. **Tour Information** (`name`, `subtitle`, `description`, `destination`, `departurePoint`, `city`, `country`, `duration`, `tourType`, `languages`)
  2. **Options & Pricing** (multiple `ServicePackage` options with independent `sellingPrice`, `currency`, `isActive`, `sortOrder`, preserving existing `Package.id`)
  3. **Pickup & Transfers** (global shared pickup library + nullable tour-specific overrides)
  4. **Tour Details** (`itinerary`, `included`, `excluded`, `highlights`, `faqs`, `importantInfo`)
  5. **Photos & Media** (Cloudinary upload/library picker, cover image, gallery ordering, and per-tour `imageAlts`)
- **Advanced Settings**: Kept separate outside the 5 main sections.

---

## 2. Database Changes (`qbictravel_backend-main`)
Additive Prisma migration: `prisma/migrations/20261128103000_add_product_builder_foundation/migration.sql` (`prisma/schema/service.prisma`).

- **`Service` additions**:
  - `version Int @default(1)` — optimistic concurrency version incremented on publish.
  - `archivedAt DateTime?` — soft-archive timestamp preserving prior `status`.
  - `createdById String?`, `updatedById String?` — audit actor fields.
  - Relations: `revisions ServiceDraftRevision[]`, `pickupAssignments ServicePickupZoneAssignment[]`.
- **`ServiceDraftRevision` model**:
  - Stores isolated draft snapshots (`draftData Json`, `version Int`, `baseServiceVersion Int`, `status: ACTIVE | APPLIED | DISCARDED`).
- **`ServicePickupZoneAssignment` model**:
  - Links a `Service` to global `PickupZone` records (`@@unique([serviceId, pickupZoneId])`) with nullable override fields: `morningPickupTimeOverride`, `afternoonPickupTimeOverride`, `surchargeOverride`, `privateTransferChargeOverride`, `isActive`, `sortOrder`.

---

## 3. Backend API Endpoints (`src/modules/service/`)
Implemented in `serviceRevisionService.ts` and mounted in `serviceRoutes.ts` behind `authMiddleware` and `requirePermission`:

| Method | Path | Purpose |
| :--- | :--- | :--- |
| `POST` | `/api/v1/admin/services/:serviceId/revisions` | Get or create an `ACTIVE` draft revision for a product. |
| `PATCH` | `/api/v1/admin/services/:serviceId/revisions/:revisionId` | Save draft (`{ draftData, expectedVersion }`). Returns **HTTP 409** on version mismatch. |
| `POST` | `/api/v1/admin/services/:serviceId/revisions/:revisionId/publish` | Validate and publish revision to live `Service` (`{ expectedVersion?, expectedServiceVersion? }`), preserving Package/TimeSlot/PickupZone IDs. Returns **HTTP 409** if stale. |
| `POST` | `/api/v1/admin/services/:serviceId/revisions/:revisionId/discard` | Mark an active revision `DISCARDED`. |
| `POST` | `/api/v1/admin/services/:serviceId/archive` | Set `archivedAt` without overwriting `status`. |
| `POST` | `/api/v1/admin/services/:serviceId/restore` | Clear `archivedAt` while preserving prior `status`. |
| `GET` | `/api/v1/admin/pickup-zones/global` | List active global pickup zones (`serviceId: null`). |
| `PUT` | `/api/v1/admin/services/:serviceId/pickup-assignments` | Upsert/sync tour-specific global pickup zone assignments and overrides. |

---

## 4. Frontend Routes & Components (`phuket-tours`)
- **Routes**:
  - Admin: `/dashboard/admin/tours/builder` (create), `/dashboard/admin/tours/builder/[id]` (edit)
  - Staff: `/dashboard/staff/tours/builder` (create), `/dashboard/staff/tours/builder/[id]` (edit)
- **RTK Query & Types**:
  - `src/features/admin/api/admin-api.ts`
  - `src/features/admin/types/product-builder.ts`
- **Components** (`src/features/admin/components/tours/builder/`):
  - `simple-product-builder.tsx` — Main shell, revision hydration/serialization, debounced autosave, manual save, 409 conflict banner, archive/restore.
  - `tour-info-section.tsx` — Section 1
  - `options-pricing-section.tsx` — Section 2
  - `pickup-transfers-section.tsx` — Section 3
  - `tour-details-section.tsx` — Section 4
  - `photos-media-section.tsx` — Section 5 (reuses `TourMediaPickerDialog`)
  - `preview-publish-modal.tsx` — Product preview + explicit Confirm & Publish modal

---

## 5. Draft Revision & Publishing Workflow
1. **Create New**: Saving a new product creates a `DRAFT` `Service` (`POST /admin/services`) and an `ACTIVE` `ServiceDraftRevision`.
2. **Edit Existing / Published**: Opening a product loads or creates an `ACTIVE` revision (`POST /revisions`).
3. **Autosave & Manual Save**: Debounced autosave (1.2s) and **Save Draft** call `PATCH /revisions/:id` with `expectedVersion`. Live `Service` data is never mutated before publishing.
4. **Concurrency (HTTP 409)**: If another user updates the revision or live product, autosave pauses and a **Version Conflict Detected (409)** banner offers **Reload Latest Version** without silently overwriting.
5. **Preview & Publish**: Clicking **Preview & Publish** opens `PreviewPublishModal` for validation and review. **Confirm & Publish** persists any unsaved edits and calls `POST /revisions/:id/publish`, applying changes to the live `Service`, syncing `pickupAssignments`, incrementing `Service.version`, and marking the revision `APPLIED`.

---

## 6. Pickup Zone Overrides
- Global pickup zones (`serviceId: null`) are fetched via `GET /admin/pickup-zones/global`.
- Toggling a zone assigns it to the tour with all override fields initialized to `null` (inheriting global defaults).
- Entering values in Morning Pickup, Afternoon Pickup, Surcharge, or Private Transfer overrides only those specific fields for the tour.
- Clicking **Reset to Global Defaults** resets all four override fields back to `null`.

---

## 7. Archive & Restore Behavior
- **Archive**: Clicking **Archive** opens a confirmation dialog; confirming calls `POST /archive`, setting `archivedAt` while leaving `Service.status` (e.g., `PUBLISHED` or `DRAFT`) intact.
- **Restore**: Clicking **Restore** calls `POST /restore`, clearing `archivedAt` so the product returns to its exact prior status.

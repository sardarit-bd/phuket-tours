# PHASE A — Complete Backend Audit
## Simple Product Builder & Jet Ski Package Creator Redesign

**Scope**: Read-only audit of actual current source code in `qbictravel_backend-main` and `phuket-tours`. No code, schema, migrations, or APIs were modified.

---

## 1. Backend Architecture Overview
Core backend files responsible for product/service lifecycle in `qbictravel_backend-main`:

- **Prisma Schema**:
  - `prisma/schema/service.prisma` — `Service`, `ServiceAvailability`, `ServicePricing`, `ServicePackage`, `ServiceTimeSlot`, `PickupZone`, `ServiceDraftRevision`, `ServicePickupZoneAssignment`.
  - `prisma/schema/booking.prisma` — `Booking` foreign keys (`serviceId`, `availabilityId`, `packageId`, `timeSlotId`, `pickupZoneId`).
- **Migration**:
  - `prisma/migrations/20261128103000_add_product_builder_foundation/migration.sql` — additive migration applied to local `tour_db`.
- **Routes**:
  - `src/modules/service/serviceRoutes.ts` — public catalog routes (`/api/v1/services*`), legacy admin CRUD routes (`/api/v1/admin/services*`, `/packages`, `/time-slots`, `/pickup-zones`), and Product Builder revision/archive/global-pickup routes.
- **Validation**:
  - `src/modules/service/serviceValidators.ts` — Yup schemas (`createServiceSchema`, `updateServiceSchema`, `createServicePackageSchema`, `createServiceTimeSlotSchema`, `createPickupZoneSchema`, `availabilityUpdateSchema`, `pricingUpdateSchema`, etc.).
- **Services & Repositories**:
  - `src/modules/service/serviceController.ts` & `serviceService.ts` — legacy CRUD, status updates, pricing, availability, packages, time slots, pickup zones.
  - `src/modules/service/serviceRevisionService.ts` — `validateDraftRevisionData`, `getOrCreateActiveRevision`, `saveDraftRevision`, `discardDraftRevision`, `publishDraftRevision`, `archiveService`, `restoreService`, `listGlobalPickupZones`, `setServicePickupAssignments`.
  - `src/modules/service/serviceRepository.ts` — `updateServiceRecord` with ID-preserving reconciliation for `ServicePackage`, `ServiceTimeSlot`, and `PickupZone`, plus optimistic `expectedVersion` check.

---

## 2. Previous Product Builder Backend Changes (Verified Against Code)

| Capability | Status | Model / Service / API | Data Stored | Frontend Interaction | Limitations / Dependencies |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Service Versioning** | Implemented | `Service.version` (`service.prisma`), `updateServiceRecord` (`serviceRepository.ts`) | `Int @default(1)`, incremented on publish | Pass `expectedServiceVersion` on publish | Only enforced when `expectedVersion` is supplied |
| **ServiceDraftRevision** | Implemented | `ServiceDraftRevision` (`service.prisma`), `serviceRevisionService.ts` | `draftData Json`, `version`, `baseServiceVersion`, `status` | `POST /revisions`, `PATCH /revisions/:id`, `POST /publish`, `POST /discard` | Validation on publish is minimal (`name >= 3`, package name & price >= 0) |
| **Draft & Published Isolation** | Implemented | `saveDraftRevision` writes only to `ServiceDraftRevision` | JSON snapshot in `draftData` | Autosave/manual save never mutates live `Service` | Legacy `PATCH /admin/services/:id` still mutates live `Service` directly |
| **Autosave & Manual Save** | Implemented | `PATCH /api/v1/admin/services/:serviceId/revisions/:revisionId` | Updates `draftData`, increments `revision.version` | Debounced 1.2s + manual Save Draft | Requires `expectedVersion` |
| **Optimistic 409 Conflict** | Implemented | `saveDraftRevision`, `publishDraftRevision`, `updateServiceRecord` | Compares `revision.version` & `service.version` | On 409, pause autosave & prompt Reload Latest | No automatic field-level merge |
| **ID-Preserving Reconciliation** | Implemented | `updateServiceRecord` (`serviceRepository.ts`) | Updates matching `id` in-place for `ServicePackage`, `ServiceTimeSlot`, `PickupZone` | Must send existing `id` in `draftData.packages` etc. | Omitted IDs are treated as removals (Booking FKs use `onDelete: SetNull`) |
| **Global Pickup Zone Library** | Implemented | `PickupZone` (`serviceId: null`), `GET /admin/pickup-zones/global` | Shared global zones | `useGetGlobalPickupZonesQuery` | Legacy `PickupZone` records may still be service-scoped (`serviceId != null`) |
| **Service Pickup Assignments & Nullable Overrides** | Implemented | `ServicePickupZoneAssignment`, `PUT /admin/services/:id/pickup-assignments`, `publishDraftRevision` | `morningPickupTimeOverride`, `afternoonPickupTimeOverride`, `surchargeOverride`, `privateTransferChargeOverride` | `null` inherits global default; synced on publish | Public `GET /services/:id/pickup-zones` resolution of `ServicePickupZoneAssignment` vs legacy `PickupZone` should be verified before replacing legacy zones |
| **Archive & Restore (`archivedAt`)** | Implemented | `Service.archivedAt`, `POST /archive`, `POST /restore` | `DateTime?` | Confirm before archive; preserves prior `Service.status` | Does not delete bookings or packages |
| **Per-tour `imageAlts` & Metadata Round-trip** | Implemented | `Service.metadata` JSON + `serializeDraftForApi` / `hydrateDraftFromRevision` | `metadata.imageAlts`, `metadata.images`, `metadata.featuredImage`, etc. | Unpacked on load, merged into `draftData.metadata` on save | Stored in unstructured JSON, not relational columns |

---

## 3. Complete Database Model Inventory (`prisma/schema/service.prisma`)

- **`Service`**: `id` (UUID), `name`, `description?`, `type` (`HOTEL | PACKAGE | TOUR`), `status` (`DRAFT | PUBLISHED | UNPUBLISHED`), `pricingType` (`PER_PERSON | PER_PACKAGE`), `providerName?`, `providerId?`, `metadata` (Json?), `version` (Int), `archivedAt` (DateTime?), `createdById?`, `updatedById?`, `createdAt`, `updatedAt`.
- **`ServicePricing`**: `id`, `serviceId`, `currency` (default `"USD"`), `basePrice` (Decimal 10,2), `discountedPrice?` (Decimal 10,2), `taxRate` (Decimal 5,2, default 0), `validFrom?`, `validTo?`.
- **`ServiceAvailability`**: `id`, `serviceId`, `date` (Date, unique with `serviceId`), `isAvailable` (Boolean), `capacity?` (Int), `bookedCount` (Int), `externalReferenceId?`, `lastVerifiedAt?`.
- **`ServicePackage`**: `id`, `serviceId`, `name`, `description?`, `durationMinutes` (Int, required), `boatSize?`, `minPax` (Int, default 1), `maxCapacity` (Int, default 2), `sellingPrice` (Decimal 10,2), `netPrice?` (Decimal 10,2), `currency` (default `"THB"`), `isActive` (Boolean), `sortOrder` (Int).
- **`ServiceTimeSlot`**: `id`, `serviceId`, `name`, `departureTime` (String), `capacity?` (Int), `isActive` (Boolean), `sortOrder` (Int).
- **`PickupZone`**: `id`, `serviceId?` (`null` = global), `operatorName?`, `zoneName`, `description?`, `morningPickupTime?`, `afternoonPickupTime?`, `hasPrivateTransfer` (Boolean), `privateTransferCharge?` (Decimal), `morningPierArrival?` (default `"08:30 AM"`), `afternoonPierArrival?` (default `"12:30 PM"`), `surchargeAmount` (Decimal), `surchargeUnit` (`PER_BOOKING | PER_VEHICLE | PER_PERSON`), `currency` (default `"THB"`), `isActive`, `sortOrder`.
- **`ServicePickupZoneAssignment`**: `id`, `serviceId`, `pickupZoneId`, `morningPickupTimeOverride?`, `afternoonPickupTimeOverride?`, `surchargeOverride?`, `privateTransferChargeOverride?`, `isActive`, `sortOrder` (`@@unique([serviceId, pickupZoneId])`).
- **`ServiceDraftRevision`**: `id`, `serviceId`, `draftData` (Json), `version`, `baseServiceVersion`, `status` (`ACTIVE | APPLIED | DISCARDED`), `createdById?`, `updatedById?`, `createdAt`, `updatedAt`.

---

## 4. Jet Ski Package Field Inventory
Derived from `create-jetski-view.tsx` (lines 499–582) and `prisma/schema/service.prisma`:

### Package Information
| Field | Backend Field | Model / Storage | Type | Req/Opt | In New Revision Workflow? | Exposed via API? |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Package name | `name` | `Service.name` (column) | String | Required | Yes | Yes |
| Description | `description` | `Service.description` (column) | String | Optional | Yes | Yes |
| Short description / Subtitle | `subtitle` | `Service.metadata.subtitle` (JSON) | String | Optional | Yes | Yes |
| Slug | `slug` | `Service.metadata.slug` (JSON) | String | Optional | Preserved in metadata | Yes |
| Destination | `destination` | `Service.metadata.destination` (JSON) | String | Optional | Yes | Yes |
| Departure point | `location.departurePoint` / `departurePoint` | `Service.metadata` (JSON) | String | Optional | Yes (top-level in metadata) | Yes |
| City & Country | `location.city`, `location.country` / `city`, `country` | `Service.metadata` (JSON) | String | Optional | Yes | Yes |
| Tour duration | `duration`, `durationCategory` | `Service.metadata` (JSON) | String | Optional | `duration` Yes; `durationCategory` preserved | Yes |
| Tour category | `tourType`, `destinationCategory` | `Service.metadata` (JSON) | String | Optional | `tourType` Yes | Yes |
| Tour operator | `providerName`, `providerId`, `metadata.operator` | `Service.providerName` / `providerId` (columns) | String | Optional | **Not in Simple Builder UI** (preserved if present) | Yes |
| Languages | `languages` | `Service.metadata.languages` (JSON) | String[] | Optional | Yes | Yes |

### Jet Ski Models & Packages (`ServicePackage`)
| Field | Backend Field | Model / Storage | Type | Req/Opt | In New Revision Workflow? | Exposed via API? |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Package option name | `name` | `ServicePackage.name` | String | Required | Yes | Yes |
| Jet Ski model | `boatSize` | `ServicePackage.boatSize` (repurposed column) | String | Optional | **Not in Simple Builder UI** | Yes |
| Engine specifications | Concatenated into `description` (`model • engineSpecs`) | `ServicePackage.description` | String | Optional | Stored in `description` | Yes |
| Duration | `durationMinutes` | `ServicePackage.durationMinutes` | Int | Required in DB | **Not in Simple Builder UI** (needs default/field) | Yes |
| Rider capacity | `minPax`, `maxCapacity` | `ServicePackage.minPax`, `maxCapacity` | Int | Defaults 1 / 2 | `maxCapacity` Yes; `minPax` not in UI | Yes |
| Combined weight limit | **NOT FOUND** in Prisma | UI-only in `JetskiModelItem.weightLimitKg` (not sent in `create-jetski-view.tsx` payload) | — | — | No | No |
| Selling price | `sellingPrice` | `ServicePackage.sellingPrice` | Decimal | Required | Yes | Yes |
| Net cost / internal cost | `netPrice` | `ServicePackage.netPrice` | Decimal | Optional | **Not in Simple Builder UI** | Yes |
| Model description / notes | `description` | `ServicePackage.description` | String | Optional | Yes | Yes |
| Active/inactive status | `isActive` | `ServicePackage.isActive` | Boolean | Default true | Yes | Yes |

### Pricing & Inclusions (`ServicePricing` + `Service.metadata`)
| Field | Backend Field | Model / Storage | Type | Req/Opt | In New Revision Workflow? | Exposed via API? |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Base price | `basePrice` | `ServicePricing.basePrice` | Decimal | Required if pricing row created | Supported in `publishDraftRevision`, **not in Simple Builder UI** | Yes |
| Currency | `currency` | `ServicePricing.currency` & `ServicePackage.currency` | String | Default THB/USD | Yes (per package) | Yes |
| Adult / Passenger pricing | `pricingTiers` | `Service.metadata.pricingTiers` (JSON) | Array | Optional | Preserved in metadata | Yes |
| Discount price | `discountedPrice` | `ServicePricing.discountedPrice` | Decimal | Optional | **Not in Simple Builder UI** | Yes |
| Tax rate | `taxRate` | `ServicePricing.taxRate` | Decimal | Default 0 | **Not in Simple Builder UI** | Yes |
| Included / Excluded / Highlights | `included`, `excluded`, `highlights` | `Service.metadata` (JSON) | String[] | Optional | Yes | Yes |

### Pickup & Departure (`ServiceTimeSlot`, `PickupZone`, `ServicePickupZoneAssignment`)
| Field | Backend Field | Model / Storage | Type | Req/Opt | In New Revision Workflow? | Exposed via API? |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Departure sessions / Morning & Afternoon | `timeSlots[]` (`name`, `departureTime`, `capacity`, `isActive`) | `ServiceTimeSlot` | Model[] | Optional | Supported in `publishDraftRevision`, **not in Simple Builder UI** | Yes |
| Global Pickup Zones | `PickupZone` (`serviceId: null`) | `PickupZone` | Model[] | Optional | Yes | Yes |
| Service Pickup Assignments & Overrides | `morningPickupTimeOverride`, `afternoonPickupTimeOverride`, `surchargeOverride`, `privateTransferChargeOverride` | `ServicePickupZoneAssignment` | Nullable cols | Optional | Yes | Yes |
| Transfer availability (`hasPrivateTransfer`) | `hasPrivateTransfer` | `PickupZone.hasPrivateTransfer` | Boolean | Default false | Read from global zone | Yes |

### Itinerary, Availability & Media
- **Itinerary**: `Service.metadata.itinerary` (`day?`, `time?`, `title`, `description`, array order). Persisted via Simple Builder.
- **Availability**:
  - Operating days/hours: `Service.metadata.scheduleDetails` (JSON — `isDaily`, `daysOfWeek`, etc.). **Not in Simple Builder UI** (preserved in metadata).
  - Selected date overrides / capacity / status: `ServiceAvailability` (`date`, `isAvailable`, `capacity`, `bookedCount`). Supported in `publishDraftRevision`, **not in Simple Builder UI**.
- **Media**: `Service.metadata.featuredImage`, `Service.metadata.images` (array order), `Service.metadata.imageAlts` (Record<url, alt>). Cloudinary upload/browse via `TourMediaPickerDialog` + `admin-media-api.ts`. Persisted via Simple Builder.

---

## 5. API Endpoint & Payload Inventory (`serviceRoutes.ts`)

### Public Endpoints (No Auth)
- `GET /api/v1/services` — Browse published tours.
- `GET /api/v1/services/:serviceId` — Tour detail (used by `/tours/[id]`).
- `GET /api/v1/services/:serviceId/{availability,pricing,packages,time-slots,pickup-zones}` — Sub-resources.
- `GET /api/v1/pickup-zones` — Global pickup zones.

### Admin / Staff Endpoints (`authMiddleware` + `requirePermission`)
- `GET /api/v1/admin/services` (`tours.view`) — List services (`useGetAdminServicesQuery`).
- `POST /api/v1/admin/services` (`tours.create`, `createServiceSchema`) — Create service (`useCreateAdminServiceMutation`). Used by legacy Jet Ski Creator with nested `pricing`, `availability`, `packages`, `timeSlots`, `pickupZones`, and by Simple Builder to seed a `DRAFT` service.
- `GET /api/v1/admin/services/:serviceId` (`tours.view`) — Service detail (`useGetAdminServiceByIdQuery`).
- `PATCH /api/v1/admin/services/:serviceId` (`tours.edit`, `updateServiceSchema`) — Direct live update (`useUpdateAdminServiceMutation`, legacy editors).
- `PATCH /api/v1/admin/services/:serviceId/status` (`tours.edit`) — Direct status toggle.
- `POST /api/v1/admin/services/:serviceId/revisions` (`tours.edit`) — Get/create active revision (`useGetOrCreateServiceRevisionMutation`).
- `PATCH /api/v1/admin/services/:serviceId/revisions/:revisionId` (`tours.edit`) — Save draft `{ draftData, expectedVersion }` (`useSaveServiceRevisionMutation`).
- `POST /api/v1/admin/services/:serviceId/revisions/:revisionId/publish` (`tours.edit`) — Publish `{ expectedVersion?, expectedServiceVersion? }` (`usePublishServiceRevisionMutation`).
- `POST /api/v1/admin/services/:serviceId/revisions/:revisionId/discard` (`tours.edit`) — Discard revision (`useDiscardServiceRevisionMutation`).
- `POST /api/v1/admin/services/:serviceId/archive` (`tours.edit`) — Archive (`useArchiveAdminServiceMutation`).
- `POST /api/v1/admin/services/:serviceId/restore` (`tours.edit`) — Restore (`useRestoreAdminServiceMutation`).
- `GET /api/v1/admin/pickup-zones/global` (`tours.view`) — List global pickup zones (`useGetGlobalPickupZonesQuery`).
- `PUT /api/v1/admin/services/:serviceId/pickup-assignments` (`tours.edit`) — Upsert `{ assignments }` (`useSetServicePickupAssignmentsMutation`).
- **Legacy sub-resource CRUD** (used by legacy editors): `/admin/services/:serviceId/{packages,time-slots,pricing,availability}` and `/admin/pickup-zones`.

*Note: There are no separate Jet Ski-only backend API endpoints; the old Jet Ski Creator uses `POST /admin/services` and `PATCH /admin/services/:id` with `pricingType: "PER_PACKAGE"` and `metadata.editorType = "JETSKI"`.*

---

## 6. Draft, Autosave, Publishing, Archive & Restore Workflow
1. Create draft `Service` (`status: "DRAFT"`) or open existing `Service`.
2. `POST /revisions` returns existing `ACTIVE` revision or snapshots live `Service` (including `packages`, `timeSlots`, `pickupZones`, `pickupAssignments`, `metadata`).
3. Debounced autosave & manual save call `PATCH /revisions/:id` with `expectedVersion`; live `Service` is untouched.
4. Version mismatch returns HTTP `409`; UI pauses autosave and offers **Reload Latest Version**.
5. **Confirm & Publish** calls `POST /revisions/:id/publish` → validates → calls `updateServiceRecord` (ID-preserving) → syncs `pickupAssignments` → increments `Service.version` → marks revision `APPLIED`.
6. **Archive / Restore** toggles `Service.archivedAt` while preserving `Service.status`.

---

## 7. Pickup & Availability Data Architecture
- **Pickup**: Two coexisting models — legacy service-scoped `PickupZone` (`serviceId != null`) and new global `PickupZone` (`serviceId == null`) linked via `ServicePickupZoneAssignment` with nullable overrides.
- **Availability**: `ServiceAvailability` stores per-date overrides (`date`, `isAvailable`, `capacity`, `bookedCount`), while weekly operating schedules live in `Service.metadata.scheduleDetails`. Departure waves live in `ServiceTimeSlot`.

---

## 8. Customer-Facing Website Data Mapping (`phuket-tours/src/app/tours/[id]/page.tsx` & `tours-api.ts`)
`GET /api/v1/services/:id` is mapped via `mapServiceToTour` (`tours-api.ts`) to display:
- **Title & Subtitle**: `Service.name`, `metadata.subtitle`
- **Descriptions**: `Service.description`
- **Destination & Duration**: `metadata.destination`, `metadata.duration`
- **Price**: `resolveTourPricing` (from `ServicePricing` / lowest active `ServicePackage.sellingPrice`)
- **Gallery**: `metadata.featuredImage`, `metadata.images`
- **Itinerary / Included / Excluded / Highlights**: `metadata.itinerary`, `metadata.included`, `metadata.excluded`, `metadata.highlights`
- **Booking Options / Departures / Pickup / Capacity**: `packages`, `timeSlots`, `pickupZones`, `availability` (`capacity`, `bookedCount`).

---

## 9. Proposed UX Field Classification (UX Proposal Only — No Backend Changes)
- **A. Standard Package Creation**: `name`, `subtitle`, `description`, `destination`, `duration`, `packages` (`name`, `sellingPrice`, `currency`, `maxCapacity`, `durationMinutes`, `description`), `pickupAssignments` (select global zones), `itinerary`, `included`, `excluded`, `highlights`, `featuredImage`, `images`, `imageAlts`.
- **B. Advanced / Operational Settings**: `providerName`, `providerId`, `pricingType`, `ServicePackage.netPrice`, `ServicePackage.boatSize`, `ServicePackage.minPax`, `ServicePricing` (`discountedPrice`, `taxRate`), `ServiceTimeSlot` (departure sessions & wave capacities), `ServicePickupZoneAssignment` overrides (AM/PM times, surcharge, private transfer), `ServiceAvailability` date overrides, `metadata.scheduleDetails`, `metadata.badge`, `metadata.slug`, `faqs`, `importantInfo`.
- **C. System-Managed Fields**: `id`, `version`, `archivedAt`, `createdById`, `updatedById`, `createdAt`, `updatedAt`, `ServiceDraftRevision.*`, `ServiceAvailability.bookedCount`, `sortOrder`, `metadata.editorType`.

---

## 10. Existing Functionality & Compatibility Risks
- **Booking FK Safety**: `Booking` references `serviceId`, `availabilityId`, `packageId`, `timeSlotId`, `pickupZoneId` (`onDelete: SetNull` on package/slot/zone). `updateServiceRecord` preserves IDs **only if** the frontend sends existing IDs back in `draftData`.
- **Metadata Loss Risk**: Any redesign MUST merge into existing `Service.metadata` rather than replacing it, or legacy fields (`slug`, `scheduleDetails`, `pricingTiers`, `editorType`, `location`) will be wiped on publish.
- **Jet Ski `durationMinutes` & `pricingType`**: `ServicePackage.durationMinutes` is required (`Int`) in Prisma; omitting it when adding a new package in Simple Builder can fail DB insert unless defaulted.

---

## 11. Missing or Unclear Requirements
1. `weightLimitKg` exists in `JetskiModelItem` UI state but is **NOT FOUND** in Prisma or the `create-jetski-view.tsx` submit payload.
2. `ServiceTimeSlot` (morning/afternoon departure sessions) and `ServiceAvailability` (date/capacity overrides) are supported by `publishDraftRevision` but not yet exposed in the Simple Builder UI.
3. `ServicePackage.netPrice`, `boatSize`, and `durationMinutes` are not yet editable in the Simple Builder UI.
4. Public `GET /api/v1/services/:id/pickup-zones` behavior for `ServicePickupZoneAssignment` overrides vs legacy `PickupZone` rows is **unverified** in this audit and should be checked before migrating legacy tours off service-scoped zones.

---

## 12. Recommendations for Upcoming Frontend Mockup Design
1. Keep the **5-section Standard Flow** clean and non-technical, with sensible defaults (`durationMinutes`, `pricingType`, `currency: "THB"`).
2. Add a collapsible **"Advanced / Operational Settings"** drawer or tab for Jet Ski & operational fields (`boatSize`, `netPrice`, `timeSlots`, `availability`, `taxRate`, `providerName`, pickup overrides) so power users have full control without cluttering the default flow.
3. Always preserve unseen `Service.metadata` keys, `Package.id`, `TimeSlot.id`, and `PickupZone.id` on every save and publish.

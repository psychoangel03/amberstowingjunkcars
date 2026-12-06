# Architecture

Maintained by Dev404 for this build: what the product is, how it is built, and why. Keep it current when the design changes; each completed milestone adds its decisions below.

## Product spec

Ambers Towing site for car purchase inquiries, car-selling information, towing requests and accident assistance; truthful placeholders replace missing business facts.

## Architecture

Use existing plain static site, vanilla frontend JS, Cloudflare Worker API, D1 inquiry persistence, responsive accessible design.

## Data model

Inquiry rows include UUID, type, name, contact, details, optional vehicle information, preferred contact/time and timestamp. Optional car-sale photos are stored as bounded JPEG/PNG/WebP blobs in the related inquiry_photos table; no uploads are accepted for other inquiry types.

## Interfaces

GET /api/health; POST /api/inquiries validates {type,name,contact,message,vehicle fields,preferredContact,preferredTime}, persists and returns JSON. Car-sale forms may use multipart form data with up to three JPEG/PNG/WebP photos (2 MB each, 5 MB combined); inquiry and photos are saved atomically. Forms post same-origin.

## Milestones

- [x] m1: Inquiry backend — Visitors' inquiry forms can securely submit validated leads that persist.
- [x] m2: Brand and conversion website — Visitors can understand services and reach the correct inquiry form from a polished responsive page. (after m1)

## Decisions

- 2026-12-06 · m1: Store contact details and user-supplied inquiry/vehicle basics in D1; optional photos are stored as bounded JPEG/PNG/WebP blobs with the related car-sale inquiry.
- 2026-12-06 · m2: Use warm cream, charcoal and amber with condensed sign-painter display type, hand-drawn marks, documentary imagery and a paper texture for a distinct local garage feel.
- 2026-12-06 · m2: Keep contact data as explicit owner-replacement placeholders rather than fabricate phone, email, hours or area.
- 2026-12-06 · m2: Provide separate car-sale details and a shared inquiry form with service type preset by relevant calls to action.

# Architecture

Maintained by Dev404 for this build: what the product is, how it is built, and why. Keep it current when the design changes.

## Product spec

Ambers Towing website focused on junk-car purchase inquiries in Los Angeles, San Fernando, Santa Barbara, and San Francisco. Related towing assistance is secondary. No vehicle inventory, general new/used car purchase, accident assistance, or fabricated reviews.

## Architecture

Plain static site, vanilla frontend JS, Cloudflare Worker API, D1 inquiry persistence, responsive accessible design.

## Data model

Inquiry rows include UUID, junk-car inquiry type, name, phone/contact, optional details, and timestamp. The legacy schema retains vehicle and photo columns/tables for compatibility, but the site no longer requests or accepts vehicle details or photos.

## Interfaces

GET /api/health; POST /api/inquiries accepts {type: "sell_car", name, contact, message} and persists valid inquiries. Forms post same-origin; the public form requests only name and phone number.

## Decisions

- 2026-12-06 · Keep contact data as explicit owner-replacement placeholder rather than fabricate a phone number.
- 2026-12-06 · Reposition the website exclusively around junk-car inquiries; towing is supporting assistance connected to those inquiries.
- 2026-12-06 · List Los Angeles, San Fernando, Santa Barbara, and San Francisco as stated service locations.
- 2026-12-06 · Black, red, and white replace the prior cream-and-amber palette.
- 2026-12-06 · Do not invent reviews; vehicle photography is presented as imagery, not customer endorsement.

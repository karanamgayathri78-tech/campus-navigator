# Vignan University Campus Navigator

Mobile-first building-to-building navigation for Vignan University, Vadlamudi. Seven buildings and their entrance IDs are seeded. No coordinates or walking connections have been fabricated.

## Backend and accounts

Lovable Cloud is already connected and provides PostgreSQL, authentication, storage and server functions. No separate backend account or connection is required. Open **More → Database** to inspect records and **More → Users** to manage accounts and authentication settings.

The requested first administrator signs in at `/auth` using the supplied email address. Google sign-in confirms that identity; email/password signup requires the confirmation email first. A protected database trigger assigns the administrator role only after email confirmation. Other accounts cannot edit campus data. Later administrator assignments must be made by the project owner through a trusted database change to `public.user_roles`; users cannot assign their own roles.

## Survey and navigation

1. In **Staff access**, verify surveyed entrance nodes; add junctions, turning points and landmarks as needed. Geographic coordinates are optional and must come from a real survey.
2. Add directed walking connections with measured distance, walking time, step-free status and precise path descriptions. Verify and enable only surveyed connections. Add a separate reverse connection if needed.
3. Under **Entrance QR codes**, download PNG codes and test their entrance links. The encoded URL uses the app's current origin; after publishing, download production QR codes from the published app before printing.
4. Students scan an entrance code (camera or uploaded photo), or manually select an entrance, select a destination and find a walking route.
5. Dijkstra's algorithm chooses the shortest verified distance. Disabled/unverified edges, unverified nodes and non-step-free connections (when requested) are excluded. The result includes measured totals, directions and a logical node sequence, not an invented geographic map.
6. Without a verified connection, the app displays: **Route not yet mapped. Please contact campus administration.**

Anonymous students may submit bounded feedback without an account; only administrators can read feedback. QR camera access requires HTTPS (localhost works for development). Camera permission errors provide manual selection and image-upload alternatives.

## Run and test

```sh
bun install
bun run dev
bunx vitest run --maxWorkers=2
```

The generated integration uses public `VITE_*` backend settings in `.env`. Production server configuration is managed by Lovable Cloud; do not expose service credentials in browser code. Migrations in `drizzle/migrations` are platform-managed and already applied.

## Deploy

Use **Publish** in Lovable, choose the public app address or connect your domain, then open that published address. Download the QR codes again there so printed entrance URLs point to the permanent published origin. Check `/scan/A_ENTRY`, staff sign-in, an unmapped route, feedback and camera permission handling before campus rollout.

## Validation boundaries

Unit tests use explicitly DEMO graph data only in tests, never in the campus database. The real initial dataset contains zero edges. Successful surveyed navigation can be tested only after actual measured paths are entered. Physical camera scanning needs a device camera and a printed/displayed QR; uploaded QR image decoding is testable without hardware.

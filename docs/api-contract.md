# Buna House — Backend API Contract (v1)

All frontend data access goes through the `CafeApiClient` interface (`src/lib/api/client.ts`) and the typed domain services (`src/lib/services/index.ts`).

Data mode is centrally controlled in `src/config/data-mode.ts`:
- `NEXT_PUBLIC_DATA_MODE=mock` (default): uses `MockCafeApi` with `localStorage` persistence and simulated latencies/outcomes.
- `NEXT_PUBLIC_DATA_MODE=api` + `NEXT_PUBLIC_API_BASE_URL=<url>`: uses `HttpCafeApi` via `fetch`. **Never silently falls back to mock data when the backend fails.** Note that `NEXT_PUBLIC_*` variables are inlined at build time, so rebuild the application when switching modes.

See [openapi.yaml](./openapi.yaml) for the machine-readable OpenAPI 3.1 specification.

## Conventions
- **Monetary values**: Represented as integer minor units (`ETB` × 100, e.g., `14000` = `140.00 ETB`) in `amountMinor` fields to prevent IEEE-754 floating point drift.
- **Error envelope**:
  ```json
  {
    "code": "ORDERING_PAUSED",
    "message": "Ordering is paused because this table requested the bill.",
    "details": {}
  }
  ```
- **Idempotency**: Order creation and payment initiation accept an `Idempotency-Key` header / field so retries never create duplicate orders or double charges.

---

## Endpoints Summary

| Domain | Method & Path | Operation | Notes |
| --- | --- | --- | --- |
| Sessions | `GET /api/v1/sessions/current` | Retrieve current table session | Returns `ACTIVE`, `BILL_REQUESTED`, `EXPIRED`, `ENDED`, or `INVALID_QR`. |
| Sessions | `POST /api/v1/sessions/scan` | Validate QR token & join active session | Never silently recreates ended/expired sessions; returns `410` or `404` for invalid/rotated QR. |
| Sessions | `POST /api/v1/sessions/{sessionId}/request-bill` | Request bill & pause ordering | Transitions `ACTIVE` → `BILL_REQUESTED` (`orderingStatus: PAUSED`). |
| Sessions | `POST /api/v1/sessions/{sessionId}/reopen` | Staff reopen table ordering | Staff-controlled transition `BILL_REQUESTED` → `ACTIVE`. |
| Sessions | `POST /api/v1/sessions/{sessionId}/close` | Staff end table session | Transitions session → `ENDED` (`orderingStatus: CLOSED`). |
| Menu | `GET /api/v1/menu` | Retrieve categories & products | Includes availability, weekly special, and option groups. |
| Menu | `GET /api/v1/menu/products/{slug}` | Retrieve single product | Full customization schema & sold-out flags. |
| Orders | `GET /api/v1/sessions/{sessionId}/orders` | Retrieve table orders | Chronological orders for active session. |
| Orders | `POST /api/v1/sessions/{sessionId}/orders` | Create new table order | Rejects if `orderingStatus !== 'OPEN'`, sold-out option chosen, or required option missing. |
| Orders | `GET /api/v1/orders/{orderId}` | Retrieve order details & status | Returns 4-stage status (`WAITING`, `PLACED`, `PREPARING`, `SERVED`) or `CANCELLED`. |
| Orders | `POST /api/v1/orders/{orderId}/cancel` | Cancel eligible order | Allowed only when status is `WAITING` or `PLACED`. Returns `409 Conflict` otherwise. |
| Staff | `POST /api/v1/sessions/{sessionId}/staff-requests` | Request staff assistance | Creates `ASSISTANCE` request; rejected on `ENDED`/`EXPIRED`/`INVALID_QR`. |
| Billing | `GET /api/v1/sessions/{sessionId}/bill` | Retrieve table billing breakdown | Supports optional `?seats=terracotta,sage` filter for Pay by Color Seat. |
| Payments | `GET /api/v1/payments/availability` | Check online payment gateway status | Distinguishes `AVAILABLE` vs `TEMPORARILY_UNAVAILABLE` (counter remains open). |
| Payments | `POST /api/v1/sessions/{sessionId}/payments` | Initiate payment request | Validates mode, seats, tip, channel (`ONLINE` vs `COUNTER`), and availability. |
| Payments | `POST /api/v1/payments/{paymentId}/confirm` | Confirm / reconcile payment | Transitions `PROCESSING` → `SUCCESSFUL`, `FAILED`, or `PENDING_VERIFICATION`. |
| Content | `GET /api/v1/content/articles` | Retrieve Digital Gazettes & stories | Curated café editorial articles and audio metadata. |

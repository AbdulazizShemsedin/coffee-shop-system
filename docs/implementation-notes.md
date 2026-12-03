# Buna House — Implementation & Design Audit Notes

## 1. Error & Exceptional State Inventory
| Reference Asset | Heading | Trigger Condition | Screen / Placement | Recovery Action |
| --- | --- | --- | --- | --- |
| `Screenshot 2026-12-02 232718.png` (left) | `Oops, Session Expired` | Expired, rotated, closed, or unknown QR token | `/session/invalid-qr` & `SessionGate` | `Scan QR Code Again` (camera + manual QR fallback) |
| `Screenshot 2026-12-02 232718.png` (center) | `Your Table Session Ended` | Staff ended table session or session expired legitimately | `/session/ended` & `SessionGate` | `Scan QR Code Again` (authorizes new active session) |
| `Screenshot 2026-12-02 232718.png` (right) | `The Payment Didn't Go Through` | Definitive online gateway timeout or decline | `/bill/failed` | `Try Payment Again` or `Back to Bill Overview` |
| `Screenshot 2026-12-02 232727.png` (left) | `Ordering is paused` (`BILL REQUESTED`) | Customer clicked `Ask for the bill` | Inline banner on `/menu`, `/`, `/menu/[slug]`, `/cart`, `/orders` | Staff reopens table (`reopenTable`) |
| `Screenshot 2026-12-02 232727.png` (right) | `Online payment isn't available right now.` | Online gateway status `TEMPORARILY_UNAVAILABLE` | Inline rose warning card on `/bill` | Switch to counter settlement (`Cash, Telebirr & POS accepted at counter`) |

## 2. Resolved Design Discrepancies
- **Iced Cafe Latte Price (`300 ETB` vs `140 ETB`)**: `Screenshot 2026-12-02 212854.png` displays `300 ETB` on Weekly Special whereas `Screenshot 2026-12-02 212952.png` displays `140.00 ETB` on Item Options. Centralized on `30000` minor units (`300 ETB`) in `src/lib/mock/data.ts` so Weekly Special, Item Options, Cart, and Billing stay consistent from a single configurable source of truth.
- **Americano Sold-Out State**: `Screenshot 2026-12-02 212907.png` depicts `Americano` (`320 ETB`) as `SOLD OUT` with faded cup imagery and disabled `Order +`. Enabled `isSoldOut: true` on `prod-iced-americano` in `src/lib/mock/data.ts`.
- **Prototype Totals & Tax/Tip Math**: Replaced static prototype numbers (`730.00 ETB` vs `435.00 ETB` on Cart, `80.75 ETB` vs `90.75 ETB` 15% tip on `605.00 ETB`) with exact integer-minor-unit computation in `src/features/billing/calculator.ts`.
- **Tender Articles**: Replaced placeholder municipal tender copy on Read/Confirmation with curated Buna House roastery and Addis cultural dispatches (`src/lib/mock/data.ts`) paired with a playable local audio file (`/audio/sidama-deep-dive.wav`) so no fabricated government procurement records or unplayable audio stubs exist.

# Buna House — Frontend Architecture

## Layer Overview
- **Routes (`src/app/`)**: Next.js App Router pages (`/`, `/menu`, `/menu/[slug]`, `/cart`, `/orders`, `/orders/[id]`, `/orders/[id]/confirmation`, `/bill`, `/bill/failed`, `/read`, `/session/invalid-qr`, `/session/ended`, `/qr/[token]`, `/offline`, `/manifest.webmanifest`).
- **Feature Modules (`src/features/`)**: Self-contained screen modules (`home`, `menu`, `products`, `cart`, `orders`, `billing`, `payments`, `content`).
- **Shared Components (`src/components/`)**:
  - `layout/AppShell.tsx`: Mobile-first `460px` container, offline indicator, PWA install banner, SW registration, toast banner, and staff simulation drawer.
  - `navigation/BottomNav.tsx` & `SubPageHeader.tsx`: Floating dark espresso navigation pill (`Menu`, `Read`, `Orders`, `Bill`) and sub-flow headers.
  - `sessions/`: `SessionGate.tsx`, `SessionExceptionScreen.tsx`, `QrScannerModal.tsx`.
  - `ui/`: `ConfirmDialog.tsx`, `PausedOrderingBanner.tsx`, `SeatTagPill.tsx`, `ToastBanner.tsx`.
- **State Management (`src/store/cafe-store.ts`)**: Single Zustand store with `localStorage` persistence for client preferences (`cart`, `baristaNote`, `favorites`, `billingMode`, `selectedBillSeats`, `tipPercent`, `selectedPaymentMethod`).
- **Centralized Calculations (`src/features/billing/calculator.ts`)**: Pure integer minor-unit arithmetic (`1 ETB = 100 minor units`) shared by Cart, Orders, Billing, and Payment screens.
- **API & Mock Layer (`src/lib/api/`)**: `CafeApiClient` interface implemented by `MockCafeApi` (`localStorage`-persisted mock DB) and `HttpCafeApi` (`fetch` client), selected via `NEXT_PUBLIC_USE_MOCKS`.

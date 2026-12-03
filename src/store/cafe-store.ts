'use client';

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  buildCartConfigKey,
  buildCartItem,
  calculateBillSummary,
  calculateCartTotals,
} from '@/features/billing/calculator';
import { ApiError } from '@/lib/api';
import {
  contentService,
  menuService,
  orderService,
  paymentService,
  qrCodeService,
  sessionService,
  staffRequestService,
  trackingService,
} from '@/lib/services';
import {
  BillingMode,
  BillSummary,
  CartItem,
  EditorialArticle,
  MenuCategory,
  Order,
  OrderStatus,
  PaymentAttempt,
  PaymentChannel,
  PaymentGatewayAvailability,
  PaymentMethod,
  Product,
  SeatColor,
  SelectedOptionItem,
  StaffRequest,
  TableSession,
  TableSessionStatus,
  TipPercent,
} from '@/types/domain';

export interface ToastMessage {
  id: string;
  tone: 'success' | 'error' | 'info';
  text: string;
}

const UNINITIALIZED_SESSION: TableSession = {
  id: '',
  sessionCode: '',
  tableNumber: '',
  branchName: '',
  status: 'ACTIVE',
  orderingStatus: 'OPEN',
  pairingCode: '',
  serverName: '',
  serverVerified: false,
  qrToken: '',
  startedAt: '',
  expiresAt: '',
};

interface CafeStoreState {
  hydrated: boolean;
  initializing: boolean;
  apiError: string | null;
  session: TableSession;
  categories: MenuCategory[];
  products: Product[];
  articles: EditorialArticle[];
  cart: CartItem[];
  baristaNote: string;
  favorites: string[];
  orders: Order[];
  staffRequests: StaffRequest[];
  paymentAvailability: PaymentGatewayAvailability;
  paymentAttempts: PaymentAttempt[];
  lastPaymentAttempt: PaymentAttempt | null;
  billingMode: BillingMode;
  selectedBillSeats: SeatColor[];
  tipPercent: TipPercent;
  selectedPaymentMethod: PaymentMethod;
  selectedPaymentChannel: PaymentChannel;
  toast: ToastMessage | null;
  isSubmittingOrder: boolean;
  isProcessingPayment: boolean;

  // Actions
  initialize: () => Promise<void>;
  showToast: (tone: ToastMessage['tone'], text: string) => void;
  dismissToast: () => void;
  toggleFavorite: (productId: string) => void;
  addToCart: (params: {
    product: Product;
    selectedOptions: SelectedOptionItem[];
    seatColors: SeatColor[];
    quantity: number;
    editingCartItemId?: string;
  }) => { ok: boolean; error?: string };
  updateCartQuantity: (cartItemId: string, delta: number) => void;
  removeCartItem: (cartItemId: string) => void;
  toggleAddonInCart: (product: Product) => { ok: boolean; error?: string };
  setBaristaNote: (note: string) => void;
  clearCart: () => void;

  // Service-backed actions
  submitOrder: () => Promise<{ ok: boolean; order?: Order; error?: string }>;
  quickTopUpProduct: (product: Product) => Promise<{ ok: boolean; order?: Order; error?: string }>;
  cancelOrder: (orderId: string) => Promise<{ ok: boolean; error?: string }>;
  callStaff: (message?: string) => Promise<{ ok: boolean; error?: string }>;
  requestBill: () => Promise<{ ok: boolean; error?: string }>;
  scanQrCode: (token: string) => Promise<{ ok: boolean; session?: TableSession; error?: string }>;

  // Billing & Payment preferences
  setBillingMode: (mode: BillingMode) => void;
  toggleBillSeat: (seat: SeatColor) => void;
  setTipPercent: (tip: TipPercent) => void;
  setPaymentMethod: (method: PaymentMethod, channel?: PaymentChannel) => void;
  submitPayment: (options?: {
    simulateOutcome?: 'SUCCESS' | 'GATEWAY_TIMEOUT' | 'DECLINED' | 'UNAVAILABLE' | 'PENDING';
  }) => Promise<{ ok: boolean; attempt?: PaymentAttempt; error?: string }>;

  // Mock-only simulation helpers (reject in API mode)
  staffReopenTable: () => Promise<void>;
  staffCloseSession: () => Promise<void>;
  simulateSessionStatus: (status: TableSessionStatus) => Promise<void>;
  simulateAdvanceOrder: (orderId: string, nextStatus: OrderStatus) => Promise<void>;
  simulateVerifyOrder: (orderId: string) => Promise<void>;
  simulateSetPaymentAvailability: (avail: PaymentGatewayAvailability) => Promise<void>;
  resetDemo: () => Promise<void>;
}

function isOfflineNow(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

function getDefaultOptionsForProduct(product: Product): SelectedOptionItem[] {
  const defaults: SelectedOptionItem[] = [];
  for (const group of product.customizationGroups) {
    const defOpt =
      group.options.find((o) => o.isDefault && !o.isSoldOut) ??
      group.options.find((o) => !o.isSoldOut);
    if (defOpt && (group.required || group.type === 'milk' || group.type === 'temperature')) {
      defaults.push({
        groupId: group.id,
        groupName: group.name,
        optionId: defOpt.id,
        optionLabel: defOpt.label,
        priceDeltaMinor: defOpt.priceDeltaMinor,
      });
    }
  }
  return defaults;
}

export const useCafeStore = create<CafeStoreState>()(
  persist(
    (set, get) => ({
      hydrated: false,
      initializing: false,
      apiError: null,
      session: UNINITIALIZED_SESSION,
      categories: [],
      products: [],
      articles: [],
      cart: [],
      baristaNote: '',
      favorites: [],
      orders: [],
      staffRequests: [],
      paymentAvailability: 'AVAILABLE',
      paymentAttempts: [],
      lastPaymentAttempt: null,
      billingMode: 'ALL_TABLE',
      selectedBillSeats: ['terracotta'],
      tipPercent: 15,
      selectedPaymentMethod: 'TELEBIRR',
      selectedPaymentChannel: 'ONLINE',
      toast: null,
      isSubmittingOrder: false,
      isProcessingPayment: false,

      initialize: async () => {
        if (get().initializing) return;
        set({ initializing: true, apiError: null });
        try {
          const [session, catalog, articles, paymentAvailability] = await Promise.all([
            sessionService.getCurrentSession(),
            menuService.getCatalog(),
            contentService.listArticles(),
            paymentService.getAvailability(),
          ]);
          const [orders, staffRequests, paymentAttempts] = await Promise.all([
            orderService.listForSession(session.id),
            staffRequestService.list(session.id),
            paymentService.listAttempts(session.id),
          ]);
          set({
            hydrated: true,
            initializing: false,
            apiError: null,
            session,
            categories: catalog.categories,
            products: catalog.products,
            articles,
            orders,
            staffRequests,
            paymentAvailability,
            paymentAttempts,
          });
        } catch (err) {
          const msg =
            err instanceof Error
              ? err.message
              : 'Failed to load Buna House session data.';
          set({
            hydrated: true,
            initializing: false,
            apiError: msg,
          });
        }
      },

      showToast: (tone, text) => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        set({ toast: { id, tone, text } });
      },

      dismissToast: () => set({ toast: null }),

      toggleFavorite: (productId) => {
        set((state) => {
          const exists = state.favorites.includes(productId);
          return {
            favorites: exists
              ? state.favorites.filter((id) => id !== productId)
              : [...state.favorites, productId],
          };
        });
      },

      addToCart: ({ product, selectedOptions, seatColors, quantity, editingCartItemId }) => {
        const { session } = get();
        if (session.orderingStatus !== 'OPEN' || session.status !== 'ACTIVE') {
          const msg =
            session.status === 'BILL_REQUESTED'
              ? 'Ordering is paused because your table requested the bill.'
              : 'This table session is closed for ordering.';
          get().showToast('error', msg);
          return { ok: false, error: msg };
        }
        if (product.isSoldOut) {
          const msg = `${product.name} is currently sold out.`;
          get().showToast('error', msg);
          return { ok: false, error: msg };
        }

        for (const group of product.customizationGroups) {
          const chosen = selectedOptions.filter((o) => o.groupId === group.id);
          if (group.required && chosen.length === 0) {
            const msg = `Please select ${group.name}.`;
            get().showToast('error', msg);
            return { ok: false, error: msg };
          }
          for (const opt of chosen) {
            const def = group.options.find((o) => o.id === opt.optionId);
            if (def?.isSoldOut) {
              const msg = `${def.label} is sold out.`;
              get().showToast('error', msg);
              return { ok: false, error: msg };
            }
          }
        }

        set((state) => {
          const nextSeatColors: SeatColor[] =
            seatColors.length > 0 ? seatColors : ['terracotta'];
          const configKey = buildCartConfigKey(
            product.id,
            selectedOptions,
            nextSeatColors,
          );

          if (editingCartItemId) {
            const updatedCart = state.cart.map((item) =>
              item.id === editingCartItemId
                ? buildCartItem(item.id, product, selectedOptions, nextSeatColors, quantity)
                : item,
            );
            return { cart: updatedCart };
          }

          const existingIdx = state.cart.findIndex((i) => i.configKey === configKey);
          if (existingIdx !== -1) {
            const existing = state.cart[existingIdx]!;
            const merged = buildCartItem(
              existing.id,
              product,
              selectedOptions,
              nextSeatColors,
              existing.quantity + quantity,
            );
            const nextCart = [...state.cart];
            nextCart[existingIdx] = merged;
            return { cart: nextCart };
          }

          const newItem = buildCartItem(
            `ci-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            product,
            selectedOptions,
            nextSeatColors,
            quantity,
          );
          return { cart: [...state.cart, newItem] };
        });

        get().showToast('success', `Added ${product.name} to your table order`);
        return { ok: true };
      },

      updateCartQuantity: (cartItemId, delta) => {
        set((state) => {
          const nextCart: CartItem[] = [];
          for (const item of state.cart) {
            if (item.id !== cartItemId) {
              nextCart.push(item);
              continue;
            }
            const nextQty = item.quantity + delta;
            if (nextQty <= 0) continue;
            nextCart.push({
              ...item,
              quantity: nextQty,
              lineTotalMinor: item.unitTotalMinor * nextQty,
            });
          }
          return { cart: nextCart };
        });
      },

      removeCartItem: (cartItemId) => {
        set((state) => ({
          cart: state.cart.filter((item) => item.id !== cartItemId),
        }));
      },

      toggleAddonInCart: (product) => {
        const state = get();
        if (state.session.orderingStatus !== 'OPEN' || state.session.status !== 'ACTIVE') {
          const msg = 'Ordering is paused because your table requested the bill.';
          state.showToast('error', msg);
          return { ok: false, error: msg };
        }
        const existing = state.cart.find((i) => i.productId === product.id);
        if (existing) {
          state.removeCartItem(existing.id);
          return { ok: true };
        }
        return state.addToCart({
          product,
          selectedOptions: [],
          seatColors: ['terracotta'],
          quantity: 1,
        });
      },

      setBaristaNote: (note) => set({ baristaNote: note.slice(0, 500) }),

      clearCart: () => set({ cart: [], baristaNote: '' }),

      submitOrder: async () => {
        if (isOfflineNow()) {
          const msg =
            'You are currently offline. Your cart is saved locally — reconnect to send your order.';
          get().showToast('error', msg);
          return { ok: false, error: msg };
        }

        const { session, cart, baristaNote } = get();
        if (cart.length === 0) {
          return { ok: false, error: 'Your table order is empty.' };
        }

        set({ isSubmittingOrder: true });
        try {
          const idempotencyKey = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
          const order = await orderService.submit({
            sessionId: session.id,
            idempotencyKey,
            note: baristaNote,
            items: cart.map((item) => ({
              productId: item.productId,
              selectedOptions: item.selectedOptions,
              seatColors: item.seatColors,
              quantity: item.quantity,
            })),
          });
          set((state) => ({
            orders: [order, ...state.orders.filter((o) => o.id !== order.id)],
            cart: [],
            baristaNote: '',
            isSubmittingOrder: false,
          }));
          return { ok: true, order };
        } catch (err) {
          const msg =
            err instanceof ApiError ? err.message : 'Unable to submit order right now.';
          set({ isSubmittingOrder: false });
          get().showToast('error', msg);
          return { ok: false, error: msg };
        }
      },

      quickTopUpProduct: async (product) => {
        if (isOfflineNow()) {
          const msg = 'You are offline. Reconnect to add a top-up to your table.';
          get().showToast('error', msg);
          return { ok: false, error: msg };
        }
        const { session } = get();
        const selectedOptions = getDefaultOptionsForProduct(product);
        try {
          const idempotencyKey = `topup-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
          const order = await orderService.submit({
            sessionId: session.id,
            idempotencyKey,
            note: 'Quick table top-up',
            items: [
              {
                productId: product.id,
                selectedOptions,
                seatColors: ['terracotta'],
                quantity: 1,
              },
            ],
          });
          set((state) => ({
            orders: [order, ...state.orders],
          }));
          get().showToast('success', `Added ${product.name} to Table ${session.tableNumber}`);
          return { ok: true, order };
        } catch (err) {
          const msg =
            err instanceof ApiError ? err.message : 'Could not add top-up item.';
          get().showToast('error', msg);
          return { ok: false, error: msg };
        }
      },

      cancelOrder: async (orderId) => {
        if (isOfflineNow()) {
          const msg = 'Cannot cancel an order while offline.';
          get().showToast('error', msg);
          return { ok: false, error: msg };
        }
        try {
          const updated = await orderService.cancel(orderId);
          set((state) => ({
            orders: state.orders.map((o) => (o.id === updated.id ? updated : o)),
          }));
          get().showToast('info', `Order #${updated.orderNumber} was cancelled.`);
          return { ok: true };
        } catch (err) {
          const msg =
            err instanceof ApiError ? err.message : 'Could not cancel this order.';
          get().showToast('error', msg);
          return { ok: false, error: msg };
        }
      },

      callStaff: async (message = 'Customer requested table assistance') => {
        if (isOfflineNow()) {
          const msg = 'Cannot reach staff while offline. Please try again when connected.';
          get().showToast('error', msg);
          return { ok: false, error: msg };
        }
        const { session } = get();
        try {
          const req = await staffRequestService.requestAssistance({
            sessionId: session.id,
            type: 'ASSISTANCE',
            message,
          });
          set((state) => ({
            staffRequests: [req, ...state.staffRequests],
          }));
          get().showToast(
            'success',
            `Attendant notified for Table ${session.tableNumber}`,
          );
          return { ok: true };
        } catch (err) {
          const msg =
            err instanceof ApiError ? err.message : 'Unable to send staff request.';
          get().showToast('error', msg);
          return { ok: false, error: msg };
        }
      },

      requestBill: async () => {
        if (isOfflineNow()) {
          const msg = 'Cannot request the bill while offline.';
          get().showToast('error', msg);
          return { ok: false, error: msg };
        }
        const { session } = get();
        try {
          const updatedSession = await sessionService.requestBill(session.id);
          const staffRequests = await staffRequestService.list(session.id);
          set({ session: updatedSession, staffRequests });
          get().showToast(
            'info',
            `Bill requested for Table ${updatedSession.tableNumber}. Ordering is now paused.`,
          );
          return { ok: true };
        } catch (err) {
          const msg =
            err instanceof ApiError ? err.message : 'Could not request the bill.';
          get().showToast('error', msg);
          return { ok: false, error: msg };
        }
      },

      scanQrCode: async (token) => {
        if (isOfflineNow()) {
          const msg = 'Scanning a new table QR code requires an active connection.';
          get().showToast('error', msg);
          return { ok: false, error: msg };
        }
        try {
          const nextSession = await qrCodeService.validateAndJoin(token);
          const [orders, staffRequests, paymentAttempts] = await Promise.all([
            orderService.listForSession(nextSession.id),
            staffRequestService.list(nextSession.id),
            paymentService.listAttempts(nextSession.id),
          ]);
          set({
            apiError: null,
            session: nextSession,
            orders,
            staffRequests,
            paymentAttempts,
            lastPaymentAttempt: null,
          });
          return { ok: true, session: nextSession };
        } catch (err) {
          const msg =
            err instanceof ApiError ? err.message : 'Failed to validate QR code.';
          get().showToast('error', msg);
          return { ok: false, error: msg };
        }
      },

      setBillingMode: (mode) => set({ billingMode: mode }),

      toggleBillSeat: (seat) => {
        set((state) => {
          const exists = state.selectedBillSeats.includes(seat);
          if (exists && state.selectedBillSeats.length === 1) {
            return state;
          }
          return {
            selectedBillSeats: exists
              ? state.selectedBillSeats.filter((s) => s !== seat)
              : [...state.selectedBillSeats, seat],
          };
        });
      },

      setTipPercent: (tipPercent) => set({ tipPercent }),

      setPaymentMethod: (method, channel) => {
        const resolvedChannel: PaymentChannel =
          channel ?? (method === 'CASH' ? 'COUNTER' : 'ONLINE');
        set({
          selectedPaymentMethod: method,
          selectedPaymentChannel: resolvedChannel,
        });
      },

      submitPayment: async (options) => {
        if (isOfflineNow()) {
          const msg =
            'Offline mode: payment requests cannot be submitted without connectivity.';
          get().showToast('error', msg);
          return { ok: false, error: msg };
        }

        const state = get();
        set({ isProcessingPayment: true });
        try {
          const idempotencyKey = `pay-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
          const attempt = await paymentService.initiate({
            sessionId: state.session.id,
            idempotencyKey,
            mode: state.billingMode,
            selectedSeatColors:
              state.billingMode === 'BY_SEAT'
                ? state.selectedBillSeats
                : ['terracotta', 'sage', 'rose', 'slate'],
            method: state.selectedPaymentMethod,
            channel: state.selectedPaymentChannel,
            tipPercent: state.tipPercent,
            simulateOutcome: options?.simulateOutcome,
          });
          set((prev) => ({
            paymentAttempts: [attempt, ...prev.paymentAttempts],
            lastPaymentAttempt: attempt,
            isProcessingPayment: false,
          }));
          return { ok: attempt.status === 'SUCCESSFUL', attempt };
        } catch (err) {
          const msg =
            err instanceof ApiError ? err.message : 'Payment initiation failed.';
          set({ isProcessingPayment: false });
          get().showToast('error', msg);
          return { ok: false, error: msg };
        }
      },

      staffReopenTable: async () => {
        const { session } = get();
        try {
          const updated = await sessionService.reopenTable(session.id);
          set({ session: updated });
          get().showToast('success', `Staff reopened Table ${updated.tableNumber} for ordering.`);
        } catch (err) {
          const msg =
            err instanceof ApiError ? err.message : 'Unable to reopen table.';
          get().showToast('error', msg);
        }
      },

      staffCloseSession: async () => {
        const { session } = get();
        const updated = await sessionService.closeSession(session.id);
        set({ session: updated });
      },

      simulateSessionStatus: async (status) => {
        const updated = await sessionService.simulateSetStatus(status);
        set({ session: updated });
      },

      simulateAdvanceOrder: async (orderId, nextStatus) => {
        const updated = await trackingService.advanceStage(orderId, nextStatus);
        set((state) => ({
          orders: state.orders.map((o) => (o.id === updated.id ? updated : o)),
        }));
      },

      simulateVerifyOrder: async (orderId) => {
        const updated = await trackingService.verifyOrder(orderId);
        set((state) => ({
          orders: state.orders.map((o) => (o.id === updated.id ? updated : o)),
        }));
      },

      simulateSetPaymentAvailability: async (avail) => {
        const next = await paymentService.setMockAvailability(avail);
        set({ paymentAvailability: next });
      },

      resetDemo: async () => {
        const [session, catalog, articles] = await Promise.all([
          sessionService.resetDemo(),
          menuService.getCatalog(),
          contentService.listArticles(),
        ]);
        set({
          hydrated: true,
          apiError: null,
          session,
          categories: catalog.categories,
          products: catalog.products,
          articles,
          cart: [],
          baristaNote: '',
          orders: [],
          staffRequests: [],
          paymentAvailability: 'AVAILABLE',
          paymentAttempts: [],
          lastPaymentAttempt: null,
          billingMode: 'ALL_TABLE',
          selectedBillSeats: ['terracotta'],
          tipPercent: 15,
          selectedPaymentMethod: 'TELEBIRR',
          selectedPaymentChannel: 'ONLINE',
        });
      },
    }),
    {
      name: 'buna-house-client-state-v1',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        cart: state.cart,
        baristaNote: state.baristaNote,
        favorites: state.favorites,
        billingMode: state.billingMode,
        selectedBillSeats: state.selectedBillSeats,
        tipPercent: state.tipPercent,
        selectedPaymentMethod: state.selectedPaymentMethod,
        selectedPaymentChannel: state.selectedPaymentChannel,
      }),
    },
  ),
);

export function selectCartTotals(cart: CartItem[]) {
  return calculateCartTotals(cart);
}

export function selectBillSummary(state: CafeStoreState): BillSummary {
  return calculateBillSummary({
    session: state.session,
    orders: state.orders,
    payments: state.paymentAttempts,
    mode: state.billingMode,
    selectedSeats: state.selectedBillSeats,
    tipPercent: state.tipPercent,
  });
}

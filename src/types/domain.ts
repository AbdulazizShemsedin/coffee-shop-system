export type SeatColor = 'terracotta' | 'sage' | 'rose' | 'slate';

export type TableSessionStatus =
  | 'ACTIVE'
  | 'BILL_REQUESTED'
  | 'EXPIRED'
  | 'ENDED'
  | 'INVALID_QR';

export type OrderingStatus = 'OPEN' | 'PAUSED' | 'CLOSED';

export type OrderStatus =
  | 'WAITING'
  | 'PLACED'
  | 'PREPARING'
  | 'SERVED'
  | 'CANCELLED';

export type PaymentGatewayAvailability = 'AVAILABLE' | 'TEMPORARILY_UNAVAILABLE';

export type PaymentStatus =
  | 'AVAILABLE'
  | 'TEMPORARILY_UNAVAILABLE'
  | 'PROCESSING'
  | 'FAILED'
  | 'PENDING_VERIFICATION'
  | 'SUCCESSFUL';

export type PaymentMethod = 'TELEBIRR' | 'CBE_BIRR' | 'OTHER_QR' | 'CASH';

export type PaymentChannel = 'ONLINE' | 'COUNTER';

export type BillingMode = 'ALL_TABLE' | 'BY_SEAT';

export type TipPercent = 0 | 10 | 15 | 20;

export interface TableSession {
  id: string;
  sessionCode: string;
  tableNumber: string;
  branchName: string;
  status: TableSessionStatus;
  orderingStatus: OrderingStatus;
  pairingCode: string;
  serverName: string;
  serverVerified: boolean;
  qrToken: string;
  startedAt: string;
  expiresAt: string;
}

export interface MenuCategory {
  id: string;
  slug: string;
  name: string;
  eyebrow: string;
  subtitle: string;
  sortOrder: number;
}

export interface CustomizationOption {
  id: string;
  label: string;
  sublabel?: string;
  priceDeltaMinor: number;
  isDefault?: boolean;
  isSoldOut?: boolean;
  badge?: string;
}

export type CustomizationGroupType = 'size' | 'milk' | 'temperature' | 'extras';

export interface CustomizationGroup {
  id: string;
  type: CustomizationGroupType;
  name: string;
  subtitle: string;
  required: boolean;
  maxSelections: number;
  options: CustomizationOption[];
}

export interface Product {
  id: string;
  slug: string;
  categoryId: string;
  subSection?: string;
  name: string;
  italicWord?: string;
  description: string;
  basePriceMinor: number;
  imagePath: string;
  servingBadge: string;
  isWeeklySpecial?: boolean;
  isFeaturedHero?: boolean;
  isSoldOut?: boolean;
  isAddOn?: boolean;
  hasBeanBadge?: boolean;
  customizationGroups: CustomizationGroup[];
}

export interface SelectedOptionItem {
  groupId: string;
  groupName: string;
  optionId: string;
  optionLabel: string;
  priceDeltaMinor: number;
}

export interface CartItem {
  id: string;
  configKey: string;
  productId: string;
  productSlug: string;
  productName: string;
  productImage: string;
  unitBasePriceMinor: number;
  selectedOptions: SelectedOptionItem[];
  seatColors: SeatColor[];
  quantity: number;
  unitTotalMinor: number;
  lineTotalMinor: number;
}

export interface OrderItemRecord {
  id: string;
  productId: string;
  productName: string;
  productImage: string;
  summaryText: string;
  selectedOptions: SelectedOptionItem[];
  seatColors: SeatColor[];
  quantity: number;
  unitTotalMinor: number;
  lineTotalMinor: number;
}

export interface Order {
  id: string;
  orderNumber: number;
  sessionId: string;
  tableNumber: string;
  pairingCode: string;
  status: OrderStatus;
  staffVerified: boolean;
  items: OrderItemRecord[];
  note: string;
  subtotalMinor: number;
  totalMinor: number;
  createdAt: string;
  updatedAt: string;
}

export type StaffRequestType = 'ASSISTANCE' | 'BILL' | 'REOPEN_TABLE';

export interface StaffRequest {
  id: string;
  sessionId: string;
  tableNumber: string;
  type: StaffRequestType;
  message: string;
  status: 'PENDING' | 'ACKNOWLEDGED' | 'RESOLVED';
  createdAt: string;
}

export interface BillLineItem {
  orderItemId: string;
  orderId: string;
  productName: string;
  summaryText: string;
  quantity: number;
  seatColors: SeatColor[];
  fullLineTotalMinor: number;
  payableMinor: number;
  isSharedAcrossSeats: boolean;
}

export interface SeatBreakdown {
  seat: SeatColor;
  itemCount: number;
  amountMinor: number;
}

export interface BillSummary {
  sessionId: string;
  tableNumber: string;
  sessionCode: string;
  pairingCode: string;
  serverName: string;
  serverVerified: boolean;
  mode: BillingMode;
  selectedSeats: SeatColor[];
  items: BillLineItem[];
  totalItemCount: number;
  seatBreakdowns: SeatBreakdown[];
  subtotalMinor: number;
  includedVatMinor: number;
  includedServiceMinor: number;
  paidMinor: number;
  outstandingMinor: number;
  tipPercent: TipPercent;
  tipMinor: number;
  totalToSettleMinor: number;
  isFullyPaid: boolean;
}

export interface PaymentAttempt {
  id: string;
  idempotencyKey: string;
  sessionId: string;
  mode: BillingMode;
  selectedSeatColors: SeatColor[];
  method: PaymentMethod;
  channel: PaymentChannel;
  tipPercent: TipPercent;
  subtotalMinor: number;
  tipMinor: number;
  totalMinor: number;
  status: PaymentStatus;
  failureReason?: string;
  isDefinitiveFailure: boolean;
  referenceCode: string;
  createdAt: string;
}

export interface TenderProcurementMetric {
  label: string;
  value: string;
  sublabel: string;
  highlight?: boolean;
}

export interface EditorialArticle {
  id: string;
  slug: string;
  categoryBadge: string;
  filterCategory: 'Tenders' | 'Politics' | 'Health' | 'Podcasts';
  title: string;
  subtitle: string;
  summary: string;
  body: string[];
  readMinutes: number;
  imagePath: string;
  hasAudio: boolean;
  audioTitle?: string;
  audioDurationLabel?: string;
  audioPath?: string;
  // Optional Tender / Gazette detail fields matching Figma Tender Detail & Explore screens
  isTender?: boolean;
  closingLabel?: string;
  publisher?: string;
  budgetLabel?: string;
  publishedDate?: string;
  tenderRef?: string;
  imageCaption?: string;
  sectionHeading?: string;
  procurementData?: TenderProcurementMetric[];
  quote?: string;
  quoteAuthor?: string;
  criteria?: string[];
  dossier?: {
    title: string;
    meta: string;
    summary: string;
    submissionBox: string;
  };
}

export interface ApiErrorPayload {
  code:
    | 'ORDERING_PAUSED'
    | 'SESSION_INACTIVE'
    | 'INVALID_QR'
    | 'SESSION_ENDED'
    | 'VALIDATION_ERROR'
    | 'SOLD_OUT_OPTION'
    | 'ORDER_NOT_CANCELLABLE'
    | 'PAYMENT_UNAVAILABLE'
    | 'PAYMENT_FAILED'
    | 'OFFLINE'
    | 'NOT_FOUND';
  message: string;
  details?: Record<string, unknown>;
}

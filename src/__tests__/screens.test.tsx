import { render, screen, fireEvent } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SessionExceptionScreen } from '@/components/sessions/SessionExceptionScreen';
import { BillScreen } from '@/features/billing/BillScreen';
import { ReadScreen } from '@/features/content/ReadScreen';
import { MenuScreen } from '@/features/menu/MenuScreen';
import { PaymentFailedScreen } from '@/features/payments/PaymentFailedScreen';
import { ProductDetailScreen } from '@/features/products/ProductDetailScreen';
import {
  EDITORIAL_ARTICLES,
  INITIAL_ACTIVE_SESSION,
  MENU_CATEGORIES,
  PRODUCTS,
} from '@/lib/mock/data';
import { useCafeStore } from '@/store/cafe-store';

const mockPush = vi.fn();
const mockBack = vi.fn();
const mockRefresh = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
    back: mockBack,
    refresh: mockRefresh,
  }),
  usePathname: () => '/menu',
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('next/image', () => ({
  default: ({
    fill: _fill,
    priority: _priority,
    ...props
  }: React.ImgHTMLAttributes<HTMLImageElement> & {
    fill?: boolean;
    priority?: boolean;
  }) => {
    void _fill;
    void _priority;
    // eslint-disable-next-line @next/next/no-img-element
    return <img {...props} alt={props.alt ?? ''} />;
  },
}));

describe('Buna House UI & Exceptional State Screens', () => {
  beforeEach(() => {
    window.localStorage.clear();
    mockPush.mockReset();
    useCafeStore.setState({
      hydrated: true,
      session: { ...INITIAL_ACTIVE_SESSION },
      categories: MENU_CATEGORIES,
      products: PRODUCTS,
      articles: EDITORIAL_ARTICLES,
      cart: [],
      orders: [],
      paymentAttempts: [],
      lastPaymentAttempt: null,
      paymentAvailability: 'AVAILABLE',
      billingMode: 'ALL_TABLE',
      selectedBillSeats: ['terracotta'],
      tipPercent: 15,
      selectedPaymentMethod: 'TELEBIRR',
      selectedPaymentChannel: 'ONLINE',
    });
  });

  it('renders Invalid QR Code screen with spilled coffee illustration and Scan QR Code Again CTA', () => {
    render(<SessionExceptionScreen variant="INVALID_QR" />);
    expect(screen.getByText('Invalid QR Code')).toBeInTheDocument();
    expect(screen.getByText('Oops, Session Expired')).toBeInTheDocument();
    expect(
      screen.getByText(/This table's QR link was rotated or closed/i),
    ).toBeInTheDocument();
    const btn = screen.getByRole('button', { name: /Scan QR Code Again/i });
    expect(btn).toBeInTheDocument();
    fireEvent.click(btn);
    expect(screen.getByText('Scan Table QR Code')).toBeInTheDocument();
  });

  it('renders Table Session Ended screen cleanly distinct from Invalid QR', () => {
    render(<SessionExceptionScreen variant="ENDED" />);
    expect(screen.getByText('Table Session Ended')).toBeInTheDocument();
    expect(screen.getByText('Your Table Session Ended')).toBeInTheDocument();
    expect(
      screen.getByText(/Scan the QR code on your table again to keep ordering/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Scan QR Code Again/i }),
    ).toBeInTheDocument();
  });

  it('renders continuous editorial menu sections with sold-out Americano and working Weekly Special', () => {
    render(<MenuScreen />);
    expect(screen.getByText('Buna Traditional')).toBeInTheDocument();
    expect(screen.getByText('Macchiato')).toBeInTheDocument();
    expect(screen.getByText('Cappuccino')).toBeInTheDocument();
    expect(screen.getByText('Americano')).toBeInTheDocument();
    expect(screen.getAllByText('SOLD OUT').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Caramel Macchiato')).toBeInTheDocument();
    expect(screen.getByText('Dark Mocha Latte')).toBeInTheDocument();
    expect(screen.getByText('Cinnamon Tea')).toBeInTheDocument();
    expect(screen.getByText('Ginger Tea')).toBeInTheDocument();
    expect(screen.getByText('Lemon Iced Tea')).toBeInTheDocument();
    expect(screen.getByText('Orange Iced Tea')).toBeInTheDocument();
    expect(screen.getByText('Strawberry Iced Tea')).toBeInTheDocument();
  });

  it('shows Ordering is paused banner and disables ordering controls when BILL_REQUESTED', () => {
    useCafeStore.setState({
      session: {
        ...INITIAL_ACTIVE_SESSION,
        status: 'BILL_REQUESTED',
        orderingStatus: 'PAUSED',
      },
    });
    render(<MenuScreen />);
    expect(screen.getByTestId('ordering-paused-banner')).toBeInTheDocument();
    expect(screen.getByText('Ordering is paused')).toBeInTheDocument();
    expect(screen.getByText('BILL REQUESTED')).toBeInTheDocument();
    const pausedButtons = screen.getAllByRole('button', {
      name: /Order \+/i,
    });
    expect(pausedButtons.length).toBeGreaterThan(0);
    expect(pausedButtons[0]).toBeDisabled();
  });

  it('blocks sold-out Oat Milk selection and updates price dynamically on Product Detail', () => {
    render(<ProductDetailScreen slug="iced-cafe-latte" />);
    expect(screen.getByText('Iced Cafe Latte')).toBeInTheDocument();

    const oatBtn = screen.getByRole('button', { name: /Oat Milk/i });
    expect(oatBtn).toBeDisabled();

    // 300 Base + Regular (+20 ETB) + Whole Milk (+0 ETB) => 320.00 ETB
    expect(screen.getByTestId('product-unit-price')).toHaveTextContent('320.00');

    // Selecting Large (+40 ETB) => 340.00 ETB
    fireEvent.click(screen.getByRole('button', { name: /Large/i }));
    expect(screen.getByTestId('product-unit-price')).toHaveTextContent('340.00');
  });

  it('displays Online payment unavailable warning on Bill screen and preserves balance on Payment Failed screen', () => {
    useCafeStore.setState({
      paymentAvailability: 'TEMPORARILY_UNAVAILABLE',
      orders: [
        {
          id: 'ord-1',
          orderNumber: 1,
          sessionId: INITIAL_ACTIVE_SESSION.id,
          tableNumber: 'T12',
          pairingCode: 'A3F9',
          status: 'SERVED',
          staffVerified: true,
          note: '',
          subtotalMinor: 30000,
          totalMinor: 30000,
          createdAt: '2026-12-02T13:00:00Z',
          updatedAt: '2026-12-02T13:05:00Z',
          items: [
            {
              id: 'oi-1',
              productId: 'prod-butter-croissant',
              productName: 'Butter Croissant',
              productImage: '/images/products/butter-croissant.png',
              summaryText: 'Classic Hot',
              selectedOptions: [],
              seatColors: ['terracotta'],
              quantity: 2,
              unitTotalMinor: 15000,
              lineTotalMinor: 30000,
            },
          ],
        },
      ],
    });

    const { unmount } = render(<BillScreen />);
    expect(
      screen.getByTestId('online-payment-unavailable-warning'),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Online payment isn't available right now."),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Cash, Telebirr & POS accepted at counter'),
    ).toBeInTheDocument();
    // 300.00 + 15% tip = 345.00 ETB
    expect(screen.getByTestId('bill-total-to-settle')).toHaveTextContent(
      '345.00 ETB',
    );
    unmount();

    useCafeStore.setState({
      lastPaymentAttempt: {
        id: 'pay-fail-1',
        idempotencyKey: 'k-fail',
        sessionId: INITIAL_ACTIVE_SESSION.id,
        mode: 'ALL_TABLE',
        selectedSeatColors: ['terracotta'],
        method: 'TELEBIRR',
        channel: 'ONLINE',
        tipPercent: 15,
        subtotalMinor: 30000,
        tipMinor: 4500,
        totalMinor: 34500,
        status: 'FAILED',
        failureReason: 'Digital gateway timed out',
        isDefinitiveFailure: true,
        referenceCode: 'SIM-FAIL',
        createdAt: '2026-12-02T13:10:00Z',
      },
    });

    render(<PaymentFailedScreen />);
    expect(screen.getByText('Payment Failed')).toBeInTheDocument();
    expect(screen.getByText('Digital gateway timed out')).toBeInTheDocument();
    expect(screen.getByText("The Payment Didn't Go Through")).toBeInTheDocument();
    expect(
      screen.getByText(/Don't worry nothing was charged to your account/i),
    ).toBeInTheDocument();
    expect(screen.getByTestId('failed-outstanding-balance')).toHaveTextContent(
      '300.00 ETB',
    );
  });

  it('renders Explore / Read screen and opens Tender Detail with procurement metrics', () => {
    render(<ReadScreen />);
    expect(screen.getByText(/Explore Today's/i)).toBeInTheDocument();
    expect(screen.getByText("Today's Article")).toBeInTheDocument();
    expect(
      screen.getByText('MORNING PODCASTS & AUDIO BRIEFS'),
    ).toBeInTheDocument();

    const tenderCard = screen.getAllByRole('button', {
      name: /Addis Ababa Municipal Tenders 2026/i,
    })[0]!;
    fireEvent.click(tenderCard);

    expect(screen.getByText('Key Procurement Data')).toBeInTheDocument();
    expect(screen.getByText('Mandatory Submission Criteria')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Download RFP Document/i }),
    ).toBeInTheDocument();
  });
});

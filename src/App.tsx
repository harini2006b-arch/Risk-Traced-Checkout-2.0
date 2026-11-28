import { useEffect, useRef, useState } from 'react';
import { PRODUCTS, priceOf } from './domain/products';
import { MAX_QTY, MIN_QTY, parseQuantity, lineTotal, orderTotal, type Cart } from './domain/cart';
import { validateOrder, type Customer, type Errors } from './domain/validation';
import { createReferenceGenerator } from './domain/orderReference';
import { formatINR } from './domain/money';
import { QualityDashboard } from './platform/quality/QualityDashboard';

const PROCESSING_MS = 500; // local timer standing in for processing; widens the double-click window
const nextRef = createReferenceGenerator({
  now: () => new Date(),
  entropy: () => crypto.getRandomValues(new Uint16Array(1))[0],
});
const EMPTY: Customer = { name: '', email: '', address: '' };
type Confirmation = { ref: string; lines: { name: string; qty: number; unitPrice: number; lineTotal: number }[]; total: number; name: string };

function CartLine({ id, qty, locked, onSet, onRemove }: { id: string; qty: number; locked: boolean; onSet: (q: number) => void; onRemove: () => void }) {
  const product = PRODUCTS.find((p) => p.id === id)!;
  const [draft, setDraft] = useState(String(qty));
  const [err, setErr] = useState('');
  useEffect(() => setDraft(String(qty)), [qty]);
  const change = (raw: string) => {
    setDraft(raw);
    const q = parseQuantity(raw);
    if (q === null) setErr(`Enter a whole number from ${MIN_QTY} to ${MAX_QTY}.`);
    else { setErr(''); onSet(q); }
  };

  return (
    <li className="cart-item">
      <div className="cart-item-info">
        <div className="cart-item-badge">{id === 'widget-a' ? 'WA' : 'CB'}</div>
        <div className="cart-item-details">
          <span className="cart-item-name">{product.name}</span>
          <span className="cart-item-unit-price">{formatINR(product.priceMinor)} each</span>
        </div>
      </div>
      <div className="cart-item-controls">
        <div className="quantity-stepper">
          <button
            type="button"
            className="stepper-btn"
            aria-label={`Decrease ${product.name}`}
            disabled={locked || qty <= MIN_QTY}
            onClick={() => onSet(qty - 1)}
          >
            −
          </button>
          <input
            className="stepper-input"
            aria-label={`Quantity for ${product.name}`}
            inputMode="numeric"
            value={draft}
            disabled={locked}
            onChange={(e) => change(e.target.value)}
            onBlur={() => { setDraft(String(qty)); setErr(''); }}
          />
          <button
            type="button"
            className="stepper-btn"
            aria-label={`Increase ${product.name}`}
            disabled={locked || qty >= MAX_QTY}
            onClick={() => onSet(qty + 1)}
          >
            +
          </button>
        </div>
        <div className="cart-item-pricing">
          <span className="cart-line-total" data-testid={`line-total-${id}`}>
            {formatINR(lineTotal(id, qty))}
          </span>
          <button
            type="button"
            className="btn-remove"
            aria-label={`Remove ${product.name}`}
            disabled={locked}
            onClick={onRemove}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="3 6 5 6 21 6"></polyline>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
            </svg>
            Remove
          </button>
        </div>
      </div>
      {err && <span role="alert" className="err">{err}</span>}
    </li>
  );
}

export default function App() {
  const [cart, setCart] = useState<Cart>({});
  const [customer, setCustomer] = useState<Customer>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<'editing' | 'submitting' | 'confirmed'>('editing');
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [orderCount, setOrderCount] = useState(0);
  const [copied, setCopied] = useState(false);
  const [platformMode, setPlatformMode] = useState<'store' | 'sdet'>('store');

  // Layer 1: synchronous lock (state updates are batched; two clicks can run before a re-render).
  const lock = useRef(false);
  // Layer 3: idempotency key — one attempt id per checkout; a completed attempt cannot create a second order.
  const attempt = useRef(1);
  const completed = useRef(new Set<number>());
  const locked = status === 'submitting';

  const setQty = (id: string, q: number) => setCart((c) => ({ ...c, [id]: q }));
  const add = (id: string) => setCart((c) => ({ ...c, [id]: Math.min((c[id] ?? 0) + 1, MAX_QTY) }));
  const remove = (id: string) => setCart((c) => { const n = { ...c }; delete n[id]; return n; });

  const totalItemsCount = Object.values(cart).reduce((sum, q) => sum + q, 0);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (lock.current || completed.current.has(attempt.current)) return;
    const errs = validateOrder(cart, customer);
    setErrors(errs);
    if (Object.keys(errs).length) {
      const first = (['name', 'email', 'address'] as const).find((k) => errs[k]);
      if (first) document.getElementById(`field-${first}`)?.focus();
      return;
    }
    lock.current = true;
    setStatus('submitting');
    const snapshot = { ...cart };
    await new Promise((r) => setTimeout(r, PROCESSING_MS));
    completed.current.add(attempt.current);
    setConfirmation({
      ref: nextRef(),
      lines: Object.entries(snapshot).map(([id, qty]) => {
        const p = PRODUCTS.find((item) => item.id === id)!;
        return {
          name: p.name,
          qty,
          unitPrice: p.priceMinor,
          lineTotal: lineTotal(id, qty),
        };
      }),
      total: orderTotal(snapshot),
      name: customer.name.trim(),
    });
    setOrderCount((n) => n + 1);
    setStatus('confirmed');
    lock.current = false;
  }

  function startNew() {
    attempt.current += 1;
    setCart({});
    setCustomer(EMPTY);
    setErrors({});
    setConfirmation(null);
    setStatus('editing');
    setCopied(false);
  }

  const copyRefToClipboard = (ref: string) => {
    navigator.clipboard?.writeText(ref).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }).catch(() => {});
  };

  if (status === 'confirmed' && confirmation) {
    return (
      <div className="app-container">
        <header className="site-header">
          <div className="header-inner">
            <div className="brand">
              <span className="brand-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
                  <line x1="3" y1="6" x2="21" y2="6"></line>
                  <path d="M16 10a4 4 0 0 1-8 0"></path>
                </svg>
              </span>
              <div className="brand-text">
                <h1 className="brand-title">Mini Checkout</h1>
                <span className="brand-subtitle">Risk-Traced Platform 2.0</span>
              </div>
            </div>
            <div className="platform-nav-tabs" role="tablist" aria-label="Platform Views">
              <button
                type="button"
                role="tab"
                aria-selected={false}
                className="platform-tab-btn"
                onClick={() => setPlatformMode('store')}
              >
                🛍️ Store Checkout
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={true}
                className="platform-tab-btn active"
                onClick={() => setPlatformMode('sdet')}
              >
                🔬 SDET Quality Hub
              </button>
            </div>
            <div className="security-badge">
              <span className="security-dot"></span>
              <span>Order Verified</span>
            </div>
          </div>
        </header>

        <main className="content-wrap">
          <section className="confirmation-card" aria-live="polite">
            <div className="confirmation-header">
              <div className="success-icon-wrap">
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
              </div>
              <h2 className="confirmation-title">Order confirmed</h2>
              <p className="confirmation-subtext">Thank you, {confirmation.name}. Your order has been placed successfully and recorded on the ledger.</p>
            </div>

            <div className="reference-box">
              <div className="reference-label">Order Reference</div>
              <div className="reference-value-row">
                <strong className="reference-code" data-testid="order-reference">{confirmation.ref}</strong>
                <button
                  type="button"
                  className="btn-copy"
                  onClick={() => copyRefToClipboard(confirmation.ref)}
                  title="Copy reference"
                  aria-label="Copy order reference"
                >
                  {copied ? 'Copied!' : 'Copy'}
                </button>
              </div>
              <span className="reference-note">Keep this unique code for order tracing and support verification.</span>
            </div>

            <div className="confirmation-details">
              <h3 className="section-subtitle">Items Ordered</h3>
              <ul className="confirmed-items-list">
                {confirmation.lines.map((l) => (
                  <li key={l.name} className="confirmed-item-row">
                    <div className="confirmed-item-name-qty">
                      <span className="confirmed-bullet">•</span>
                      <span>{l.name} × {l.qty}</span>
                    </div>
                    <span className="confirmed-item-amount">{formatINR(l.lineTotal)}</span>
                  </li>
                ))}
              </ul>

              <div className="confirmed-summary-box">
                <div className="summary-line">
                  <span>Payment Status</span>
                  <span className="status-badge-paid">Paid (Paise-Accurate)</span>
                </div>
                <div className="summary-line">
                  <span>Shipping</span>
                  <span className="free-shipping-tag">FREE Express</span>
                </div>
                <div className="summary-line total-highlight">
                  <span>Total paid</span>
                  <strong data-testid="confirmation-total" className="confirmed-total-amount">
                    {formatINR(confirmation.total)}
                  </strong>
                </div>
              </div>

              <div className="session-stats">
                <p data-testid="orders-placed" className="orders-placed-text">
                  Orders placed this session: {orderCount}
                </p>
              </div>
            </div>

            <div className="confirmation-actions">
              <button type="button" className="btn-primary" onClick={startNew}>
                Start new order
              </button>
            </div>
          </section>
        </main>

        <footer className="site-footer">
          <p>© 2026 FyndStore Risk-Traced Checkout • Precision Integer Financial Ledger</p>
        </footer>
      </div>
    );
  }

  if (platformMode === 'sdet') {
    return (
      <div className="app-container sdet-mode">
        <header className="site-header">
          <div className="header-inner">
            <div className="brand">
              <span className="brand-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
                  <line x1="3" y1="6" x2="21" y2="6"></line>
                  <path d="M16 10a4 4 0 0 1-8 0"></path>
                </svg>
              </span>
              <div className="brand-text">
                <h1 className="brand-title">Mini Checkout</h1>
                <span className="brand-subtitle">Risk-Traced Platform 2.0</span>
              </div>
            </div>
            <div className="platform-nav-tabs" role="tablist" aria-label="Platform Views">
              <button
                type="button"
                role="tab"
                aria-selected={false}
                className="platform-tab-btn"
                onClick={() => setPlatformMode('store')}
              >
                🛍️ Store Checkout
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={true}
                className="platform-tab-btn active"
                onClick={() => setPlatformMode('sdet')}
              >
                🔬 SDET Quality Hub
              </button>
            </div>
            <div className="header-right">
              <span className="live-status-pill">
                <span className="live-pulse"></span>
                SDET Quality Engine Active
              </span>
            </div>
          </div>
        </header>

        <QualityDashboard onSwitchToStore={() => setPlatformMode('store')} />

        <footer className="site-footer">
          <p>© 2026 FyndStore Risk-Traced Platform 2.0 • Full Quality Engineering Hub</p>
        </footer>
      </div>
    );
  }

  const keys = Object.keys(cart);
  const field = (k: keyof Customer, label: string, area = false, placeholder = '') => {
    const Tag = area ? 'textarea' : 'input';
    return (
      <div className="form-group">
        <label htmlFor={`field-${k}`} className="form-label">
          {label} <span className="required-star" aria-hidden="true">*</span>
        </label>
        <Tag
          id={`field-${k}`}
          className={`form-input ${area ? 'form-textarea' : ''} ${errors[k] ? 'input-error' : ''}`}
          value={customer[k]}
          disabled={locked}
          placeholder={placeholder}
          aria-invalid={!!errors[k]}
          aria-describedby={errors[k] ? `err-${k}` : undefined}
          onChange={(e: React.ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) =>
            setCustomer({ ...customer, [k]: e.target.value })
          }
        />
        {errors[k] && (
          <span id={`err-${k}`} role="alert" className="err">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="8" x2="12" y2="12"></line>
              <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </svg>
            {errors[k]}
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="app-container">
      <header className="site-header">
        <div className="header-inner">
          <div className="brand">
            <span className="brand-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
                <line x1="3" y1="6" x2="21" y2="6"></line>
                <path d="M16 10a4 4 0 0 1-8 0"></path>
              </svg>
            </span>
            <div className="brand-text">
              <h1 className="brand-title">Mini Checkout</h1>
              <span className="brand-subtitle">Risk-Traced Checkout</span>
            </div>
          </div>
          <div className="platform-nav-tabs" role="tablist" aria-label="Platform Views">
            <button
              type="button"
              role="tab"
              aria-selected={true}
              className="platform-tab-btn active"
              onClick={() => setPlatformMode('store')}
            >
              🛍️ Store Checkout
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={false}
              className="platform-tab-btn"
              onClick={() => setPlatformMode('sdet')}
            >
              🔬 SDET Quality Hub
            </button>
          </div>
          <div className="header-right">
            <div className="security-badge">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
              </svg>
              <span>256-Bit SSL Secured</span>
            </div>
            <div className="cart-indicator" title={`${totalItemsCount} items in cart`}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="9" cy="21" r="1"></circle>
                <circle cx="20" cy="21" r="1"></circle>
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
              </svg>
              <span className="cart-badge">{totalItemsCount}</span>
            </div>
          </div>
        </div>
      </header>

      <main className="content-wrap">
        <div className="checkout-layout">
          {/* Left Column: Products & Customer Details */}
          <div className="main-column">
            {/* Products Section */}
            <section className="card-section" aria-labelledby="products-heading">
              <div className="section-header">
                <div>
                  <h2 id="products-heading" className="section-title">Products</h2>
                  <p className="section-desc">Select premium verified items for immediate dispatch.</p>
                </div>
                <span className="item-count-chip">{PRODUCTS.length} Available</span>
              </div>

              <div className="product-grid">
                {PRODUCTS.map((p) => (
                  <div key={p.id} className="product-card">
                    <div className="product-card-top">
                      <div className="product-thumbnail">
                        {p.id === 'widget-a' ? (
                          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
                            <line x1="8" y1="21" x2="16" y2="21"></line>
                            <line x1="12" y1="17" x2="12" y2="21"></line>
                          </svg>
                        ) : (
                          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                            <polyline points="15 3 21 3 21 9"></polyline>
                            <line x1="10" y1="14" x2="21" y2="3"></line>
                          </svg>
                        )}
                      </div>
                      {p.badge && <span className="product-badge">{p.badge}</span>}
                    </div>

                    <div className="product-info">
                      <h3 className="product-name">{p.name}</h3>
                      <p className="product-description">{p.description}</p>
                    </div>

                    <div className="product-card-bottom">
                      <div className="product-price-block">
                        <span className="price-label">Price (INR)</span>
                        <span className="product-price">{formatINR(p.priceMinor)}</span>
                      </div>
                      <button
                        type="button"
                        className="btn-add-cart"
                        aria-label={`Add ${p.name} to cart`}
                        disabled={locked}
                        onClick={() => add(p.id)}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <line x1="12" y1="5" x2="12" y2="19"></line>
                          <line x1="5" y1="12" x2="19" y2="12"></line>
                        </svg>
                        Add to cart
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Customer Details Form */}
            <section className="card-section" aria-labelledby="customer-heading">
              <form noValidate onSubmit={submit} className="customer-form">
                <div className="section-header">
                  <div>
                    <h2 id="customer-heading" className="section-title">Customer details</h2>
                    <p className="section-desc">Provide shipping information for delivery and order ledger reference.</p>
                  </div>
                  <span className="secure-tag">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                      <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                    </svg>
                    Encrypted
                  </span>
                </div>

                <div className="form-fields">
                  {field('name', 'Full name', false, 'e.g. Asha Rao')}
                  {field('email', 'Email', false, 'e.g. asha@example.com')}
                  {field('address', 'Shipping address', true, 'e.g. 12 Test Street, Anna Nagar, Chennai - 600040')}
                </div>

                <div className="form-submit-row">
                  <button
                    type="submit"
                    className="btn-primary btn-place-order"
                    aria-disabled={locked}
                    disabled={locked}
                  >
                    {locked ? (
                      <span className="spinner-text">
                        <span className="spinner" aria-hidden="true"></span>
                        Processing order…
                      </span>
                    ) : (
                      <span className="submit-content">
                        <span>Place order</span>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <line x1="5" y1="12" x2="19" y2="12"></line>
                          <polyline points="12 5 19 12 12 19"></polyline>
                        </svg>
                      </span>
                    )}
                  </button>
                  {locked && <p role="status" className="status-processing">Processing your order…</p>}
                </div>
              </form>
            </section>
          </div>

          {/* Right Column: Shopping Cart & Order Summary */}
          <aside className="sidebar-column" aria-label="Shopping Cart and Summary">
            <section className="card-section cart-section" aria-labelledby="cart-heading">
              <div className="section-header">
                <div>
                  <h2 id="cart-heading" className="section-title">Your cart</h2>
                  <p className="section-desc">Review items, adjust quantities, and check totals.</p>
                </div>
                <span className="cart-badge-chip">{totalItemsCount} {totalItemsCount === 1 ? 'item' : 'items'}</span>
              </div>

              {keys.length === 0 ? (
                <div className="empty-cart-state">
                  <div className="empty-cart-icon">
                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <circle cx="9" cy="21" r="1"></circle>
                      <circle cx="20" cy="21" r="1"></circle>
                      <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
                    </svg>
                  </div>
                  <p className="empty-cart-text">Your cart is empty.</p>
                  <span className="empty-cart-subtext">Add products from the catalog above to proceed with checkout.</span>
                </div>
              ) : (
                <ul className="cart-list" aria-label="Cart items">
                  {keys.map((id) => (
                    <CartLine
                      key={id}
                      id={id}
                      qty={cart[id]}
                      locked={locked}
                      onSet={(q) => setQty(id, q)}
                      onRemove={() => remove(id)}
                    />
                  ))}
                </ul>
              )}

              {errors.cart && (
                <p role="alert" className="err cart-level-error">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="12" y1="8" x2="12" y2="12"></line>
                    <line x1="12" y1="16" x2="12.01" y2="16"></line>
                  </svg>
                  {errors.cart}
                </p>
              )}

              {/* Order Summary Pricing Breakdown */}
              <div className="order-summary-breakdown">
                <h3 className="summary-heading">Order summary</h3>
                <div className="summary-row">
                  <span>Subtotal</span>
                  <span>{formatINR(orderTotal(cart))}</span>
                </div>
                <div className="summary-row">
                  <span>Estimated Shipping</span>
                  <span className="free-tag">FREE</span>
                </div>
                <div className="summary-row">
                  <span>Taxes (GST Included)</span>
                  <span>₹0.00</span>
                </div>
                <div className="summary-divider"></div>
                <div className="summary-row total-row">
                  <span>Order total:</span>
                  <strong data-testid="order-total" className="order-total-highlight">
                    {formatINR(orderTotal(cart))}
                  </strong>
                </div>
              </div>

              <div className="trust-signals">
                <div className="trust-item">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                  <span>Integer-Paise Precision Guarantee</span>
                </div>
                <div className="trust-item">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                  <span>Idempotent Double-Click Protection</span>
                </div>
              </div>
            </section>
          </aside>
        </div>
      </main>

      <footer className="site-footer">
        <p>© 2026 FyndStore Risk-Traced Checkout • Built for FyndHacks SDET • Precision INR Ledger</p>
      </footer>
    </div>
  );
}

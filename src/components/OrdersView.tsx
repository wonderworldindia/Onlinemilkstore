import React from 'react';
import { FileDown, MessageCircle, RotateCcw, ShoppingBag } from 'lucide-react';
import { STORE_INFO } from '../data/store';
import { Lang, OrderRecord } from '../types';
import { buildWhatsAppUrl, formatINR } from '../utils/business';
import { buildOrderInvoicePdf, saveOrSharePdf } from '../utils/pdf';

interface OrdersViewProps {
  lang: Lang;
  orders: OrderRecord[];
  onReorder: (order: OrderRecord) => void;
  onUpdateStatus: (orderId: string, status: OrderRecord['status']) => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'warn' | 'error') => void;
}

export const OrdersView: React.FC<OrdersViewProps> = ({
  lang,
  orders,
  onReorder,
  onUpdateStatus,
  onNotify,
}) => {
  const handlePdf = async (order: OrderRecord, share: boolean) => {
    const doc = buildOrderInvoicePdf(order);
    const res = await saveOrSharePdf(
      doc,
      `KDB-Order-${order.id}.pdf`,
      `Order ${order.id.toUpperCase()}`,
      `Kamal Doodh Bhandar order invoice — Rs. ${order.total}`,
      share
    );
    onNotify(
      res === 'shared'
        ? lang === 'hi' ? 'ऑर्डर PDF शेयर करने के लिए तैयार है' : 'PDF ready to share'
        : lang === 'hi' ? 'ऑर्डर PDF डाउनलोड हो गया' : 'Order PDF downloaded',
      'success'
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold font-display text-[var(--kdb-ink)]">
            {lang === 'hi' ? 'मेरे ऑर्डर एवं 1-क्लिक रीऑर्डर' : 'My Orders & 1-Click Reorder'}
          </h1>
          <p className="text-sm text-[var(--kdb-ink-muted)]">
            {lang === 'hi' ? 'पुराने ऑर्डर एक क्लिक में फिर से कार्ट में जोड़ें या PDF रसीद डाउनलोड करें।' : 'Repeat past orders instantly, update status, or export formal PDF receipts.'}
          </p>
        </div>
        <div className="text-xs font-mono-num text-[var(--kdb-ink-soft)]">
          {lang === 'hi' ? `कुल ऑर्डर: ${orders.length}` : `Total Orders: ${orders.length}`}
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="kdb-card rounded-2xl p-12 text-center">
          <ShoppingBag className="w-9 h-9 mx-auto text-[var(--kdb-ink-soft)]" />
          <p className="mt-3 text-sm text-[var(--kdb-ink-muted)]">
            {lang === 'hi' ? 'अभी तक कोई ऑर्डर दर्ज नहीं हुआ है।' : 'No orders placed yet.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {orders.map((order) => (
            <article key={order.id} className="kdb-card rounded-2xl p-5 flex flex-col gap-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[var(--kdb-ink-soft)]">
                    <span className="font-mono-num font-bold text-[var(--kdb-ink)]">{order.id.toUpperCase()}</span>
                    <span>·</span>
                    <span>{new Date(order.createdAt).toLocaleDateString('en-IN')}</span>
                  </div>
                  <h3 className="mt-1 text-base font-bold text-[var(--kdb-ink)]">
                    {order.customerName}
                  </h3>
                  <div className="text-xs text-[var(--kdb-ink-muted)] font-mono-num">
                    {order.customerPhone} · {order.deliverySlot}
                  </div>
                </div>
                <select
                  value={order.status}
                  onChange={(e) => onUpdateStatus(order.id, e.target.value as OrderRecord['status'])}
                  aria-label={`Order status for ${order.id}`}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold border cursor-pointer ${
                    order.status === 'delivered'
                      ? 'bg-[var(--kdb-ok-soft)] text-[var(--kdb-ok)] border-[var(--kdb-border)]'
                      : order.status === 'confirmed'
                      ? 'bg-[var(--kdb-accent-soft)] text-[var(--kdb-accent-ink)] border-[var(--kdb-border)]'
                      : 'bg-[var(--kdb-warn-soft)] text-[var(--kdb-warn)] border-[var(--kdb-border)]'
                  }`}
                >
                  <option value="pending">{lang === 'hi' ? 'लंबित' : 'Pending'}</option>
                  <option value="confirmed">{lang === 'hi' ? 'स्वीकृत' : 'Confirmed'}</option>
                  <option value="delivered">{lang === 'hi' ? 'पहुँचाया गया' : 'Delivered'}</option>
                </select>
              </div>

              <ul className="space-y-1.5 text-sm border-y border-[var(--kdb-border)] py-3">
                {order.items.map((item, idx) => (
                  <li key={`${item.productId}-${idx}`} className="flex justify-between gap-2">
                    <span className="text-[var(--kdb-ink)]">
                      {lang === 'hi' ? item.nameHi : item.nameEn} × {item.qty}
                    </span>
                    <span className="font-mono-num text-[var(--kdb-ink-muted)]">
                      {formatINR(item.unitPrice * item.qty)}
                    </span>
                  </li>
                ))}
              </ul>

              {order.note && (
                <p className="text-xs text-[var(--kdb-ink-muted)] italic">
                  {lang === 'hi' ? 'नोट:' : 'Note:'} {order.note}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 mt-auto">
                <div className="text-lg font-bold font-mono-num text-[var(--kdb-ink)]">
                  {formatINR(order.total)}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onReorder(order)}
                    className="kdb-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {lang === 'hi' ? 'रीऑर्डर' : 'Reorder'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePdf(order, true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--kdb-border)] bg-[var(--kdb-surface-alt)] px-3 py-1.5 text-xs font-semibold cursor-pointer"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    PDF
                  </button>
                  <a
                    href={buildWhatsAppUrl(
                      order.customerPhone || STORE_INFO.whatsappPrimary,
                      lang === 'hi'
                        ? `नमस्ते ${order.customerName}, ${STORE_INFO.nameHi} से आपका ऑर्डर ${order.id.toUpperCase()} (${formatINR(order.total)}) की स्थिति: ${order.status}`
                        : `Hello ${order.customerName}, your order ${order.id.toUpperCase()} (${formatINR(order.total)}) at ${STORE_INFO.nameEn} is currently ${order.status}.`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`WhatsApp update for ${order.customerName}`}
                    className="kdb-btn-wa inline-flex items-center justify-center rounded-lg p-1.5"
                  >
                    <MessageCircle className="w-4 h-4" />
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileDown,
  MessageCircle,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { getMonthKey, STORE_INFO } from '../data/store';
import { DeliveryStatus, KhataCustomer, Lang } from '../types';
import {
  buildWhatsAppUrl,
  calculateMonthKhata,
  cycleDeliveryStatus,
  formatINR,
  getDaysInMonth,
  shiftMonthKey,
} from '../utils/business';
import { buildKhataStatementPdf, saveOrSharePdf } from '../utils/pdf';

interface KhataViewProps {
  lang: Lang;
  customers: KhataCustomer[];
  onUpdateCustomerDay: (customerId: string, monthKey: string, day: number, status: DeliveryStatus) => void;
  onFillMonth: (customerId: string, monthKey: string, status: DeliveryStatus) => void;
  onCopyPrevMonth: (customerId: string, fromMonthKey: string, toMonthKey: string) => void;
  onTogglePaid: (customerId: string, monthKey: string) => void;
  onAddCustomer: (customer: Omit<KhataCustomer, 'id' | 'calendar' | 'paidMonths'>) => { ok: boolean; error?: string };
  onEditCustomer: (customerId: string, patch: Pick<KhataCustomer, 'name' | 'address' | 'ratePerLiter' | 'defaultLiters'>) => void;
  onDeleteCustomer: (customerId: string) => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'warn' | 'error') => void;
}

export const KhataView: React.FC<KhataViewProps> = ({
  lang,
  customers,
  onUpdateCustomerDay,
  onFillMonth,
  onCopyPrevMonth,
  onTogglePaid,
  onAddCustomer,
  onEditCustomer,
  onDeleteCustomer,
  onNotify,
}) => {
  const [monthKey, setMonthKey] = useState(getMonthKey());
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>(customers[0]?.id ?? '');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(false);
  const [editName, setEditName] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editRate, setEditRate] = useState('');
  const [editDefaultLiters, setEditDefaultLiters] = useState<1 | 2>(1);

  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [newRate, setNewRate] = useState('72');
  const [newDefaultLiters, setNewDefaultLiters] = useState<1 | 2>(1);
  const [formErr, setFormErr] = useState('');

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.address.toLowerCase().includes(q)
    );
  }, [customers, searchQuery]);

  const selected = useMemo(
    () => customers.find((c) => c.id === selectedId) ?? customers[0] ?? null,
    [customers, selectedId]
  );

  const prevMonthKey = shiftMonthKey(monthKey, -1);
  const hasPrevMonthData = Boolean(selected?.calendar[prevMonthKey] && Object.keys(selected.calendar[prevMonthKey]).length > 0);
  const daysInMonth = getDaysInMonth(monthKey);
  const monthSummary = selected ? calculateMonthKhata(selected, monthKey) : null;
  const totalDueAll = useMemo(
    () =>
      customers.reduce((sum, c) => {
        if (c.paidMonths.includes(monthKey)) return sum;
        return sum + calculateMonthKhata(c, monthKey).totalAmount;
      }, 0),
    [customers, monthKey]
  );

  const handleCreateCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    setFormErr('');
    if (!newName.trim()) {
      setFormErr(lang === 'hi' ? 'ग्राहक का नाम आवश्यक है।' : 'Customer name is required.');
      return;
    }
    const cleanPhone = newPhone.replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      setFormErr(lang === 'hi' ? '10 अंकों का सही नंबर दर्ज करें।' : 'Enter a valid 10-digit mobile number.');
      return;
    }
    const rate = Number(newRate);
    if (!rate || rate <= 0) {
      setFormErr(lang === 'hi' ? 'सही प्रति लीटर दर दर्ज करें।' : 'Enter a valid rate per litre.');
      return;
    }
    const res = onAddCustomer({
      name: newName.trim(),
      phone: cleanPhone,
      address: newAddress.trim() || 'Malpura, Agra',
      defaultLiters: newDefaultLiters,
      ratePerLiter: rate,
    });
    if (!res.ok) {
      setFormErr(res.error || 'Could not add customer.');
      return;
    }
    setNewName('');
    setNewPhone('');
    setNewAddress('');
    setShowAddForm(false);
    onNotify(lang === 'hi' ? 'नया दूध खाता ग्राहक जोड़ा गया' : 'New milk customer added', 'success');
  };

  const handleExportPdf = async (share: boolean) => {
    if (!selected) return;
    const doc = buildKhataStatementPdf(selected, monthKey);
    const res = await saveOrSharePdf(
      doc,
      `KDB-Khata-${selected.phone}-${monthKey}.pdf`,
      `${selected.name} Milk Khata (${monthKey})`,
      `Monthly milk bill from Kamal Doodh Bhandar — ${formatINR(monthSummary?.totalAmount ?? 0)}`,
      share
    );
    onNotify(
      res === 'shared'
        ? lang === 'hi' ? 'खाता PDF WhatsApp शेयर के लिए तैयार है' : 'Khata PDF ready to share'
        : lang === 'hi' ? 'खाता PDF डाउनलोड हो गया' : 'Khata PDF downloaded',
      'success'
    );
  };

  const buildReminderMessage = (c: KhataCustomer) => {
    const s = calculateMonthKhata(c, monthKey);
    return lang === 'hi'
      ? `नमस्ते ${c.name},\n${STORE_INFO.nameHi} की ओर से ${monthKey} का आपका दूध खाता विवरण:\n• कुल दूध: ${s.totalLiters} लीटर (1L: ${s.daysDelivered} दिन, 2L: ${s.daysDouble} दिन, बंद: ${s.daysAbsent} दिन)\n• दर: ₹${c.ratePerLiter}/लीटर\n• कुल देय राशि: ${formatINR(s.totalAmount)}\n\nकृपया सुविधा अनुसार भुगतान करें। UPI: ${STORE_INFO.defaultUpiId}\nधन्यवाद — ${STORE_INFO.proprietorHi}`
      : `Namaste ${c.name},\nYour ${monthKey} milk bill from ${STORE_INFO.nameEn}:\n• Total Milk: ${s.totalLiters} L (1L: ${s.daysDelivered} days, 2L: ${s.daysDouble} days, Absent: ${s.daysAbsent} days)\n• Rate: ₹${c.ratePerLiter}/L\n• Total Bill: ${formatINR(s.totalAmount)}\n\nUPI: ${STORE_INFO.defaultUpiId}\nThank you — ${STORE_INFO.proprietorEn}`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display text-[var(--kdb-ink)]">
            {lang === 'hi' ? 'दूध खाता बही — मासिक कैलेंडर (1–31 दिन)' : 'Monthly Milk Khata Calendar (1–31 Days)'}
          </h1>
          <p className="text-sm text-[var(--kdb-ink-muted)]">
            {lang === 'hi'
              ? 'किसी भी तारीख पर क्लिक करके 1L → 2L → बंद (0L) बदलें। बिल अपने आप जुड़ जाता है।'
              : 'Click any date cell to cycle Delivered (1L) → Double (2L) → Absent (0L). Total bill updates automatically.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-xl border border-[var(--kdb-border)] bg-[var(--kdb-surface)] p-0.5">
            <button
              type="button"
              onClick={() => setMonthKey((m) => shiftMonthKey(m, -1))}
              aria-label={lang === 'hi' ? 'पिछला महीना' : 'Previous month'}
              className="p-2 rounded-lg text-[var(--kdb-ink-muted)] hover:bg-[var(--kdb-surface-alt)] hover:text-[var(--kdb-ink)] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <input
              type="month"
              value={monthKey}
              onChange={(e) => setMonthKey(e.target.value)}
              aria-label={lang === 'hi' ? 'महीना चुनें' : 'Select month'}
              className="bg-transparent px-2 py-1 text-sm font-mono-num text-[var(--kdb-ink)] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setMonthKey((m) => shiftMonthKey(m, 1))}
              aria-label={lang === 'hi' ? 'अगला महीना' : 'Next month'}
              className="p-2 rounded-lg text-[var(--kdb-ink-muted)] hover:bg-[var(--kdb-surface-alt)] hover:text-[var(--kdb-ink)] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="kdb-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            {lang === 'hi' ? 'नया ग्राहक' : 'Add Customer'}
          </button>
        </div>
      </div>

      {/* Add Customer Form */}
      {showAddForm && (
        <form onSubmit={handleCreateCustomer} className="kdb-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[var(--kdb-ink)]">
              {lang === 'hi' ? 'नया दैनिक दूध ग्राहक जोड़ें' : 'Add New Daily Milk Customer'}
            </h2>
            <button type="button" onClick={() => setShowAddForm(false)} className="p-1.5 rounded-lg hover:bg-[var(--kdb-surface-alt)] cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder={lang === 'hi' ? 'पूरा नाम *' : 'Full Name *'}
              className="kdb-input rounded-xl px-3 py-2 text-sm"
            />
            <input
              type="tel"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              placeholder={lang === 'hi' ? 'मोबाइल नंबर *' : 'Phone Number *'}
              className="kdb-input rounded-xl px-3 py-2 text-sm font-mono-num"
            />
            <input
              type="text"
              value={newAddress}
              onChange={(e) => setNewAddress(e.target.value)}
              placeholder={lang === 'hi' ? 'पता / गली' : 'Address / Street'}
              className="kdb-input rounded-xl px-3 py-2 text-sm"
            />
            <input
              type="number"
              min="1"
              value={newRate}
              onChange={(e) => setNewRate(e.target.value)}
              placeholder={lang === 'hi' ? '₹ प्रति लीटर' : '₹ per Litre'}
              className="kdb-input rounded-xl px-3 py-2 text-sm font-mono-num"
            />
            <select
              value={newDefaultLiters}
              onChange={(e) => setNewDefaultLiters(Number(e.target.value) as 1 | 2)}
              aria-label="Default litres"
              className="kdb-input rounded-xl px-3 py-2 text-sm"
            >
              <option value={1}>{lang === 'hi' ? 'रोज़ 1 लीटर' : 'Daily 1 Litre'}</option>
              <option value={2}>{lang === 'hi' ? 'रोज़ 2 लीटर' : 'Daily 2 Litres'}</option>
            </select>
          </div>
          {formErr && <p className="text-xs font-semibold text-[var(--kdb-bad)]" role="alert">{formErr}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowAddForm(false)} className="rounded-xl border border-[var(--kdb-border)] px-4 py-2 text-xs font-semibold cursor-pointer">
              {lang === 'hi' ? 'रद्द करें' : 'Cancel'}
            </button>
            <button type="submit" className="kdb-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer">
              <Plus className="w-4 h-4" />
              {lang === 'hi' ? 'खाता बनाएँ' : 'Save Customer'}
            </button>
          </div>
        </form>
      )}

      {/* Main Split: Customer List + Interactive 1-31 Calendar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <aside className="lg:col-span-4 space-y-3">
          <div className="kdb-card rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--kdb-ink-muted)]">
                {lang === 'hi' ? `कुल बकाया (${monthKey})` : `Total Pending (${monthKey})`}
              </span>
              <span className="text-lg font-bold font-mono-num text-[var(--kdb-ink)]">
                {formatINR(totalDueAll)}
              </span>
            </div>
            {totalDueAll > 0 && (
              <a
                href={buildWhatsAppUrl(
                  STORE_INFO.whatsappPrimary,
                  `${STORE_INFO.nameEn} — Pending Milk Dues (${monthKey})\n` +
                    customers
                      .filter((c) => !c.paidMonths.includes(monthKey))
                      .map((c) => {
                        const s = calculateMonthKhata(c, monthKey);
                        return `• ${c.name} (${c.phone}): ${s.totalLiters}L = ${formatINR(s.totalAmount)}`;
                      })
                      .join('\n') +
                    `\n\nTotal Pending: ${formatINR(totalDueAll)}`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="kdb-btn-wa w-full inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                {lang === 'hi' ? 'बकाया सूची WhatsApp करें' : 'WhatsApp Dues Summary'}
              </a>
            )}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[var(--kdb-ink-soft)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label={lang === 'hi' ? 'खाता ग्राहक खोजें' : 'Search khata customers'}
              placeholder={lang === 'hi' ? 'नाम, फोन या पता खोजें...' : 'Search name, phone or address...'}
              className="kdb-input w-full rounded-xl pl-9 pr-8 py-2 text-xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={lang === 'hi' ? 'खोज साफ करें' : 'Clear search'}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[var(--kdb-ink-soft)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="space-y-2 max-h-[460px] overflow-y-auto pr-0.5">
            {filteredCustomers.length === 0 ? (
              <p className="kdb-card rounded-xl p-4 text-center text-xs text-[var(--kdb-ink-muted)]">
                {lang === 'hi' ? 'कोई ग्राहक नहीं मिला।' : 'No matching customers found.'}
              </p>
            ) : (
              filteredCustomers.map((c) => {
                const s = calculateMonthKhata(c, monthKey);
                const isPaid = c.paidMonths.includes(monthKey);
                const active = selected?.id === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(c.id);
                      setEditingCustomer(false);
                    }}
                    className={`w-full text-left kdb-card rounded-xl p-4 transition cursor-pointer ${
                      active ? 'ring-2 ring-[var(--kdb-accent)] border-[var(--kdb-accent)]' : 'hover:border-[var(--kdb-border-strong)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-sm text-[var(--kdb-ink)] truncate">{c.name}</div>
                        <div className="text-xs text-[var(--kdb-ink-soft)] truncate">{c.address}</div>
                      </div>
                      <span
                        className={`text-[11px] font-semibold shrink-0 ${
                          isPaid ? 'text-[var(--kdb-ok)]' : 'text-[var(--kdb-warn)]'
                        }`}
                      >
                        {isPaid ? (lang === 'hi' ? 'चुकता' : 'Paid') : (lang === 'hi' ? 'बकाया' : 'Due')}
                      </span>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between text-xs font-mono-num text-[var(--kdb-ink-muted)]">
                      <span>{s.totalLiters}L · ₹{c.ratePerLiter}/L</span>
                      <span className="font-bold text-[var(--kdb-ink)]">{formatINR(s.totalAmount)}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Calendar Grid Area */}
        <div className="lg:col-span-8">
          {selected && monthSummary ? (
            <div className="kdb-card rounded-2xl p-5 sm:p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[var(--kdb-border)]">
                <div>
                  <h2 className="text-xl font-bold font-display text-[var(--kdb-ink)]">{selected.name}</h2>
                  <p className="text-xs text-[var(--kdb-ink-muted)] mt-0.5 font-mono-num">
                    {selected.phone} · {selected.address} · ₹{selected.ratePerLiter}/L
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (!editingCustomer) {
                        setEditName(selected.name);
                        setEditAddress(selected.address);
                        setEditRate(String(selected.ratePerLiter));
                        setEditDefaultLiters(selected.defaultLiters);
                      }
                      setEditingCustomer((v) => !v);
                    }}
                    aria-label={lang === 'hi' ? `${selected.name} संपादित करें` : `Edit ${selected.name}`}
                    className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold border border-[var(--kdb-border)] bg-[var(--kdb-surface-alt)] cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    {lang === 'hi' ? 'एडिट' : 'Edit'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onTogglePaid(selected.id, monthKey)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold border cursor-pointer ${
                      selected.paidMonths.includes(monthKey)
                        ? 'bg-[var(--kdb-ok-soft)] text-[var(--kdb-ok)] border-[var(--kdb-border)]'
                        : 'bg-[var(--kdb-surface-alt)] text-[var(--kdb-ink)] border-[var(--kdb-border)]'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {selected.paidMonths.includes(monthKey)
                      ? lang === 'hi' ? 'भुगतान हो गया' : 'Marked Paid'
                      : lang === 'hi' ? 'चुकता चिह्नित करें' : 'Mark as Paid'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteCustomer(selected.id);
                      onNotify(lang === 'hi' ? 'ग्राहक हटाया गया' : 'Customer removed', 'info');
                    }}
                    aria-label={`Delete ${selected.name}`}
                    className="p-2 rounded-xl border border-[var(--kdb-border)] text-[var(--kdb-bad)] hover:bg-[var(--kdb-bad-soft)] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {editingCustomer && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const parsedRate = Number(editRate);
                    if (!editName.trim() || !parsedRate || parsedRate <= 0) return;
                    onEditCustomer(selected.id, {
                      name: editName.trim(),
                      address: editAddress.trim() || 'Malpura, Agra',
                      ratePerLiter: parsedRate,
                      defaultLiters: editDefaultLiters,
                    });
                    setEditingCustomer(false);
                    onNotify(lang === 'hi' ? 'ग्राहक जानकारी अपडेट हुई' : 'Customer details updated', 'success');
                  }}
                  className="rounded-xl bg-[var(--kdb-surface-alt)] border border-[var(--kdb-border)] p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
                >
                  <div>
                    <label className="block text-[11px] text-[var(--kdb-ink-muted)] mb-1">{lang === 'hi' ? 'नाम' : 'Name'}</label>
                    <input value={editName} onChange={(e) => setEditName(e.target.value)} className="kdb-input w-full rounded-lg px-2.5 py-1.5 text-xs" />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[var(--kdb-ink-muted)] mb-1">{lang === 'hi' ? 'पता' : 'Address'}</label>
                    <input value={editAddress} onChange={(e) => setEditAddress(e.target.value)} className="kdb-input w-full rounded-lg px-2.5 py-1.5 text-xs" />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] text-[var(--kdb-ink-muted)] mb-1">{lang === 'hi' ? 'दर ₹/L' : 'Rate ₹/L'}</label>
                      <input type="number" min="1" value={editRate} onChange={(e) => setEditRate(e.target.value)} className="kdb-input w-full rounded-lg px-2.5 py-1.5 text-xs font-mono-num" />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[var(--kdb-ink-muted)] mb-1">{lang === 'hi' ? 'रोज़' : 'Daily'}</label>
                      <select
                        value={editDefaultLiters}
                        onChange={(e) => setEditDefaultLiters(Number(e.target.value) as 1 | 2)}
                        className="kdb-input w-full rounded-lg px-2 py-1.5 text-xs"
                      >
                        <option value={1}>1L</option>
                        <option value={2}>2L</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button type="submit" className="kdb-btn-primary flex-1 rounded-lg py-1.5 text-xs font-semibold cursor-pointer">
                      {lang === 'hi' ? 'सेव करें' : 'Save'}
                    </button>
                    <button type="button" onClick={() => setEditingCustomer(false)} className="rounded-lg border border-[var(--kdb-border)] px-3 py-1.5 text-xs font-semibold cursor-pointer">
                      {lang === 'hi' ? 'रद्द' : 'Cancel'}
                    </button>
                  </div>
                </form>
              )}

              {/* Monthly Summary Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl bg-[var(--kdb-surface-alt)] p-3 border border-[var(--kdb-border)]">
                  <div className="text-[11px] text-[var(--kdb-ink-muted)]">{lang === 'hi' ? 'कुल दूध' : 'Total Milk'}</div>
                  <div className="text-lg font-bold font-mono-num text-[var(--kdb-ink)]">{monthSummary.totalLiters} L</div>
                </div>
                <div className="rounded-xl bg-[var(--kdb-ok-soft)] p-3 border border-[var(--kdb-border)]">
                  <div className="text-[11px] text-[var(--kdb-ok)]">{lang === 'hi' ? '1L दिन' : '1L Days'}</div>
                  <div className="text-lg font-bold font-mono-num text-[var(--kdb-ok)]">{monthSummary.daysDelivered}</div>
                </div>
                <div className="rounded-xl bg-[var(--kdb-accent-soft)] p-3 border border-[var(--kdb-border)]">
                  <div className="text-[11px] text-[var(--kdb-accent-ink)]">{lang === 'hi' ? '2L डबल' : '2L Double'}</div>
                  <div className="text-lg font-bold font-mono-num text-[var(--kdb-accent-ink)]">{monthSummary.daysDouble}</div>
                </div>
                <div className="rounded-xl bg-[var(--kdb-surface-alt)] p-3 border border-[var(--kdb-border)]">
                  <div className="text-[11px] text-[var(--kdb-ink-muted)]">{lang === 'hi' ? 'कुल बिल' : 'Total Bill'}</div>
                  <div className="text-lg font-bold font-mono-num text-[var(--kdb-ink)]">{formatINR(monthSummary.totalAmount)}</div>
                </div>
              </div>

              {/* Quick Bulk Fill + Legend */}
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3 text-[var(--kdb-ink-muted)]">
                  <span className="font-semibold text-[var(--kdb-ok)]">1L = {lang === 'hi' ? 'सामान्य' : 'Delivered'}</span>
                  <span>·</span>
                  <span className="font-semibold text-[var(--kdb-accent-ink)]">2L = {lang === 'hi' ? 'डबल' : 'Double'}</span>
                  <span>·</span>
                  <span className="font-semibold text-[var(--kdb-bad)]">0L = {lang === 'hi' ? 'बंद' : 'Absent'}</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={!hasPrevMonthData}
                    onClick={() => {
                      onCopyPrevMonth(selected.id, prevMonthKey, monthKey);
                      onNotify(
                        lang === 'hi' ? `${prevMonthKey} का पैटर्न कॉपी हुआ` : `Copied pattern from ${prevMonthKey}`,
                        'success'
                      );
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--kdb-border)] bg-[var(--kdb-surface-alt)] px-2.5 py-1.5 text-[11px] font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    {lang === 'hi' ? 'पिछला माह कॉपी' : 'Copy Last Month'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onFillMonth(selected.id, monthKey, 1)}
                    className="rounded-lg border border-[var(--kdb-border)] bg-[var(--kdb-surface-alt)] px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer"
                  >
                    {lang === 'hi' ? 'पूरा माह 1L' : 'Fill All 1L'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onFillMonth(selected.id, monthKey, 0)}
                    className="rounded-lg border border-[var(--kdb-border)] bg-[var(--kdb-surface-alt)] px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer"
                  >
                    {lang === 'hi' ? 'सब रीसेट' : 'Clear Month'}
                  </button>
                </div>
              </div>

              {/* Interactive 1–31 Calendar Grid */}
              <div className="grid grid-cols-5 sm:grid-cols-7 gap-2">
                {Array.from({ length: daysInMonth }, (_, idx) => {
                  const day = idx + 1;
                  const val: DeliveryStatus = selected.calendar[monthKey]?.[String(day)] ?? 0;
                  const hasEntry = selected.calendar[monthKey]?.[String(day)] !== undefined;
                  const styleClass = !hasEntry
                    ? 'bg-[var(--kdb-surface-alt)] text-[var(--kdb-ink-soft)] border-[var(--kdb-border)]'
                    : val === 2
                    ? 'bg-[var(--kdb-accent-soft)] text-[var(--kdb-accent-ink)] border-[var(--kdb-accent)]'
                    : val === 1
                    ? 'bg-[var(--kdb-ok-soft)] text-[var(--kdb-ok)] border-[var(--kdb-ok)]/40'
                    : 'bg-[var(--kdb-bad-soft)] text-[var(--kdb-bad)] border-[var(--kdb-bad)]/40';

                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() =>
                        onUpdateCustomerDay(selected.id, monthKey, day, cycleDeliveryStatus(hasEntry ? val : undefined))
                      }
                      aria-label={`Day ${day}: ${hasEntry ? `${val}L` : 'unset'}, click to cycle`}
                      className={`rounded-xl border py-2.5 px-1 flex flex-col items-center justify-center transition active:scale-95 cursor-pointer min-h-[54px] ${styleClass}`}
                    >
                      <span className="text-[11px] font-mono-num opacity-80">{day}</span>
                      <span className="text-xs font-bold font-mono-num mt-0.5">
                        {!hasEntry ? '—' : val === 0 ? '0L' : `${val}L`}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* WhatsApp Reminder + Formal PDF Export */}
              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[var(--kdb-border)]">
                <a
                  href={buildWhatsAppUrl(selected.phone, buildReminderMessage(selected))}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="kdb-btn-wa inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
                >
                  <MessageCircle className="w-4 h-4" />
                  {lang === 'hi' ? 'WhatsApp बिल रिमाइंडर' : 'Send WhatsApp Bill Reminder'}
                </a>
                <button
                  type="button"
                  onClick={() => handleExportPdf(false)}
                  className="kdb-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold cursor-pointer"
                >
                  <FileDown className="w-4 h-4" />
                  {lang === 'hi' ? 'PDF डाउनलोड' : 'Download PDF Statement'}
                </button>
                <button
                  type="button"
                  onClick={() => handleExportPdf(true)}
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--kdb-border-strong)] bg-[var(--kdb-surface)] px-4 py-2.5 text-sm font-semibold cursor-pointer"
                >
                  {lang === 'hi' ? 'PDF शेयर करें' : 'Share PDF'}
                </button>
              </div>
            </div>
          ) : (
            <div className="kdb-card rounded-2xl p-12 text-center text-sm text-[var(--kdb-ink-muted)]">
              {lang === 'hi' ? 'शुरू करने के लिए नया दूध ग्राहक जोड़ें।' : 'Add a milk customer to start tracking daily deliveries.'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

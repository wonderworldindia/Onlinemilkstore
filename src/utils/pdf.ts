import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { KhataCustomer, OrderRecord, PosBill } from '../types';
import { STORE_INFO } from '../data/store';
import { calculateMonthKhata, ZReportSummary } from './business';

function addBrandHeader(doc: jsPDF, subtitle: string): number {
  doc.setFillColor(15, 43, 91);
  doc.rect(0, 0, 210, 34, 'F');

  doc.setFillColor(200, 147, 40);
  doc.rect(0, 34, 210, 2.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('KAMAL DOODH BHANDAR', 14, 15);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(225, 232, 245);
  doc.text(`Prop: ${STORE_INFO.proprietorEn}  |  ${STORE_INFO.addressEn}`, 14, 22);
  doc.text(`Ph / WhatsApp: +91 ${STORE_INFO.phonePrimary}, ${STORE_INFO.phoneSecondary}  |  ${STORE_INFO.hoursEn}`, 14, 28);

  doc.setTextColor(242, 202, 105);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(subtitle, 196, 15, { align: 'right' });

  doc.setTextColor(20, 28, 45);
  return 44;
}

function addBrandFooter(doc: jsPDF): void {
  const pageHeight = doc.internal.pageSize.getHeight();
  doc.setDrawColor(210, 218, 230);
  doc.line(14, pageHeight - 18, 196, pageHeight - 18);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(95, 108, 128);
  doc.text(`${STORE_INFO.ecosystemEn}  |  ${STORE_INFO.website}  |  ${STORE_INFO.techPhone}`, 14, pageHeight - 11);
  doc.text('Thank you for trusting pure daily dairy!', 196, pageHeight - 11, { align: 'right' });
}

export function buildPosInvoicePdf(bill: PosBill, upiQrDataUrl?: string): jsPDF {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let y = addBrandHeader(doc, 'TAX / RETAIL INVOICE');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`Invoice No: ${bill.billNo}`, 14, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`Date: ${new Date(bill.createdAt).toLocaleString('en-IN')}`, 14, y + 6);
  doc.text(`Customer: ${bill.customerName || 'Walk-in Customer'}`, 14, y + 12);

  doc.setFont('helvetica', 'bold');
  doc.text(`Payment Mode: ${bill.paymentMode.toUpperCase()}`, 196, y, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.text(`Cash: Rs. ${bill.cashAmount.toFixed(2)}`, 196, y + 6, { align: 'right' });
  doc.text(`UPI: Rs. ${bill.upiAmount.toFixed(2)}`, 196, y + 12, { align: 'right' });

  autoTable(doc, {
    startY: y + 19,
    head: [['#', 'SKU', 'Item Description', 'Rate (Rs.)', 'Qty', 'Amount (Rs.)']],
    body: bill.items.map((item, idx) => [
      String(idx + 1),
      item.sku,
      item.nameEn,
      item.unitPrice.toFixed(2),
      String(item.qty),
      (item.unitPrice * item.qty).toFixed(2),
    ]),
    styles: { fontSize: 9.5, cellPadding: 3 },
    headStyles: { fillColor: [15, 43, 91], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [246, 248, 252] },
    columnStyles: {
      0: { cellWidth: 10 },
      1: { cellWidth: 24 },
      3: { halign: 'right', cellWidth: 26 },
      4: { halign: 'center', cellWidth: 16 },
      5: { halign: 'right', cellWidth: 28 },
    },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 60;
  y = finalY + 10;

  doc.setFillColor(246, 248, 252);
  doc.roundedRect(122, y - 4, 74, 28, 2, 2, 'F');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text('Subtotal:', 127, y + 2);
  doc.text(`Rs. ${bill.subtotal.toFixed(2)}`, 192, y + 2, { align: 'right' });
  doc.text('Discount:', 127, y + 9);
  doc.text(`- Rs. ${bill.discount.toFixed(2)}`, 192, y + 9, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(15, 43, 91);
  doc.text('Grand Total:', 127, y + 18);
  doc.text(`Rs. ${bill.total.toFixed(2)}`, 192, y + 18, { align: 'right' });
  doc.setTextColor(20, 28, 45);

  if (upiQrDataUrl) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text('Scan to Pay via UPI', 14, y + 1);
    doc.addImage(upiQrDataUrl, 'PNG', 14, y + 4, 34, 34);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(`UPI ID: ${STORE_INFO.defaultUpiId}`, 14, y + 42);
  }

  addBrandFooter(doc);
  return doc;
}

export function buildOrderInvoicePdf(order: OrderRecord): jsPDF {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let y = addBrandHeader(doc, 'ORDER CONFIRMATION');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`Order ID: ${order.id.toUpperCase()}`, 14, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`Placed: ${new Date(order.createdAt).toLocaleString('en-IN')}`, 14, y + 6);
  doc.text(`Customer: ${order.customerName} (${order.customerPhone})`, 14, y + 12);
  doc.text(`Delivery Slot: ${order.deliverySlot}`, 196, y + 6, { align: 'right' });
  if (order.note) {
    doc.text(`Note: ${order.note}`, 14, y + 18);
  }

  autoTable(doc, {
    startY: y + (order.note ? 24 : 18),
    head: [['#', 'Product', 'Rate (Rs.)', 'Qty', 'Total (Rs.)']],
    body: order.items.map((item, idx) => [
      String(idx + 1),
      item.nameEn,
      item.unitPrice.toFixed(2),
      String(item.qty),
      (item.unitPrice * item.qty).toFixed(2),
    ]),
    styles: { fontSize: 9.5, cellPadding: 3 },
    headStyles: { fillColor: [15, 43, 91], textColor: 255 },
    columnStyles: {
      2: { halign: 'right' },
      3: { halign: 'center' },
      4: { halign: 'right' },
    },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 60;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 43, 91);
  doc.text(`Total Payable: Rs. ${order.total.toFixed(2)}`, 196, finalY + 12, { align: 'right' });
  addBrandFooter(doc);
  return doc;
}

export function buildZReportPdf(report: ZReportSummary): jsPDF {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let y = addBrandHeader(doc, 'DAILY Z-REPORT');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(`Closing Statement Date: ${report.dateKey}`, 14, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`Generated: ${new Date().toLocaleString('en-IN')}`, 196, y, { align: 'right' });

  autoTable(doc, {
    startY: y + 8,
    head: [['Summary Metric', 'Amount / Count']],
    body: [
      ['Total Bills Generated', String(report.totalBills)],
      ['Cash Sales (Direct)', `Rs. ${report.cashTotal.toFixed(2)}`],
      ['UPI Sales (Direct)', `Rs. ${report.upiTotal.toFixed(2)}`],
      ['Split Sales Total', `Rs. ${report.splitTotal.toFixed(2)} (Cash: Rs. ${report.splitCashPart.toFixed(2)}, UPI: Rs. ${report.splitUpiPart.toFixed(2)})`],
      ['Gross Sales Total', `Rs. ${report.totalSales.toFixed(2)}`],
      ['Daily Expenses', `Rs. ${report.totalExpenses.toFixed(2)}`],
      ['Net Profit / (Loss)', `Rs. ${report.netProfit.toFixed(2)}`],
    ],
    styles: { fontSize: 10, cellPadding: 3.5 },
    headStyles: { fillColor: [15, 43, 91], textColor: 255 },
    columnStyles: { 1: { halign: 'right', fontStyle: 'bold' } },
  });

  let nextY = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 60) + 10;

  if (report.topSellingProducts.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('Top-Selling Products', 14, nextY);
    autoTable(doc, {
      startY: nextY + 4,
      head: [['Product', 'Qty Sold', 'Revenue (Rs.)']],
      body: report.topSellingProducts.map((p) => [p.nameEn, String(p.qty), p.revenue.toFixed(2)]),
      headStyles: { fillColor: [200, 147, 40], textColor: [20, 20, 20] },
      columnStyles: { 1: { halign: 'center' }, 2: { halign: 'right' } },
    });
    nextY = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? nextY + 40) + 10;
  }

  const alertItems = [...report.outOfStockItems, ...report.lowStockItems];
  if (alertItems.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('Low / Out-of-Stock Alerts', 14, nextY);
    autoTable(doc, {
      startY: nextY + 4,
      head: [['SKU', 'Product', 'Stock Left', 'Batch']],
      body: alertItems.map((p) => [p.sku, p.nameEn, String(p.stock), p.batchCode]),
      headStyles: { fillColor: [185, 28, 28], textColor: 255 },
      columnStyles: { 2: { halign: 'center' } },
    });
  }

  addBrandFooter(doc);
  return doc;
}

export function buildKhataStatementPdf(customer: KhataCustomer, monthKey: string): jsPDF {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let y = addBrandHeader(doc, 'MILK KHATA STATEMENT');

  const summary = calculateMonthKhata(customer, monthKey);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.text(`Customer: ${customer.name}`, 14, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`Phone: ${customer.phone}  |  Address: ${customer.address}`, 14, y + 6);
  doc.text(`Month: ${monthKey}  |  Rate: Rs. ${customer.ratePerLiter}/Litre`, 14, y + 12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 43, 91);
  doc.text(`Total Bill: Rs. ${summary.totalAmount}`, 196, y + 6, { align: 'right' });
  doc.text(`Total Liters: ${summary.totalLiters} L`, 196, y + 12, { align: 'right' });
  doc.setTextColor(20, 28, 45);

  const monthData = customer.calendar[monthKey] ?? {};
  const rows: string[][] = [];
  for (let d = 1; d <= 31; d += 7) {
    const row: string[] = [];
    for (let offset = 0; offset < 7; offset++) {
      const day = d + offset;
      if (day <= 31) {
        const val = monthData[String(day)];
        const label = val === 2 ? '2L' : val === 1 ? '1L' : val === 0 ? '0L (Off)' : '-';
        row.push(`Day ${day}: ${label}`);
      } else {
        row.push('');
      }
    }
    rows.push(row);
  }

  autoTable(doc, {
    startY: y + 20,
    head: [['Col 1', 'Col 2', 'Col 3', 'Col 4', 'Col 5', 'Col 6', 'Col 7']],
    body: rows,
    styles: { fontSize: 8.5, cellPadding: 3, halign: 'center' },
    headStyles: { fillColor: [15, 43, 91], textColor: 255 },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 70;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `Summary: Delivered (1L): ${summary.daysDelivered} days  |  Double (2L): ${summary.daysDouble} days  |  Absent (0L): ${summary.daysAbsent} days`,
    14,
    finalY + 10
  );
  doc.setFont('helvetica', 'bold');
  doc.text(`Payment Status: ${customer.paidMonths.includes(monthKey) ? 'PAID' : 'DUE'}`, 14, finalY + 18);

  addBrandFooter(doc);
  return doc;
}

/**
 * Downloads the PDF and optionally triggers Web Share API (for direct mobile WhatsApp attachment sharing).
 */
export async function saveOrSharePdf(
  doc: jsPDF,
  filename: string,
  shareTitle: string,
  shareText: string,
  tryShare: boolean
): Promise<'shared' | 'downloaded'> {
  if (tryShare && typeof navigator !== 'undefined' && 'share' in navigator && 'canShare' in navigator) {
    try {
      const blob = doc.output('blob');
      const file = new File([blob], filename, { type: 'application/pdf' });
      const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean };
      if (nav.canShare?.({ files: [file] })) {
        await navigator.share({ title: shareTitle, text: shareText, files: [file] });
        return 'shared';
      }
    } catch {
      // User cancelled or file share unsupported — fall through to download
    }
  }
  doc.save(filename);
  return 'downloaded';
}

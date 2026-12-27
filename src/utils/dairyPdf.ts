import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { BRAND_INFO, DAIRY_CATEGORIES } from '../data/dairyCatalog';
import { DairyProduct } from '../types/dairy';

export function downloadCatalogPdf(products: DairyProduct[]): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  // Royal Blue Header Band
  doc.setFillColor(29, 53, 135);
  doc.rect(0, 0, 210, 32, 'F');
  doc.setFillColor(200, 146, 31);
  doc.rect(0, 32, 210, 2, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text('Kamal Doodh Bhandar - Dairy Products Hub', 14, 14);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`${BRAND_INFO.poweredBy}  |  ${BRAND_INFO.guideEn}`, 14, 21);
  doc.text(`WhatsApp: ${BRAND_INFO.whatsappDisplay}  |  Call: +91 ${BRAND_INFO.phone}  |  ${BRAND_INFO.website}`, 14, 27);

  doc.setTextColor(30, 41, 59);
  doc.setFontSize(10);
  doc.text(
    `UP / Agra Fresh Market Rate List  |  Total Items: ${products.length}  |  Updated: ${new Date().toLocaleDateString('en-IN')}`,
    14,
    42
  );

  const tableRows: (string | number)[][] = [];
  for (const cat of DAIRY_CATEGORIES) {
    const catItems = products.filter((p) => p.category === cat.id);
    if (catItems.length === 0) continue;
    tableRows.push([
      {
        content: `${cat.labelEn} (${catItems.length} items)`,
        colSpan: 5,
        styles: {
          fillColor: [238, 240, 249],
          textColor: [29, 53, 135],
          fontStyle: 'bold',
        },
      } as unknown as string,
    ]);
    for (const p of catItems) {
      tableRows.push([
        p.sku,
        p.nameEn + (p.featured ? ' *' : ''),
        p.containerLabel,
        p.variants.map((v) => `${v.labelEn}: Rs.${v.price}`).join('  |  '),
        p.inStock ? 'Available' : 'Out',
      ]);
    }
  }

  autoTable(doc, {
    startY: 47,
    head: [['SKU', 'Product Name', 'Pack / Container', 'Variants & Rates (INR)', 'Status']],
    body: tableRows,
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2.3, valign: 'middle' },
    headStyles: { fillColor: [91, 43, 158], textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 19, fontStyle: 'bold' },
      1: { cellWidth: 44 },
      2: { cellWidth: 32 },
      3: { cellWidth: 68 },
      4: { cellWidth: 19, halign: 'center' },
    },
    margin: { left: 14, right: 14 },
  });

  const stamp = new Date().toISOString().slice(0, 10);
  doc.save(`Apna-Kirana-Dairy-Catalog-${stamp}.pdf`);
}

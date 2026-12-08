const PDFDocument = require('pdfkit');
const { BODY_WASH } = require('../utils/serviceTypes');

const CURRENCY = 'LKR';
const fmt = (n) => `${CURRENCY} ${Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fmtKm = (n) => (Number.isFinite(n) ? `${Number(n).toLocaleString('en-US')} km` : '—');

// Half of an A4 sheet: A5 portrait, 148 × 210 mm (419.53 × 595.28 pt).
const PAGE_SIZE = 'A5';
const MARGIN = 28;

// Box the header logo is scaled to fit inside (aspect ratio kept).
const LOGO_MAX_W = 150;
const LOGO_MAX_H = 44;

const COLORS = {
  brand: '#0F4C81',
  ink: '#1E293B',
  muted: '#64748B',
  faint: '#94A3B8',
  rule: '#E2E8F0',
  ruleStrong: '#CBD5E1',
  panel: '#F1F5F9',
  done: '#10B981',
};

class InvoicePdfService {
  /**
   * Renders the invoice (job card context, mileage, checklist, parts &
   * labour ledger and totals) on A5 — half an A4 sheet — and resolves to a
   * Buffer. Long checklists or ledgers continue onto further A5 pages.
   */
  static async buildInvoicePdfBuffer(invoice, { logo = null } = {}) {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({ size: PAGE_SIZE, margin: MARGIN });
        const chunks = [];
        doc.on('data', (chunk) => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', reject);

        const left = MARGIN;
        const right = doc.page.width - MARGIN;
        const width = right - left;
        const footerY = doc.page.height - MARGIN - 8;
        const bottom = footerY - 8; // lowest y body content may reach

        let y = MARGIN;
        const ensureSpace = (height) => {
          if (y + height > bottom) {
            doc.addPage();
            y = MARGIN;
          }
        };
        const rule = (x1, x2, color = COLORS.rule) => {
          doc.moveTo(x1, y).lineTo(x2, y).lineWidth(0.5).strokeColor(color).stroke();
        };

        // ── Header ──────────────────────────────────────────────────────────
        const headRightW = 160;
        const headRightX = right - headRightW;
        // The station's own logo (uploaded in Settings) replaces the default
        // wordmark; an unreadable image falls back to the wordmark.
        let logoDrawn = false;
        if (logo) {
          try {
            doc.image(logo, left, y, { fit: [LOGO_MAX_W, LOGO_MAX_H] });
            logoDrawn = true;
          } catch (err) {
            console.warn('Invoice logo could not be rendered:', err.message);
          }
        }
        if (!logoDrawn) {
          doc.font('Helvetica-Bold').fontSize(15).fillColor(COLORS.brand).text('ServiceHub', left, y);
          doc.font('Helvetica').fontSize(7).fillColor(COLORS.muted).text('Station Management System', left, y + 18);
        }

        doc.font('Helvetica-Bold').fontSize(13).fillColor(COLORS.ink).text('INVOICE', headRightX, y, { width: headRightW, align: 'right' });
        doc.font('Helvetica-Bold').fontSize(9).fillColor(COLORS.brand).text(invoice.invoiceNumber || '', headRightX, y + 16, { width: headRightW, align: 'right' });
        doc.font('Helvetica').fontSize(7).fillColor(COLORS.muted)
          .text(`Date: ${new Date(invoice.createdAt).toLocaleDateString()}`, headRightX, y + 28, { width: headRightW, align: 'right' })
          .text(`Status: ${invoice.paymentStatus}`, headRightX, y + 37, { width: headRightW, align: 'right' });

        y += 52;
        rule(left, right);
        y += 10;

        // ── Bill to / Job card ─────────────────────────────────────────────
        const colW = width / 2;
        const col2 = left + colW;
        doc.font('Helvetica-Bold').fontSize(6.5).fillColor(COLORS.faint)
          .text('BILL TO', left, y)
          .text('JOB CARD', col2, y);
        y += 10;
        doc.font('Helvetica-Bold').fontSize(9).fillColor(COLORS.ink)
          .text(invoice.customerName || 'Customer', left, y, { width: colW - 8, lineBreak: false, ellipsis: true })
          .text(invoice.jobCardNumber || '—', col2, y, { width: colW, lineBreak: false });
        y += 12;
        doc.font('Helvetica').fontSize(7.5).fillColor(COLORS.muted)
          .text(invoice.customerPhone || '', left, y)
          .text(`Service: ${invoice.serviceType || '—'}`, col2, y, { width: colW, lineBreak: false, ellipsis: true });
        y += 16;

        // ── Vehicle & mileage strip ─────────────────────────────────────────
        const stripH = 30;
        doc.rect(left, y, width, stripH).fill(COLORS.panel);
        // A body wash is not a service, so it has no next-service mileage.
        const cells = [
          ['VEHICLE', invoice.vehicleRegNo || '—'],
          ['ODOMETER', fmtKm(invoice.odometerReading)],
          ...(invoice.serviceType === BODY_WASH ? [] : [['NEXT SERVICE AT', fmtKm(invoice.nextServiceMileage)]]),
        ];
        const cellW = width / cells.length;
        cells.forEach(([label, value], i) => {
          const cx = left + 8 + i * cellW;
          doc.font('Helvetica-Bold').fontSize(6).fillColor(COLORS.muted).text(label, cx, y + 6, { width: cellW - 12 });
          doc.font('Helvetica-Bold').fontSize(9).fillColor(i === 2 ? COLORS.brand : COLORS.ink)
            .text(value, cx, y + 15, { width: cellW - 12, lineBreak: false });
        });
        y += stripH + 12;

        // ── Task checklist (two columns to save height) ─────────────────────
        const checklist = invoice.checklistSnapshot || [];
        ensureSpace(24);
        doc.font('Helvetica-Bold').fontSize(8.5).fillColor(COLORS.ink).text('Task Checklist', left, y);
        y += 13;
        if (checklist.length === 0) {
          doc.font('Helvetica').fontSize(7.5).fillColor(COLORS.faint).text('No checklist tasks recorded for this job.', left, y);
          y += 12;
        } else {
          const taskColW = width / 2;
          const textW = taskColW - 18;
          doc.font('Helvetica').fontSize(7.5);
          for (let i = 0; i < checklist.length; i += 2) {
            const pair = checklist.slice(i, i + 2);
            const rowH = Math.max(11, ...pair.map((t) => doc.heightOfString(t.task, { width: textW }) + 2));
            ensureSpace(rowH);
            pair.forEach((t, j) => {
              const x = left + j * taskColW;
              doc.fillColor(t.isDone ? COLORS.done : COLORS.faint).text(t.isDone ? '[x]' : '[ ]', x, y, { width: 14, lineBreak: false });
              doc.fillColor(COLORS.ink).text(t.task, x + 15, y, { width: textW });
            });
            y += rowH;
          }
        }
        y += 8;

        // ── Parts & labour table ────────────────────────────────────────────
        const cols = {
          desc:   { x: left,        w: 168 },
          qty:    { x: left + 170,  w: 26 },
          unit:   { x: left + 200,  w: 78 },
          amount: { x: right - 82,  w: 82 },
        };
        const drawTableHead = () => {
          doc.font('Helvetica-Bold').fontSize(6.5).fillColor(COLORS.muted);
          doc.text('DESCRIPTION', cols.desc.x, y, { width: cols.desc.w });
          doc.text('QTY', cols.qty.x, y, { width: cols.qty.w, align: 'right' });
          doc.text('UNIT PRICE', cols.unit.x, y, { width: cols.unit.w, align: 'right' });
          doc.text('AMOUNT', cols.amount.x, y, { width: cols.amount.w, align: 'right' });
          y += 10;
          rule(left, right);
          y += 5;
        };
        const drawRow = (desc, qty, unit, amount) => {
          doc.font('Helvetica').fontSize(7.5);
          const rowH = Math.max(12, doc.heightOfString(desc, { width: cols.desc.w }) + 3);
          if (y + rowH > bottom) {
            doc.addPage();
            y = MARGIN;
            drawTableHead();
            doc.font('Helvetica').fontSize(7.5);
          }
          doc.fillColor(COLORS.ink).text(desc, cols.desc.x, y, { width: cols.desc.w });
          doc.text(qty, cols.qty.x, y, { width: cols.qty.w, align: 'right' });
          doc.text(unit, cols.unit.x, y, { width: cols.unit.w, align: 'right' });
          doc.text(amount, cols.amount.x, y, { width: cols.amount.w, align: 'right' });
          y += rowH;
        };

        ensureSpace(40);
        doc.font('Helvetica-Bold').fontSize(8.5).fillColor(COLORS.ink).text('Parts & Labour', left, y);
        y += 13;
        drawTableHead();

        const parts = invoice.lineItems?.parts || [];
        const labor = invoice.lineItems?.labor || [];
        parts.forEach((p) => drawRow(p.partName, String(p.quantity), fmt(p.unitPriceAtAllocation), fmt(p.lineTotal)));
        labor.forEach((l) => drawRow(l.description, '—', '—', fmt(l.cost)));
        if (parts.length === 0 && labor.length === 0) {
          doc.font('Helvetica').fontSize(7.5).fillColor(COLORS.faint).text('No parts or labour line items recorded.', left, y);
          y += 12;
        }

        y += 3;
        rule(left, right);
        y += 8;

        // ── Totals ──────────────────────────────────────────────────────────
        ensureSpace(62);
        const labelX = cols.unit.x;
        const labelW = cols.unit.w;
        doc.font('Helvetica').fontSize(7.5).fillColor(COLORS.muted).text('Subtotal', labelX, y, { width: labelW });
        doc.fillColor(COLORS.ink).text(fmt(invoice.subtotal), cols.amount.x, y, { width: cols.amount.w, align: 'right' });
        y += 12;
        doc.fillColor(COLORS.muted).text(`VAT (${invoice.taxRate}%)`, labelX, y, { width: labelW });
        doc.fillColor(COLORS.ink).text(fmt(invoice.taxAmount), cols.amount.x, y, { width: cols.amount.w, align: 'right' });
        y += 13;
        rule(labelX, right, COLORS.ruleStrong);
        y += 6;
        doc.font('Helvetica-Bold').fontSize(10).fillColor(COLORS.brand).text('Total', labelX, y, { width: labelW });
        doc.text(fmt(invoice.totalAmount), cols.amount.x - 20, y, { width: cols.amount.w + 20, align: 'right' });
        y += 18;

        const method = invoice.paymentMethod && invoice.paymentMethod !== 'None' ? ` (${invoice.paymentMethod})` : '';
        doc.font('Helvetica').fontSize(7).fillColor(COLORS.muted).text(`Payment status: ${invoice.paymentStatus}${method}`, left, y);

        // ── Footer (on the last page; bottom margin lifted so pdfkit does not
        //    treat text inside the margin as overflow and add a blank page) ──
        const savedBottom = doc.page.margins.bottom;
        doc.page.margins.bottom = 0;
        doc.font('Helvetica').fontSize(6.5).fillColor(COLORS.faint)
          .text('Thank you for choosing ServiceHub. This document was generated automatically.', left, footerY, { width, align: 'center', lineBreak: false });
        doc.page.margins.bottom = savedBottom;

        doc.end();
      } catch (err) {
        reject(err);
      }
    });
  }
}

module.exports = InvoicePdfService;

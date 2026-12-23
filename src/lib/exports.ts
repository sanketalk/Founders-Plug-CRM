import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import Papa from 'papaparse';
import { formatINR } from './format';

export function exportToCSV(filename: string, rows: Record<string, unknown>[]) {
  const csv = Papa.unparse(rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportToExcel(filename: string, sheetName: string, rows: Record<string, unknown>[]) {
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  XLSX.writeFile(wb, `${filename}.xlsx`);
}

export function exportToPDF(
  filename: string,
  title: string,
  subtitle: string,
  columns: string[],
  rows: (string | number)[][],
  summaryItems?: { label: string; value: string }[],
) {
  const doc = new jsPDF({ orientation: columns.length > 6 ? 'landscape' : 'portrait' });
  doc.setFillColor(20, 20, 20);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 26, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text('FOUNDERS PLUG — SALES & CRM', 14, 12);
  doc.setFontSize(9);
  doc.setTextColor(235, 210, 150);
  doc.text(`${title}  |  ${subtitle}`, 14, 20);

  let startY = 34;
  if (summaryItems && summaryItems.length > 0) {
    doc.setTextColor(20, 20, 20);
    doc.setFontSize(9);
    let x = 14;
    summaryItems.forEach((item) => {
      doc.setFont('helvetica', 'bold');
      doc.text(`${item.label}:`, x, startY);
      doc.setFont('helvetica', 'normal');
      doc.text(item.value, x, startY + 5);
      x += 48;
      if (x > doc.internal.pageSize.getWidth() - 40) {
        x = 14;
        startY += 14;
      }
    });
    startY += 14;
  }

  autoTable(doc, {
    head: [columns],
    body: rows,
    startY,
    styles: { fontSize: 8, cellPadding: 3 },
    headStyles: { fillColor: [181, 130, 26], textColor: [255, 255, 255] },
    alternateRowStyles: { fillColor: [248, 244, 236] },
  });

  doc.save(`${filename}.pdf`);
}

export function exportJSONBackup(filename: string, data: Record<string, unknown>) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function formatCurrencyForExport(val: number): string {
  return formatINR(val);
}

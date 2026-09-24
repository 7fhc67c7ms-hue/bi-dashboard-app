import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

export interface PdfSection {
  title: string;
  columns: string[];
  rows: Array<Array<string | number>>;
}

function safeFileName(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase();
}

export function downloadAnalysisPdf({
  title,
  subtitle,
  fileName,
  sections,
}: {
  title: string;
  subtitle?: string;
  fileName: string;
  sections: PdfSection[];
}) {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  let y = 36;

  const header = () => {
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, pageWidth, 27, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.text(title, 14, 12);
    doc.setFontSize(9);
    doc.text(subtitle || `Gerado em ${new Date().toLocaleString("pt-BR")}`, 14, 19);
    doc.setTextColor(30, 41, 59);
  };

  header();
  sections.forEach((section) => {
    if (y > pageHeight - 45) {
      doc.addPage();
      header();
      y = 36;
    }
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text(section.title, 14, y);
    doc.setFont("helvetica", "normal");
    autoTable(doc, {
      startY: y + 4,
      head: [section.columns],
      body: section.rows,
      theme: "grid",
      headStyles: { fillColor: [37, 99, 235], textColor: 255 },
      alternateRowStyles: { fillColor: [241, 245, 249] },
      styles: { fontSize: 8, cellPadding: 2.5, textColor: [30, 41, 59] },
      margin: { left: 14, right: 14 },
    });
    y = ((doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 25) + 13;
  });

  doc.save(`${safeFileName(fileName)}-${new Date().toISOString().slice(0, 10)}.pdf`);
}

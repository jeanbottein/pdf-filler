import { pdfY, isTruthy } from "./field-model.js";

const lib = () => window.PDFLib;

const ink = () => lib().rgb(0, 0, 0.7);

const fontFor = ({ regular, bold }, field) => (field.bold ? bold : regular);

const drawText = (page, f, font) => {
  if (!f.text) return;
  page.drawText(String(f.text), {
    x: f.x, y: pdfY(f), size: f.font_size, font,
    color: ink(), characterSpacing: f.char_space || 0,
  });
};

const drawCharAt = (page, f, font) => (ch, i) => {
  if (!ch.trim()) return;
  const w = font.widthOfTextAtSize(ch, f.font_size);
  const cx = f.x + (i + 0.5) * f.box_w;
  page.drawText(ch, { x: cx - w / 2, y: pdfY(f), size: f.font_size, font, color: ink() });
};

const drawCharbox = (page, f, font) => {
  const chars = String(f.text).slice(0, f.num_chars || 0).split("");
  chars.forEach(drawCharAt(page, f, font));
};

const drawCheckbox = (page, f, bold) => {
  if (!isTruthy(f.text)) return;
  const w = bold.widthOfTextAtSize("X", f.font_size);
  const cx = f.box_w ? f.x + f.box_w / 2 : f.x;
  page.drawText("X", { x: cx - w / 2, y: pdfY(f), size: f.font_size, font: bold, color: ink() });
};

const drawField = (page, fonts, f) => {
  const font = fontFor(fonts, f);
  if (f.type === "text") return drawText(page, f, font);
  if (f.type === "charbox") return drawCharbox(page, f, font);
  if (f.type === "checkbox") return drawCheckbox(page, f, fonts.bold);
};

const fieldsForPage = (fields, pageNum) => fields.filter((f) => (f.page ?? 1) === pageNum);

const drawPage = (fields, fonts) => (page, idx) =>
  fieldsForPage(fields, idx + 1).forEach((f) => drawField(page, fonts, f));

const embedFonts = async (pdf) => {
  const { StandardFonts } = lib();
  const [regular, bold] = await Promise.all([
    pdf.embedFont(StandardFonts.Helvetica),
    pdf.embedFont(StandardFonts.HelveticaBold),
  ]);
  return { regular, bold };
};

export const generatePdf = async (templateBytes, fields) => {
  const pdf = await lib().PDFDocument.load(templateBytes);
  const fonts = await embedFonts(pdf);
  pdf.getPages().forEach(drawPage(fields, fonts));
  const bytes = await pdf.save();
  return new Blob([bytes], { type: "application/pdf" });
};

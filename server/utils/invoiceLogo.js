// The invoice logo is stored on Settings as a data URL. pdfkit can only embed
// PNG and JPEG, so those are the only formats accepted.
const INVOICE_LOGO_DATA_URL = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/;

// ~500 KB of image data once base64-encoded (4 chars per 3 bytes).
const INVOICE_LOGO_MAX_LENGTH = Math.ceil((500 * 1024 * 4) / 3) + 32;

/** Data URL -> image Buffer for pdfkit, or null when unset/invalid. */
function decodeInvoiceLogo(dataUrl) {
  if (!dataUrl || !INVOICE_LOGO_DATA_URL.test(dataUrl)) return null;
  return Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64');
}

module.exports = { INVOICE_LOGO_DATA_URL, INVOICE_LOGO_MAX_LENGTH, decodeInvoiceLogo };

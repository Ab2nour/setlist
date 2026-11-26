import QRCode from "qrcode";

/**
 * The QR code as SVG markup, drawn at build time: no QR library is shipped
 * to the browser. Always dark on light, because many scanners cannot read
 * an inverted code. Level Q survives a crumpled or rain-spotted print.
 */
export function qrSvg(url: string): Promise<string> {
  return QRCode.toString(url, {
    type: "svg",
    errorCorrectionLevel: "Q",
    margin: 2,
    color: { dark: "#1c1714", light: "#ffffff" },
  });
}

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// CRC32 implementation for PNG chunks
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    if (c & 1) c = 0xEDB88320 ^ (c >>> 1);
    else c = c >>> 1;
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
  }
  return (c ^ 0xFFFFFFFF) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const len = data ? data.length : 0;
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(len, 0);

  const crcPayload = data ? Buffer.concat([typeBuf, data]) : typeBuf;
  const crcVal = crc32(crcPayload);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crcVal, 0);

  return Buffer.concat([lenBuf, crcPayload, crcBuf]);
}

function encodePNG(width, height, rgbaBuffer) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type: RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace
  const ihdrChunk = makeChunk('IHDR', ihdr);

  // Raw scanlines with filter byte 0 (None)
  const scanlineWidth = width * 4;
  const rawScanlines = Buffer.alloc(height * (1 + scanlineWidth));
  for (let y = 0; y < height; y++) {
    const rowOffset = y * (1 + scanlineWidth);
    rawScanlines[rowOffset] = 0; // filter byte
    rgbaBuffer.copy(rawScanlines, rowOffset + 1, y * scanlineWidth, (y + 1) * scanlineWidth);
  }

  const compressedData = zlib.deflateSync(rawScanlines, { level: 9 });
  const idatChunk = makeChunk('IDAT', compressedData);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

// Simple rasterizer for drawing shapes and text onto RGBA buffer
class PixelCanvas {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.buffer = Buffer.alloc(width * height * 4, 255); // default opaque white
  }

  setPixel(x, y, r, g, b, a = 255) {
    x = Math.floor(x);
    y = Math.floor(y);
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) return;
    const idx = (y * this.width + x) * 4;
    if (a >= 255) {
      this.buffer[idx] = r;
      this.buffer[idx + 1] = g;
      this.buffer[idx + 2] = b;
      this.buffer[idx + 3] = 255;
    } else {
      const alpha = a / 255;
      const invAlpha = 1 - alpha;
      this.buffer[idx] = Math.round(r * alpha + this.buffer[idx] * invAlpha);
      this.buffer[idx + 1] = Math.round(g * alpha + this.buffer[idx + 1] * invAlpha);
      this.buffer[idx + 2] = Math.round(b * alpha + this.buffer[idx + 2] * invAlpha);
      this.buffer[idx + 3] = 255;
    }
  }

  fillRect(x, y, w, h, r, g, b, a = 255) {
    const x0 = Math.max(0, Math.floor(x));
    const y0 = Math.max(0, Math.floor(y));
    const x1 = Math.min(this.width, Math.floor(x + w));
    const y1 = Math.min(this.height, Math.floor(y + h));
    for (let cy = y0; cy < y1; cy++) {
      for (let cx = x0; cx < x1; cx++) {
        this.setPixel(cx, cy, r, g, b, a);
      }
    }
  }

  drawCircle(cx, cy, radius, r, g, b, a = 255, fill = true) {
    const x0 = Math.max(0, Math.floor(cx - radius));
    const x1 = Math.min(this.width, Math.ceil(cx + radius));
    const y0 = Math.max(0, Math.floor(cy - radius));
    const y1 = Math.min(this.height, Math.ceil(cy + radius));
    const r2 = radius * radius;
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const d2 = (x - cx) * (x - cx) + (y - cy) * (y - cy);
        if (fill) {
          if (d2 <= r2) {
            const edge = radius - Math.sqrt(d2);
            const alpha = Math.min(1, Math.max(0, edge + 0.5)) * a;
            this.setPixel(x, y, r, g, b, alpha);
          }
        } else {
          const d = Math.sqrt(d2);
          if (Math.abs(d - radius) < 1.0) {
            this.setPixel(x, y, r, g, b, a);
          }
        }
      }
    }
  }

  // Draw 5x7 bitmap font character
  drawChar5x7(x, y, char, r, g, b, scale = 2) {
    const font = {
      'A': [0x1C, 0x22, 0x3E, 0x22, 0x22],
      'B': [0x3C, 0x22, 0x3C, 0x22, 0x3C],
      'C': [0x1E, 0x20, 0x20, 0x20, 0x1E],
      'D': [0x38, 0x24, 0x24, 0x24, 0x38],
      'E': [0x3E, 0x20, 0x3C, 0x20, 0x3E],
      'F': [0x3E, 0x20, 0x3C, 0x20, 0x20],
      'G': [0x1E, 0x20, 0x2E, 0x22, 0x1E],
      'H': [0x22, 0x22, 0x3E, 0x22, 0x22],
      'I': [0x1C, 0x08, 0x08, 0x08, 0x1C],
      'J': [0x06, 0x02, 0x02, 0x22, 0x1C],
      'K': [0x24, 0x28, 0x30, 0x28, 0x24],
      'L': [0x20, 0x20, 0x20, 0x20, 0x3E],
      'M': [0x22, 0x36, 0x2A, 0x22, 0x22],
      'N': [0x22, 0x32, 0x2A, 0x26, 0x22],
      'O': [0x1C, 0x22, 0x22, 0x22, 0x1C],
      'P': [0x3C, 0x22, 0x3C, 0x20, 0x20],
      'Q': [0x1C, 0x22, 0x22, 0x2A, 0x1E],
      'R': [0x3C, 0x22, 0x3C, 0x28, 0x24],
      'S': [0x1E, 0x20, 0x1C, 0x02, 0x3C],
      'T': [0x3E, 0x08, 0x08, 0x08, 0x08],
      'U': [0x22, 0x22, 0x22, 0x22, 0x1C],
      'V': [0x22, 0x22, 0x22, 0x14, 0x08],
      'W': [0x22, 0x22, 0x2A, 0x36, 0x22],
      'X': [0x22, 0x14, 0x08, 0x14, 0x22],
      'Y': [0x22, 0x22, 0x1C, 0x08, 0x08],
      'Z': [0x3E, 0x04, 0x08, 0x10, 0x3E],
      '0': [0x1C, 0x26, 0x2A, 0x32, 0x1C],
      '1': [0x08, 0x18, 0x08, 0x08, 0x1C],
      '2': [0x1C, 0x22, 0x04, 0x08, 0x3E],
      '3': [0x1C, 0x02, 0x1C, 0x02, 0x1C],
      '4': [0x24, 0x24, 0x3E, 0x04, 0x04],
      '5': [0x3E, 0x20, 0x3C, 0x02, 0x3C],
      '6': [0x1C, 0x20, 0x3C, 0x22, 0x1C],
      '7': [0x3E, 0x02, 0x04, 0x08, 0x08],
      '8': [0x1C, 0x22, 0x1C, 0x22, 0x1C],
      '9': [0x1C, 0x22, 0x1E, 0x02, 0x1C],
      '-': [0x00, 0x00, 0x1C, 0x00, 0x00],
      ':': [0x00, 0x08, 0x00, 0x08, 0x00],
      '/': [0x02, 0x04, 0x08, 0x10, 0x20],
      '.': [0x00, 0x00, 0x00, 0x00, 0x08],
      ' ': [0x00, 0x00, 0x00, 0x00, 0x00],
      '*': [0x14, 0x08, 0x3E, 0x08, 0x14]
    };

    const glyph = font[char.toUpperCase()] || font[' '];
    for (let row = 0; row < 5; row++) {
      const bitmask = glyph[row];
      for (let col = 0; col < 6; col++) {
        if ((bitmask >>> (5 - col)) & 1) {
          this.fillRect(x + col * scale, y + row * scale, scale, scale, r, g, b);
        }
      }
    }
  }

  drawString(x, y, str, r, g, b, scale = 2, letterSpacing = 1) {
    let curX = x;
    for (let i = 0; i < str.length; i++) {
      this.drawChar5x7(curX, y, str[i], r, g, b, scale);
      curX += (6 * scale) + letterSpacing;
    }
  }
}

// Generate the Keycard image
function generateKeycardPNG(outputPath) {
  const W = 512;
  const H = 324;
  const canvas = new PixelCanvas(W, H);

  // 1. Base card background (#F8FAFC with rounded corner mask)
  canvas.fillRect(0, 0, W, H, 248, 250, 252);

  // Draw subtle security Guilloche / grid pattern
  for (let x = 12; x < W - 12; x += 16) {
    canvas.fillRect(x, 12, 1, H - 24, 226, 232, 240);
  }
  for (let y = 12; y < H - 12; y += 16) {
    canvas.fillRect(12, y, W - 24, 1, 226, 232, 240);
  }

  // 2. NASA Deep Navy Header Bar (#0B3D91)
  canvas.fillRect(12, 12, W - 24, 68, 11, 61, 145);
  // Gold accent separator line
  canvas.fillRect(12, 80, W - 24, 3, 212, 175, 55);

  // 3. NASA Meatball Emblem in Header
  const meatballX = 46;
  const meatballY = 46;
  const meatballR = 24;
  canvas.drawCircle(meatballX, meatballY, meatballR, 11, 61, 145);
  // Red chevron
  for (let t = -16; t <= 16; t++) {
    canvas.fillRect(meatballX + t * 0.8, meatballY - Math.abs(t) * 0.6 + 6, 3, 3, 224, 60, 49);
  }
  // White orbit ring
  canvas.drawCircle(meatballX, meatballY, meatballR - 6, 255, 255, 255, 220, false);
  // Stars
  [[-12, -8], [8, -10], [-6, 12], [14, 8], [4, 4]].forEach(([dx, dy]) => {
    canvas.fillRect(meatballX + dx, meatballY + dy, 2, 2, 255, 255, 255);
  });

  // 4. Header Titles
  canvas.drawString(82, 24, 'NATIONAL AERONAUTICS & SPACE ADMINISTRATION', 255, 255, 255, 1.8, 1);
  canvas.drawString(82, 40, 'GODDARD SPACE FLIGHT CENTER', 212, 175, 55, 2.2, 1);
  canvas.drawString(82, 60, 'CLEANROOM SECURITY ACCESS CREDENTIAL', 203, 213, 225, 1.4, 1);

  // 5. Smart Card RFID Chip Pad (Gold Contacts)
  const chipX = 36;
  const chipY = 104;
  const chipW = 74;
  const chipH = 62;
  // Gold base
  canvas.fillRect(chipX, chipY, chipW, chipH, 218, 165, 32);
  // Inner chip metallic gradient/border
  canvas.fillRect(chipX + 2, chipY + 2, chipW - 4, chipH - 4, 235, 195, 60);
  // Segmented contacts grid
  canvas.fillRect(chipX + 2, chipY + 28, chipW - 4, 3, 160, 115, 15);
  canvas.fillRect(chipX + 24, chipY + 2, 3, chipH - 4, 160, 115, 15);
  canvas.fillRect(chipX + 48, chipY + 2, 3, chipH - 4, 160, 115, 15);
  canvas.drawCircle(chipX + chipW / 2, chipY + chipH / 2, 8, 180, 130, 20, 255, false);

  // 6. Security Hologram Strip on Right Edge
  const holoX = W - 52;
  const holoY = 96;
  const holoW = 28;
  const holoH = 150;
  for (let y = 0; y < holoH; y++) {
    const hue = (y / holoH) * 6;
    let hr = 200, hg = 220, hb = 255;
    if (hue < 1) { hr = 255; hg = 180; hb = 180; }
    else if (hue < 2) { hr = 255; hg = 255; hb = 180; }
    else if (hue < 3) { hr = 180; hg = 255; hb = 180; }
    else if (hue < 4) { hr = 180; hg = 255; hb = 255; }
    else if (hue < 5) { hr = 180; hg = 180; hb = 255; }
    else { hr = 255; hg = 180; hb = 255; }
    canvas.fillRect(holoX, holoY + y, holoW, 1, hr, hg, hb, 210);
  }
  // NASA Holographic text watermark
  canvas.drawString(holoX + 4, holoY + 25, 'NASA', 70, 70, 100, 1.4);
  canvas.drawString(holoX + 4, holoY + 70, 'GSFC', 70, 70, 100, 1.4);
  canvas.drawString(holoX + 4, holoY + 115, 'VALID', 70, 70, 100, 1.2);

  // 7. Mission Details & Clearance Fields
  canvas.drawString(128, 98, 'MISSION PROGRAM:', 100, 116, 139, 1.4, 1);
  canvas.drawString(128, 112, 'HST SERVICING MISSION STS-61', 15, 23, 42, 2.0, 1);

  canvas.drawString(128, 134, 'CLEARANCE LEVEL:', 100, 116, 139, 1.4, 1);
  canvas.drawString(128, 148, 'LEVEL 4 - HIGH BAY CLEANROOM & PAYLOAD AIRLOCK', 11, 61, 145, 1.6, 1);

  canvas.drawString(128, 170, 'FACILITY AUTH:', 100, 116, 139, 1.4, 1);
  canvas.drawString(128, 184, 'BUILDING 29 COMPLEX // REINERSCT SMART ACCESS', 15, 23, 42, 1.6, 1);

  // 8. Security Status Pill (Authorized)
  const pillX = 36;
  const pillY = 180;
  canvas.fillRect(pillX, pillY, 74, 24, 16, 185, 129);
  canvas.drawString(pillX + 8, pillY + 6, 'AUTHORIZED', 255, 255, 255, 1.2, 1);

  // 9. Barcode Band at Bottom
  const barY = 224;
  canvas.fillRect(12, barY, W - 24, 88, 255, 255, 255);
  canvas.fillRect(12, barY, W - 24, 1, 203, 213, 225);

  // Barcode lines (Authentic variable-width lines)
  const barcodePattern = [
    2, 1, 3, 1, 2, 2, 1, 3, 1, 2, 1, 4, 2, 1, 2, 3, 1, 1, 4, 1, 2, 2, 3, 1, 1, 2,
    3, 2, 1, 2, 1, 3, 2, 1, 4, 1, 2, 1, 3, 2, 1, 1, 2, 4, 1, 3, 2, 1, 2, 2, 1, 3,
    1, 4, 2, 1, 2, 1, 3, 2, 1, 2, 4, 1, 2, 3, 1, 1, 2, 4, 1, 2, 3, 1, 2, 1, 4, 2,
    2, 1, 3, 1, 2, 2, 1, 3, 1, 2, 1, 4, 2, 1, 2, 3, 1, 1, 4, 1, 2, 2, 3, 1, 1, 2
  ];

  let bx = 36;
  for (let i = 0; i < barcodePattern.length && bx < W - 80; i++) {
    const barWidth = barcodePattern[i];
    if (i % 2 === 0) {
      canvas.fillRect(bx, barY + 8, barWidth, 42, 15, 23, 42);
    }
    bx += barWidth + 1;
  }

  // Barcode Human-Readable Text & Security Number
  canvas.drawString(36, barY + 56, '*GSFC-HST-STS61-REINERSCT-KEYCARD-SEC-04*', 51, 65, 85, 1.4, 1);
  canvas.drawString(36, barY + 70, 'SERIAL: 1993-12-02-HST-004812 // AUTH-EXPIRES: MISSION COMPLETION', 100, 116, 139, 1.2, 1);

  // Card Outer Border
  for (let x = 0; x < W; x++) {
    canvas.setPixel(x, 0, 148, 163, 184);
    canvas.setPixel(x, H - 1, 148, 163, 184);
  }
  for (let y = 0; y < H; y++) {
    canvas.setPixel(0, y, 148, 163, 184);
    canvas.setPixel(W - 1, y, 148, 163, 184);
  }

  // Encode to PNG buffer and save
  const pngBuffer = encodePNG(W, H, canvas.buffer);
  fs.writeFileSync(outputPath, pngBuffer);
  console.log(`[KEYCARD] Generated ${W}x${H} PNG at: ${outputPath} (${pngBuffer.length} bytes)`);
}

const outPath = path.join(__dirname, '..', 'assets', 'images', 'key-card.png');
generateKeycardPNG(outPath);

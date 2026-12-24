#!/usr/bin/env node
/**
 * chualanh.net — Compress bundled images in src/assets/images/ to WebP.
 *
 * Usage:
 *   npm i -D sharp
 *   node scripts/compress-src-assets.mjs --dry-run
 *   node scripts/compress-src-assets.mjs
 *   node scripts/compress-src-assets.mjs --mobile --quality 78 --delete-originals
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const args = process.argv.slice(2);
const getArg = (flag, fallback) => {
  const idx = args.indexOf(flag);
  return idx >= 0 && args[idx + 1] ? args[idx + 1] : fallback;
};

const INPUT_DIR = path.resolve(process.cwd(), getArg('--input', 'src/assets/images'));
const MOBILE_DIR = path.resolve(process.cwd(), getArg('--mobile-dir', 'dist-mobile-webp'));
const DESKTOP_WIDTH = Number(getArg('--width', '1200'));
const MOBILE_WIDTH = Number(getArg('--mobile-width', '640'));
const QUALITY = Number(getArg('--quality', '78'));
const MOBILE_QUALITY = Number(getArg('--mobile-quality', '74'));
const GEN_MOBILE = args.includes('--mobile');
const APPLY_WATERMARK = args.includes('--watermark');
const DELETE_ORIGINALS = args.includes('--delete-originals');
const DRY_RUN = args.includes('--dry-run');

const SOURCE_EXTS = new Set(['.jpg', '.jpeg', '.png']);

function buildBotanicalSealSvg(width) {
  const fontSize = Math.max(12, Math.round(width * 0.013));
  const svgW = Math.round(fontSize * 11.5);
  const svgH = Math.round(fontSize * 2.2);
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${svgW}" height="${svgH}" viewBox="0 0 ${svgW} ${svgH}">
      <defs>
        <filter id="ds" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="1" stdDeviation="1.5" flood-color="#151A17" flood-opacity="0.45"/>
        </filter>
      </defs>
      <g filter="url(#ds)" opacity="0.72">
        <path d="M8 ${svgH - 7} C8 ${svgH - 16} 14 ${svgH - 22} 22 ${svgH - 22} C22 ${svgH - 13} 16 ${svgH - 7} 8 ${svgH - 7} Z" fill="#FCFDFB"/>
        <circle cx="23" cy="${svgH - 8}" r="1.8" fill="#E5C47B"/>
        <text x="30" y="${svgH - 8}" font-family="Georgia, serif" font-style="italic" font-size="${fontSize}" letter-spacing="2" fill="#FCFDFB">chualanh.net</text>
      </g>
    </svg>`
  );
}

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

async function main() {
  let sharp;
  try {
    sharp = (await import('sharp')).default;
  } catch {
    console.error('[ERROR] Thiếu thư viện "sharp". Cài đặt bằng: npm i -D sharp');
    process.exit(1);
  }

  if (!fs.existsSync(INPUT_DIR)) {
    console.error(`[ERROR] Không tìm thấy thư mục: ${INPUT_DIR}`);
    process.exit(1);
  }

  const files = fs
    .readdirSync(INPUT_DIR)
    .filter((f) => SOURCE_EXTS.has(path.extname(f).toLowerCase()))
    .sort();

  if (files.length === 0) {
    console.log(`[INFO] Không còn ảnh JPG/PNG nào trong ${INPUT_DIR}.`);
    return;
  }

  if (GEN_MOBILE && !DRY_RUN) {
    fs.mkdirSync(MOBILE_DIR, { recursive: true });
  }

  let totalBefore = 0;
  let totalAfter = 0;
  const manifest = [];

  for (const filename of files) {
    const srcPath = path.join(INPUT_DIR, filename);
    const stem = path.parse(filename).name;
    const outName = `${stem}.webp`;
    const outPath = path.join(INPUT_DIR, outName);

    const rawBuf = fs.readFileSync(srcPath);
    totalBefore += rawBuf.byteLength;

    let desktopPipeline = sharp(rawBuf)
      .rotate()
      .resize({ width: DESKTOP_WIDTH, withoutEnlargement: true });
    if (APPLY_WATERMARK) {
      desktopPipeline = desktopPipeline.composite([
        { input: buildBotanicalSealSvg(DESKTOP_WIDTH), gravity: 'southeast' },
      ]);
    }
    const desktopBuf = await desktopPipeline.webp({ quality: QUALITY, effort: 6 }).toBuffer();

    const meta = await sharp(desktopBuf).metadata();
    totalAfter += desktopBuf.byteLength;

    let mobileBytes = null;
    let mobileOutName = null;
    if (GEN_MOBILE) {
      const mobileBuf = await sharp(rawBuf)
        .rotate()
        .resize({ width: MOBILE_WIDTH, withoutEnlargement: true })
        .webp({ quality: MOBILE_QUALITY, effort: 6 })
        .toBuffer();
      mobileBytes = mobileBuf.byteLength;
      mobileOutName = `${stem}-${MOBILE_WIDTH}w.webp`;
      if (!DRY_RUN) {
        fs.writeFileSync(path.join(MOBILE_DIR, mobileOutName), mobileBuf);
      }
    }

    if (!DRY_RUN) {
      fs.writeFileSync(outPath, desktopBuf);
      if (DELETE_ORIGINALS) {
        fs.unlinkSync(srcPath);
      }
    }

    const ratio = (((rawBuf.byteLength - desktopBuf.byteLength) / rawBuf.byteLength) * 100).toFixed(1);
    console.log(
      `[${DRY_RUN ? 'DRY-RUN' : 'OK'}] ${filename} (${(rawBuf.byteLength / 1024).toFixed(1)} KB) -> ${outName} (${(desktopBuf.byteLength / 1024).toFixed(1)} KB, ${meta.width}x${meta.height}, -${ratio}%)`
    );

    manifest.push({
      source: filename,
      output: outName,
      source_bytes: rawBuf.byteLength,
      webp_bytes: desktopBuf.byteLength,
      width: meta.width,
      height: meta.height,
      quality: QUALITY,
      sha256: sha256(desktopBuf),
      mobile_output: mobileOutName,
      mobile_bytes: mobileBytes,
    });
  }

  const totalRatio = (((totalBefore - totalAfter) / totalBefore) * 100).toFixed(1);
  console.log(
    `[SUMMARY] ${files.length} ảnh: ${(totalBefore / 1024).toFixed(1)} KB -> ${(totalAfter / 1024).toFixed(1)} KB (-${totalRatio}%)`
  );

  if (!DRY_RUN) {
    const manifestPath = path.join(INPUT_DIR, '..', '..', '..', 'scripts', 'src-assets-manifest.json');
    fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
    fs.writeFileSync(manifestPath, JSON.stringify({ generated_at: new Date().toISOString(), items: manifest }, null, 2) + '\n', 'utf8');
  }
}

main().catch((err) => {
  console.error('[FATAL]', err);
  process.exit(1);
});

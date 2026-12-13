'use strict';

/**
 * Tạo vài file MP3 demo (nhạc nền tổng hợp, không dùng asset ngoài)
 * để thư viện ./music có nội dung ngay sau khi clone.
 *
 *   node scripts/generate-samples.js          # chỉ tạo file còn thiếu
 *   node scripts/generate-samples.js --force  # ghi đè toàn bộ
 */

const fs = require('node:fs');
const path = require('node:path');
const { config } = require('../src/config');

const SAMPLE_RATE = 44100;
const CHANNELS = 2;
const BITRATE = 96;
const BAR_SECONDS = 4;
const DURATION = 32;

const TRACKS = [
  {
    file: 'Lo-fi Focus - Mưa Đêm Sài Gòn.mp3',
    bpm: 72,
    seed: 11,
    chords: [
      [220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66],
      [174.61, 220.0, 261.63],
      [196.0, 246.94, 329.63],
      [220.0, 277.18, 329.63],
      [164.81, 207.65, 246.94],
      [174.61, 220.0, 277.18],
      [196.0, 246.94, 293.66],
    ],
  },
  {
    file: 'Lo-fi Focus - Góc Học Tập.mp3',
    bpm: 78,
    seed: 23,
    chords: [
      [261.63, 329.63, 392.0],
      [220.0, 261.63, 329.63],
      [174.61, 220.0, 261.63],
      [196.0, 246.94, 293.66],
      [261.63, 311.13, 392.0],
      [220.0, 277.18, 329.63],
      [174.61, 207.65, 261.63],
      [196.0, 246.94, 311.13],
    ],
  },
  {
    file: 'Piano Chill - Học Bài.mp3',
    bpm: 68,
    seed: 37,
    chords: [
      [233.08, 293.66, 349.23],
      [207.65, 261.63, 311.13],
      [174.61, 233.08, 293.66],
      [196.0, 233.08, 293.66],
      [233.08, 293.66, 369.99],
      [207.65, 261.63, 329.63],
      [174.61, 220.0, 261.63],
      [196.0, 246.94, 293.66],
    ],
  },
  {
    file: 'Ambient - Sáng Sớm Tĩnh Lặng.mp3',
    bpm: 60,
    seed: 41,
    chords: [
      [174.61, 220.0, 261.63],
      [196.0, 246.94, 293.66],
      [220.0, 261.63, 329.63],
      [196.0, 233.08, 293.66],
      [174.61, 220.0, 277.18],
      [164.81, 196.0, 246.94],
      [174.61, 220.0, 261.63],
      [196.0, 246.94, 311.13],
    ],
  },
  {
    file: 'Lo-fi Focus - Cà Phê Muộn.mp3',
    bpm: 74,
    seed: 53,
    chords: [
      [246.94, 311.13, 369.99],
      [220.0, 277.18, 329.63],
      [196.0, 246.94, 293.66],
      [174.61, 220.0, 261.63],
      [246.94, 293.66, 369.99],
      [220.0, 261.63, 329.63],
      [196.0, 233.08, 293.66],
      [174.61, 220.0, 277.18],
    ],
  },
  {
    file: 'Chill - Đèn Bàn Và Sách.mp3',
    bpm: 82,
    seed: 67,
    chords: [
      [261.63, 329.63, 392.0],
      [246.94, 293.66, 369.99],
      [220.0, 277.18, 329.63],
      [196.0, 246.94, 311.13],
      [261.63, 311.13, 392.0],
      [246.94, 311.13, 369.99],
      [220.0, 261.63, 349.23],
      [196.0, 246.94, 293.66],
    ],
  },
  {
    file: 'Ambient - Thư Viện Chiều.mp3',
    bpm: 64,
    seed: 79,
    chords: [
      [196.0, 246.94, 293.66],
      [174.61, 220.0, 261.63],
      [155.56, 196.0, 233.08],
      [174.61, 220.0, 277.18],
      [196.0, 246.94, 311.13],
      [174.61, 207.65, 261.63],
      [155.56, 196.0, 246.94],
      [174.61, 220.0, 261.63],
    ],
  },
  {
    file: 'Lo-fi Focus - Đêm Không Ngủ.mp3',
    bpm: 70,
    seed: 97,
    chords: [
      [164.81, 207.65, 246.94],
      [174.61, 220.0, 261.63],
      [196.0, 233.08, 293.66],
      [174.61, 220.0, 261.63],
      [164.81, 207.65, 246.94],
      [155.56, 196.0, 233.08],
      [174.61, 220.0, 261.63],
      [196.0, 246.94, 293.66],
    ],
  },
];

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function smoothstep(edge0, edge1, x) {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function renderTrack(track) {
  const totalFrames = Math.floor(SAMPLE_RATE * DURATION);
  const left = new Float32Array(totalFrames);
  const right = new Float32Array(totalFrames);
  const random = mulberry32(track.seed);
  const chordCount = track.chords.length;
  const noteStep = 60 / track.bpm / 2; // nốt móc đơn ở nhịp tempo
  const fadeFrames = SAMPLE_RATE * 1.4;

  for (let i = 0; i < totalFrames; i += 1) {
    const t = i / SAMPLE_RATE;
    const chordIndex = Math.floor(t / BAR_SECONDS) % chordCount;
    const chord = track.chords[chordIndex];
    const chordTime = t % BAR_SECONDS;

    // Pad: hợp âm nền, vào/ra mềm
    const attack = smoothstep(0, 1.1, chordTime);
    const release = 1 - smoothstep(BAR_SECONDS - 1.1, BAR_SECONDS, chordTime);
    let pad = 0;
    for (let n = 0; n < chord.length; n += 1) {
      const freq = chord[n];
      const detune = 1 + (n - 1) * 0.0015;
      pad += Math.sin(2 * Math.PI * freq * detune * t + n) * 0.055;
      pad += Math.sin(2 * Math.PI * freq * 0.5 * t + n * 2) * 0.012;
    }
    pad *= attack * release;

    // Arpeggio: giai điệu nhẹ phía trên
    const step = Math.floor(t / noteStep);
    const noteTime = t - step * noteStep;
    const noteFreq = chord[step % chord.length] * 2;
    const pluckEnv = Math.exp(-noteTime * 3.4) * Math.min(1, noteTime * 90);
    const pluck =
      (Math.sin(2 * Math.PI * noteFreq * t) * 0.08 + Math.sin(2 * Math.PI * noteFreq * 2 * t) * 0.02) * pluckEnv;

    // Bass
    const bassFreq = chord[0] / 2;
    const bass = Math.sin(2 * Math.PI * bassFreq * t) * 0.06 * (0.65 + 0.35 * Math.sin(2 * Math.PI * 0.25 * t));

    // Vinyl noise + crackle
    const noise = (random() * 2 - 1) * 0.0022;
    const crackle = random() < 0.00035 ? (random() * 2 - 1) * 0.05 : 0;

    const delay = 0.011;
    const delayedT = Math.max(0, t - delay);
    const delayedStep = Math.floor(delayedT / noteStep);
    const delayedNoteTime = delayedT - delayedStep * noteStep;
    const delayedFreq = chord[delayedStep % chord.length] * 2;
    const delayedPluck =
      Math.sin(2 * Math.PI * delayedFreq * delayedT) * 0.035 * Math.exp(-delayedNoteTime * 3.4);

    const fade = Math.min(1, i / fadeFrames, (totalFrames - i) / fadeFrames);
    const mono = (pad + bass + noise + crackle) * fade;

    left[i] = mono + (pluck + delayedPluck) * fade;
    right[i] = mono + (pluck * 0.85 - delayedPluck * 0.9) * fade;
  }

  // Chuẩn hoá mềm để không bị clip
  let peak = 0;
  for (let i = 0; i < totalFrames; i += 1) {
    peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
  }
  const gain = peak > 0 ? Math.min(1.6, 0.82 / peak) : 1;

  const leftPcm = new Int16Array(totalFrames);
  const rightPcm = new Int16Array(totalFrames);
  for (let i = 0; i < totalFrames; i += 1) {
    leftPcm[i] = Math.max(-32768, Math.min(32767, Math.round(left[i] * gain * 32767)));
    rightPcm[i] = Math.max(-32768, Math.min(32767, Math.round(right[i] * gain * 32767)));
  }

  return { leftPcm, rightPcm };
}

function encodeMp3(lamejs, { leftPcm, rightPcm }) {
  const encoder = new lamejs.Mp3Encoder(CHANNELS, SAMPLE_RATE, BITRATE);
  const chunkSize = 1152;
  const chunks = [];

  for (let offset = 0; offset < leftPcm.length; offset += chunkSize) {
    const leftChunk = leftPcm.subarray(offset, offset + chunkSize);
    const rightChunk = rightPcm.subarray(offset, offset + chunkSize);
    const buffer = encoder.encodeBuffer(leftChunk, rightChunk);
    if (buffer.length > 0) chunks.push(Buffer.from(buffer));
  }

  const tail = encoder.flush();
  if (tail.length > 0) chunks.push(Buffer.from(tail));

  return Buffer.concat(chunks);
}

async function main() {
  const lamejs = await import('@breezystack/lamejs');
  const force = process.argv.includes('--force');
  fs.mkdirSync(config.musicDir, { recursive: true });

  let created = 0;
  let skipped = 0;

  for (const track of TRACKS) {
    const target = path.join(config.musicDir, track.file);

    if (fs.existsSync(target) && !force) {
      skipped += 1;
      continue;
    }

    process.stdout.write(`• Đang tạo "${track.file}" … `);
    const startedAt = Date.now();
    const mp3 = encodeMp3(lamejs, renderTrack(track));
    fs.writeFileSync(target, mp3);
    created += 1;
    const sizeKb = Math.round(mp3.length / 1024);
    console.log(`${sizeKb} KB (${((Date.now() - startedAt) / 1000).toFixed(1)}s)`);
  }

  console.log(`\nXong: ${created} file mới, ${skipped} file đã có.`);
  console.log(`Thư mục: ${config.musicDir}`);
}

main().catch((error) => {
  console.error('Không tạo được file mẫu:', error);
  process.exitCode = 1;
});

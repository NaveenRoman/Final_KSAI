/**
 * Codexa AI — Screen Mentor Phase 2.2: Frame Sampler
 * Safely captures video frames into client-side canvas, computes perceptual hashes,
 * and detects duplicate/static frames to prevent unnecessary processing.
 */

import type { FrameAnalysisContext } from "./types";

export interface SampledFrame {
  changed: boolean;
  context: FrameAnalysisContext;
  hash: string;
}

/**
 * Computes a fast 16x16 block brightness hash of an image context.
 */
export function computePerceptualHash(ctx: CanvasRenderingContext2D, width: number, height: number): string {
  const SAMPLES = 16;
  const stepX = Math.max(1, Math.floor(width / SAMPLES));
  const stepY = Math.max(1, Math.floor(height / SAMPLES));

  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;

  let hash = "";
  for (let y = 0; y < SAMPLES; y++) {
    for (let x = 0; x < SAMPLES; x++) {
      const px = Math.min(width - 1, x * stepX);
      const py = Math.min(height - 1, y * stepY);
      const idx = (py * width + px) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      // Perceived luminance
      const lum = Math.floor(0.299 * r + 0.587 * g + 0.114 * b);
      hash += lum > 128 ? "1" : "0";
    }
  }
  return hash;
}

/**
 * Compares two binary hashes and returns difference ratio (0.0 = identical, 1.0 = completely different).
 */
export function compareHashes(hash1: string, hash2: string): number {
  if (!hash1 || !hash2 || hash1.length !== hash2.length) return 1.0;
  let diff = 0;
  for (let i = 0; i < hash1.length; i++) {
    if (hash1[i] !== hash2[i]) diff++;
  }
  return diff / hash1.length;
}

export class FrameSampler {
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private lastHash: string = "";

  constructor() {
    if (typeof document !== "undefined") {
      this.canvas = document.createElement("canvas");
      this.ctx = this.canvas.getContext("2d", { willReadFrequently: true });
    }
  }

  /**
   * Samples a frame from an active HTMLVideoElement without creating new media streams.
   */
  public sampleFromVideo(
    video: HTMLVideoElement,
    trackLabel?: string,
    displaySurface?: string
  ): SampledFrame | null {
    if (!video || video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
      return null;
    }

    const width = video.videoWidth;
    const height = video.videoHeight;

    if (!this.canvas || !this.ctx) {
      return {
        changed: true,
        context: { width, height, trackLabel, displaySurface },
        hash: "",
      };
    }

    // Limit internal analysis canvas size for maximum performance (max 1280x720)
    const scale = Math.min(1.0, 1280 / Math.max(width, height));
    const targetW = Math.floor(width * scale);
    const targetH = Math.floor(height * scale);

    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }

    try {
      this.ctx.drawImage(video, 0, 0, targetW, targetH);
      const hash = computePerceptualHash(this.ctx, targetW, targetH);
      const diff = compareHashes(hash, this.lastHash);

      // If difference is under 1.5%, frame is considered static/unchanged
      const changed = !this.lastHash || diff > 0.015;
      this.lastHash = hash;

      const pixelData = this.ctx.getImageData(0, 0, targetW, targetH).data;

      return {
        changed,
        hash,
        context: {
          width: targetW,
          height: targetH,
          trackLabel,
          displaySurface,
          pixelData,
        },
      };
    } catch (e) {
      console.warn("[FrameSampler] Canvas extraction failed (possibly CORS or uninitialized):", e);
      return {
        changed: true,
        context: { width, height, trackLabel, displaySurface },
        hash: "",
      };
    }
  }

  public reset(): void {
    this.lastHash = "";
  }
}

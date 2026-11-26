/**
 * Codexa AI — Screen Mentor Phase 2.3 Region Segmenter
 * Partitions the shared IDE frame into functional zones (Editor, Tabs, Explorer, Terminal)
 * and masks out the floating assistant preview to prevent recursive capture.
 */

import { FunctionalRegion, BoundingBox } from "./types";

export interface SegmentationOptions {
  width: number;
  height: number;
  ideName?: string;
  miniAssistantBounds?: BoundingBox | null;
}

/**
 * Computes functional bounding boxes across the IDE window.
 */
export function segmentFunctionalRegions(options: SegmentationOptions): {
  regions: FunctionalRegion[];
  recursionMask: BoundingBox | null;
} {
  const { width: W, height: H, ideName, miniAssistantBounds } = options;

  if (W <= 0 || H <= 0) {
    return { regions: [], recursionMask: null };
  }

  // Tailored proportions per IDE
  let topBarH = Math.round(H * 0.08); // ~8% for tabs + toolbar
  let explorerW = Math.round(W * 0.22); // ~22% for left project tree
  let bottomH = Math.round(H * 0.28); // ~28% for terminal / logcat / problems
  const statusBarH = Math.min(32, Math.round(H * 0.04));

  if (ideName === "Android Studio") {
    // Android Studio has a slightly taller bottom panel for Logcat/Build
    bottomH = Math.round(H * 0.32);
    explorerW = Math.round(W * 0.24);
  } else if (ideName === "Microsoft Visual Studio") {
    // Visual Studio often has Solution Explorer on the right in default layouts,
    // but we support standard multi-zone layouts.
    explorerW = Math.round(W * 0.20);
    bottomH = Math.round(H * 0.26);
  }

  // 1. Top Tab & Navigation Bar
  const topTabBar: FunctionalRegion = {
    type: "topTabBar",
    bounds: {
      x: explorerW,
      y: 0,
      width: W - explorerW,
      height: topBarH,
    },
    confidence: 0.9,
    description: "Editor Tab Strip and File Navigation",
  };

  // 2. Toolbar & Menu
  const toolbar: FunctionalRegion = {
    type: "toolbar",
    bounds: {
      x: 0,
      y: 0,
      width: W,
      height: Math.round(topBarH * 0.6),
    },
    confidence: 0.85,
    description: "Main Toolbar, Run Configurations and Window Controls",
  };

  // 3. Project Explorer / File Tree
  const projectExplorer: FunctionalRegion = {
    type: "projectExplorer",
    bounds: {
      x: 0,
      y: topBarH,
      width: explorerW,
      height: H - topBarH - statusBarH,
    },
    confidence: 0.88,
    description: "Project Tree, Packages and File Structure",
  };

  // 4. Center Code Editor Canvas
  const editorH = H - topBarH - bottomH - statusBarH;
  const codeEditor: FunctionalRegion = {
    type: "codeEditor",
    bounds: {
      x: explorerW,
      y: topBarH,
      width: W - explorerW,
      height: Math.max(100, editorH),
    },
    confidence: 0.95,
    description: "Active Code Editor Canvas, Line Numbers and Gutter",
  };

  // 5. Bottom Panel (Terminal / Logcat / Problems / Output)
  const terminalLogcat: FunctionalRegion = {
    type: "terminalLogcat",
    bounds: {
      x: explorerW,
      y: H - bottomH - statusBarH,
      width: W - explorerW,
      height: bottomH,
    },
    confidence: 0.9,
    description: "Build Output, Logcat / Console, and Compiler Diagnostics",
  };

  // 6. Status Bar
  const statusBar: FunctionalRegion = {
    type: "statusBar",
    bounds: {
      x: 0,
      y: H - statusBarH,
      width: W,
      height: statusBarH,
    },
    confidence: 0.92,
    description: "Status Bar, Git Branch, Encoding, and Error Count",
  };

  // Recursion Mask: If the mini assistant bounds are provided, or fallback to standard bottom-right
  let recursionMask: BoundingBox | null = null;
  if (miniAssistantBounds) {
    recursionMask = miniAssistantBounds;
  }

  return {
    regions: [topTabBar, toolbar, projectExplorer, codeEditor, terminalLogcat, statusBar],
    recursionMask,
  };
}

/**
 * Masks out the floating mini assistant rectangle on a canvas to prevent recursive capture.
 */
export function applyRecursionMask(
  ctx: CanvasRenderingContext2D,
  mask: BoundingBox | null
): boolean {
  if (!ctx || !mask || mask.width <= 0 || mask.height <= 0) {
    return false;
  }

  ctx.save();
  ctx.fillStyle = "#0E1017";
  ctx.fillRect(mask.x, mask.y, mask.width, mask.height);

  // Draw gentle border and marker indicating masked assistant area
  ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
  ctx.lineWidth = 1;
  ctx.strokeRect(mask.x, mask.y, mask.width, mask.height);

  ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
  ctx.font = "10px sans-serif";
  ctx.fillText("Codexa Mini Assistant (Masked)", mask.x + 8, mask.y + 16);
  ctx.restore();

  return true;
}

/**
 * Extracts a functional region from an HTMLVideoElement or Canvas into a sub-canvas.
 */
export function cropRegion(
  source: CanvasImageSource,
  bounds: BoundingBox,
  targetCanvas?: HTMLCanvasElement
): HTMLCanvasElement {
  const canvas = targetCanvas || document.createElement("canvas");
  canvas.width = Math.max(1, bounds.width);
  canvas.height = Math.max(1, bounds.height);

  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  ctx.drawImage(
    source,
    bounds.x,
    bounds.y,
    bounds.width,
    bounds.height,
    0,
    0,
    bounds.width,
    bounds.height
  );

  return canvas;
}

export type ComparisonMode = 'side' | 'slider';

export function comparisonCanvas(
  mode: ComparisonMode,
  width: number,
  height: number,
  beforeRatio: number,
  afterRatio: number,
  gap: number,
) {
  if (mode === 'side') {
    // Give both original photos the same rendered height.
    const imageHeight = Math.min(height, Math.max(0, width - gap) / (beforeRatio + afterRatio));
    const beforeWidth = imageHeight * beforeRatio;
    const afterWidth = imageHeight * afterRatio;
    return { width: beforeWidth + gap + afterWidth, height: imageHeight, beforeWidth, afterWidth };
  }
  // Matching photos fill the canvas. For mixed aspects, share the available padding.
  const ratio = Math.sqrt(beforeRatio * afterRatio);
  const canvasHeight = Math.min(height, width / ratio);
  const canvasWidth = canvasHeight * ratio;
  return {
    width: canvasWidth,
    height: canvasHeight,
    beforeWidth: canvasWidth,
    afterWidth: canvasWidth,
  };
}

export function dividerCoordinates(width: number, position: number, handleSize: number) {
  const edge = Math.min(width, Math.max(0, (width * position) / 100));
  const halfHandle = Math.min(width, handleSize) / 2;
  const handleCenter = Math.min(width - halfHandle, Math.max(halfHandle, edge));
  return { edge, line: Math.min(Math.max(0, width - 2), Math.max(0, edge - 1)), handleCenter };
}

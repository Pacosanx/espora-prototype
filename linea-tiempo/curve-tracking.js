 
export function columnCenters(pixels, width, height) {
  const centers = new Float64Array(width).fill(NaN);
  for (let x = 0; x < width; x++) {
    let weight = 0, total = 0;
    for (let y = 0; y < height; y++) {
      const alpha = pixels[(y * width + x) * 4 + 3];
      weight += alpha;
      total += (y + .5) * alpha;
    }
    if (weight) centers[x] = total / weight;
  }
  return centers;
}

 
export function sampleCenter(centers, x, maxGap) {
  if (!Number.isFinite(x) || x < 0 || x > centers.length) return null;
  const at = Math.max(0, Math.min(centers.length - 1, x - .5));
  let left = Math.floor(at), right = Math.ceil(at);
  while (left >= 0 && !Number.isFinite(centers[left]) && at - left <= maxGap) left--;
  while (right < centers.length && !Number.isFinite(centers[right]) && right - at <= maxGap) right++;
  const hasLeft = left >= 0 && Number.isFinite(centers[left]);
  const hasRight = right < centers.length && Number.isFinite(centers[right]);
  if (hasLeft && hasRight && right - left <= maxGap)
    return left === right ? centers[left] : centers[left] + (centers[right] - centers[left]) * (at - left) / (right - left);
   
  if (!hasLeft && at <= 1 && hasRight && right - at <= maxGap) return centers[right];
  if (!hasRight && at >= centers.length - 2 && hasLeft && at - left <= maxGap) return centers[left];
  return null;
}

const profiles = new Map();
export function curveY(img, x) {
  if (!img.complete || !img.naturalWidth) return null;
  if (!profiles.has(img.src)) {
    const style = getComputedStyle(img);
    const width = parseFloat(style.width), height = parseFloat(style.height);
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(width * 4);
    canvas.height = Math.ceil(height * 4);
    const context = canvas.getContext('2d', {willReadFrequently: true});
    context.drawImage(img, 0, 0, canvas.width, canvas.height);
    profiles.set(img.src, {
      centers: columnCenters(context.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height),
      sx: canvas.width / width, sy: canvas.height / height
    });
  }
  const {centers, sx, sy} = profiles.get(img.src);
  const y = sampleCenter(centers, x * sx, 8 * sx);
  return y === null ? null : y / sy;
}

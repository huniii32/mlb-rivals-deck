// The club illustrations share a teal matte. Remove only matte connected to the
// outside, preserving similar dark colors enclosed by a player's silhouette.
const masks = new Map<string, string>();

function silhouette(img: HTMLImageElement) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.min(320, img.naturalWidth);
  canvas.height = Math.round(canvas.width * img.naturalHeight / img.naturalWidth);
  const context = canvas.getContext("2d");
  if (!context) return;
  const {width, height} = canvas;
  context.drawImage(img, 0, 0, width, height);
  const pixels = context.getImageData(0, 0, width, height);
  const p = pixels.data;
  const queue = new Int32Array(width * height);
  const visited = new Uint8Array(queue.length);
  let head = 0, tail = 0;
  function visit(i: number) {
    if (visited[i]) return;
    visited[i] = 1;
    const k = i * 4;
    const [r, g, b] = [p[k], p[k+1], p[k+2]];
    if (r < 60 && g < 102 && b < 115 && g-r > 16 && b-r > 24 && Math.abs(b-g) < 42) {
      p[k+3] = 0;
      queue[tail++] = i;
    }
  }
  for (let x=0; x<width; x++) { visit(x); visit((height-1)*width+x); }
  for (let y=0; y<height; y++) { visit(y*width); visit(y*width+width-1); }
  while (head < tail) {
    const i = queue[head++];
    if (i%width > 0) visit(i-1);
    if (i%width < width-1) visit(i+1);
    if (i >= width) visit(i-width);
    if (i < queue.length-width) visit(i+width);
  }
  // A new art style can fall back to the complete source illustration.
  if (tail < queue.length * .10 || tail > queue.length * .96) return;
  for (let k=0; k<p.length; k+=4) p[k] = p[k+1] = p[k+2] = 255;
  context.putImageData(pixels, 0, 0);
  return 'url("' + canvas.toDataURL() + '")';
}

export function applyHofMask(img: HTMLImageElement) {
  const url = img.currentSrc;
  if (!url || new URL(url).origin !== location.origin) return;
  let mask = masks.get(url);
  if (!mask) {
    mask = silhouette(img);
    if (!mask) return;
    masks.set(url, mask);
  }
  img.style.maskImage = mask;
}

/** SVG grafiğini 2x çözünürlükte PNG olarak indirir */
export async function svgToPng(id: string, fileName: string) {
  const svg = document.getElementById(id) as SVGSVGElement | null;
  if (!svg) return;
  const vb = svg.viewBox.baseVal, scale = 2;
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(vb.width)); clone.setAttribute('height', String(vb.height));
  const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(clone));
  const img = new Image();
  await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
  const c = document.createElement('canvas'); c.width = vb.width * scale; c.height = vb.height * scale;
  const ctx = c.getContext('2d')!; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = fileName; a.click();
}

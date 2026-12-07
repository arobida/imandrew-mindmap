/**
 * Show a horizontal sprite strip of `--n` equal cells as a CSS background on `el`, sized to one cell
 * once the strip loads. Background sprites have no content to stretch the box, so every engine
 * (Safari included) crops to exactly one frame; style.css picks the cell from `--f`.
 */
export function loadSheet(el: HTMLElement, url: string, onError: () => void) {
  const n = Number(el.style.getPropertyValue("--n")) || 1;
  const im = new Image();
  im.onload = () => {
    el.style.aspectRatio = `${im.naturalWidth / n} / ${im.naturalHeight}`;
    el.style.backgroundImage = `url("${url}")`;
  };
  im.onerror = onError;
  im.src = url;
}

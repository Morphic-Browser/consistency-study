// Consistency study, reference technique C3: canvas noise in JavaScript. MIT licence.
// Runs as an init script before any page code. Pixel reads are wrapped: getImageData returns the real pixels with a few
// colour channels nudged by one at random positions, and toDataURL encodes a copy of the canvas that was nudged the same
// way. The nudges are drawn fresh on every call, as in the general technique of per-read noise.
(() => {
  const nudge = (data) => {
    const n = Math.max(1, Math.floor(data.length / 4 / 500));
    for (let k = 0; k < n; k++) {
      const i = Math.floor(Math.random() * (data.length / 4)) * 4 + Math.floor(Math.random() * 3);
      data[i] = data[i] < 255 ? data[i] + 1 : data[i] - 1;
    }
  };
  const getImageData = CanvasRenderingContext2D.prototype.getImageData;
  CanvasRenderingContext2D.prototype.getImageData = function (...args) {
    const img = getImageData.apply(this, args);
    nudge(img.data);
    return img;
  };
  const toDataURL = HTMLCanvasElement.prototype.toDataURL;
  HTMLCanvasElement.prototype.toDataURL = function (...args) {
    if (!this.width || !this.height) return toDataURL.apply(this, args);
    const copy = document.createElement('canvas');
    copy.width = this.width; copy.height = this.height;
    const ctx = copy.getContext('2d');
    ctx.drawImage(this, 0, 0);
    const img = getImageData.call(ctx, 0, 0, copy.width, copy.height);
    nudge(img.data);
    ctx.putImageData(img, 0, 0);
    return toDataURL.apply(copy, args);
  };
})();

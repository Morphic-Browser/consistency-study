// Consistency study, reference technique C2c: replaced getters in the main window only. MIT licence.
// The same change as C2a, applied only when the script runs in the top-level window: frames keep the browser's own
// values. This is the variant of an override that is injected into the page but not into the frames it creates.
(() => {
  if (window.top !== window) return;
  const getter = (proto, name, value) => {
    const d = Object.getOwnPropertyDescriptor(proto, name);
    if (!d) return;
    Object.defineProperty(proto, name, { get: function () { return value; }, set: d.set, enumerable: d.enumerable, configurable: true });
  };
  getter(Navigator.prototype, 'hardwareConcurrency', 6);
  getter(Screen.prototype, 'width', 3840);
  getter(Screen.prototype, 'height', 2160);
  const resolved = Intl.DateTimeFormat.prototype.resolvedOptions;
  Intl.DateTimeFormat.prototype.resolvedOptions = function () { return Object.assign(resolved.call(this), { timeZone: 'Europe/Berlin' }); };
})();

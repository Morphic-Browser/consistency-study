// Consistency study, reference technique C2a: replaced getters. MIT licence.
// Runs as an init script before any page code, in every frame it is injected into. It redefines a few values on the
// prototypes with plain JavaScript getters: the number of logical cores, the screen size and the time zone name that
// Intl reports. The clock itself (Date offsets) is left alone, as a partial time zone change would leave it.
(() => {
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

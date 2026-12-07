// Consistency study, reference technique C2b: Proxy wrappers. MIT licence.
// Runs as an init script before any page code, in every frame it is injected into. Instead of new getter functions it
// wraps the browser's own getters and methods in a Proxy whose apply trap returns the new value, so the property keeps
// its original descriptor shape and the wrapped function object is still the original underneath.
(() => {
  const wrapGetter = (proto, name, value) => {
    const d = Object.getOwnPropertyDescriptor(proto, name);
    if (!d || !d.get) return;
    d.get = new Proxy(d.get, { apply: () => value });
    Object.defineProperty(proto, name, d);
  };
  wrapGetter(Navigator.prototype, 'hardwareConcurrency', 6);
  wrapGetter(Screen.prototype, 'width', 3840);
  wrapGetter(Screen.prototype, 'height', 2160);
  const proto = Intl.DateTimeFormat.prototype;
  proto.resolvedOptions = new Proxy(proto.resolvedOptions, {
    apply: (target, self, args) => Object.assign(Reflect.apply(target, self, args), { timeZone: 'Europe/Berlin' }),
  });
})();

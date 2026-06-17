// Patch window, globalThis, and self to ensure no getter-only fetch write exceptions are raised in iframe sandboxes.
// Redefining 'fetch' as a direct, plain, writable property prevents any throw exceptions on assignment by third-party libraries or sandboxes.

const getGlobalTargets = (): any[] => {
  const targets: any[] = [];
  
  if (typeof window !== 'undefined') {
    targets.push(window);
    if (window.constructor && window.constructor.prototype) {
      targets.push(window.constructor.prototype);
    }
    const proto = Object.getPrototypeOf(window);
    if (proto) {
      targets.push(proto);
    }
  }
  
  if (typeof globalThis !== 'undefined') {
    targets.push(globalThis);
    const proto = Object.getPrototypeOf(globalThis);
    if (proto) {
      targets.push(proto);
    }
  }
  
  if (typeof self !== 'undefined') {
    targets.push(self);
    if (self.constructor && self.constructor.prototype) {
      targets.push(self.constructor.prototype);
    }
    const proto = Object.getPrototypeOf(self);
    if (proto) {
      targets.push(proto);
    }
  }

  if (typeof Window !== 'undefined' && Window.prototype) {
    targets.push(Window.prototype);
  }

  // De-duplicate targets
  return Array.from(new Set(targets)).filter(Boolean);
};

try {
  const uniqueTargets = getGlobalTargets();

  // Find original fetch
  let originalFetch: any = null;
  for (const target of uniqueTargets) {
    try {
      if (target && typeof target.fetch === 'function') {
        originalFetch = target.fetch;
        break;
      }
    } catch (e) {}
  }

  if (!originalFetch && typeof fetch === 'function') {
    originalFetch = fetch;
  }

  if (originalFetch) {
    const interceptedFetch = function(this: any, input: any, init: any) {
      let url = "";
      if (typeof input === 'string') {
        url = input;
      } else if (input instanceof URL) {
        url = input.toString();
      } else if (input && typeof input === 'object' && 'url' in input) {
        url = (input as any).url;
      }

      if (url.startsWith('/api/') || (url.startsWith(window.location.origin) && url.includes('/api/'))) {
        let apiPart = url;
        if (url.startsWith(window.location.origin)) {
          apiPart = url.substring(window.location.origin.length);
        }

        if (apiPart.startsWith('/api/')) {
          const backendUrl = localStorage.getItem('lola_backend_url');
          if (backendUrl) {
            const base = backendUrl.replace(/\/+$/, '');
            url = `${base}${apiPart}`;
            
            if (typeof input === 'string') {
              input = url;
            } else if (input instanceof URL) {
              input = new URL(url);
            } else if (input && typeof input === 'object') {
              // Create a Request object pointing to the new URL
              try {
                input = new Request(url, input as any);
              } catch (e) {
                // Return string if constructor fails or is not found
                input = url;
              }
            }
          }
        }
      }
      return originalFetch.apply(this, [input, init]);
    };

    // We redefine fetch directly as a plain writable value property.
    // This removes the getter/setter behavior entirely, making assignments like 'window.fetch = ...' work perfectly.
    for (const target of uniqueTargets) {
      try {
        const descriptor = Object.getOwnPropertyDescriptor(target, 'fetch');
        if (!descriptor || descriptor.configurable !== false) {
          Object.defineProperty(target, 'fetch', {
            value: interceptedFetch,
            writable: true,
            configurable: true,
            enumerable: true,
          });
        }
      } catch (err) {
        // Suppress and continue with others
      }
    }
  }
} catch (globalErr) {
  // Silent fallback
}

export {};

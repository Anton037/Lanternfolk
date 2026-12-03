// Share downloads and decodes across samplers while allowing failed loads to be retried.
export function createSampleBank(url) {
  let bytesPromise;
  const decodedByContext = new WeakMap();

  function preload() {
    if (!bytesPromise && typeof fetch === "function") {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 20000);
      bytesPromise = fetch(url, { signal: controller.signal })
        .then((response) => {
          if (!response.ok) throw new Error(`Audio bank unavailable: ${url}`);
          return response.arrayBuffer();
        })
        .catch(() => {
          bytesPromise = null;
          return null;
        })
        .finally(() => clearTimeout(timeout));
    }
    return bytesPromise;
  }

  function decode(context) {
    let decoded = decodedByContext.get(context);
    if (decoded) return decoded;
    const source = preload();
    decoded = Promise.resolve(source)
      .then((bytes) => (bytes ? context.decodeAudioData(bytes.slice(0)) : null))
      .catch(() => {
        if (bytesPromise === source) bytesPromise = null;
        return null;
      })
      .then((buffer) => {
        if (!buffer) decodedByContext.delete(context);
        return buffer;
      });
    decodedByContext.set(context, decoded);
    return decoded;
  }

  return { preload, decode };
}

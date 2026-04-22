(() => {
  const el = document.getElementById("status");
  const set = (text) => {
    if (el) el.textContent = text;
  };

  const updateOnlineStatus = () => {
    set(navigator.onLine ? "Online" : "Offline");
  };

  window.addEventListener("online", updateOnlineStatus);
  window.addEventListener("offline", updateOnlineStatus);
  updateOnlineStatus();

  if (!("serviceWorker" in navigator)) return;

  window.addEventListener("load", async () => {
    try {
      // Keep filename consistent with your existing structure.
      const reg = await navigator.serviceWorker.register("./service-worker.js", { scope: "./" });
      set(`Service worker ready (scope: ${reg.scope}) • ${navigator.onLine ? "Online" : "Offline"}`);
    } catch (err) {
      set("Service worker failed to register");
      // Avoid noisy console output in production by default; surface details only when needed.
      // eslint-disable-next-line no-console
      console.warn(err);
    }
  });
})();

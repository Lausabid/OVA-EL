import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";

createRoot(document.getElementById("root")!).render(<App />);

// Service worker (network-first para navegación; ver public/sw.js)
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./sw.js", { updateViaCache: "none" })
      .then((reg) => {
        reg.addEventListener("updatefound", () => {
          const nw = reg.installing;
          nw?.addEventListener("statechange", () => {
            if (nw.state === "installed" && navigator.serviceWorker.controller) {
              // Nueva versión lista: se activará sola (skipWaiting) y la página se recarga una vez
            }
          });
        });
      })
      .catch(() => {
        /* sin soporte offline en este contexto */
      });
    let reloaded = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (reloaded) return;
      reloaded = true;
      // si ya existía un controlador, hubo actualización: recargar para no mostrar versión antigua
      if (sessionStorage.getItem("sinu-sw-ready")) window.location.reload();
      sessionStorage.setItem("sinu-sw-ready", "1");
    });
    if (navigator.serviceWorker.controller) sessionStorage.setItem("sinu-sw-ready", "1");
  });
}

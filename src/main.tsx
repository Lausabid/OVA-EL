import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { initOffline } from "./core/offline";

createRoot(document.getElementById("root")!).render(<App />);

initOffline();

// Service worker: guarda la aplicación para usarla sin internet (ver public/sw.js).
// Una versión nueva se descarga en segundo plano y se usa en la siguiente apertura:
// nunca se recarga la página en medio de una actividad.
if ("serviceWorker" in navigator && import.meta.env.PROD && location.protocol !== "file:") {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).catch(() => {
      /* sin soporte offline en este contexto */
    });
  });
}

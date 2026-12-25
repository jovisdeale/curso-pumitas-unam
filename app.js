// Registra la app y guarda el permiso de instalar para usarlo en instalar.html
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(err => console.warn("Sin modo app:", err));

window.pumitasInstalar = null;
addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  window.pumitasInstalar = e;
  dispatchEvent(new Event("pumitas-instalable"));
});

// Dentro de la app ya instalada no se muestran los enlaces para instalar
if (matchMedia("(display-mode: standalone)").matches || navigator.standalone) {
  document.querySelectorAll("[data-instalar]").forEach(n => n.hidden = true);
}
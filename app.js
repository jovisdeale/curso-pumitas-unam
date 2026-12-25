// Permite instalar el sitio como app en el celular
(() => {
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(err => console.warn("Sin modo app:", err));

  // El aviso de instalar solo aparece en la portada, el inicio de sesión y el curso
  if (!/curso|login|index|\/$/.test(location.pathname)) return;
  const instalada = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  let descartado = false;
  try { descartado = localStorage.getItem("pumitas_sin_instalar") === "1"; } catch {}
  if (instalada || descartado) return;

  let barra;
  function mostrar(texto, alInstalar) {
    barra?.remove();
    barra = document.createElement("div");
    barra.style.cssText = "position:fixed;left:12px;right:12px;bottom:12px;max-width:440px;margin:0 auto;z-index:20;display:flex;align-items:center;gap:10px;background:#0f3d68;color:#fff;border:2px solid #c59b27;border-radius:16px;padding:12px 14px;font:600 14px/1.4 -apple-system,'Segoe UI',sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.35)";
    const t = document.createElement("span");
    t.textContent = texto; t.style.flex = "1";
    barra.append(t);
    const boton = (etiqueta, estilo, accion) => {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = etiqueta; b.onclick = accion;
      b.style.cssText = `font:inherit;cursor:pointer;border:0;border-radius:999px;padding:8px 14px;width:auto;margin:0;${estilo}`;
      barra.append(b);
    };
    if (alInstalar) boton("Instalar", "background:#c59b27;color:#1d1d1f", alInstalar);
    boton("Ahora no", "background:transparent;color:#fff", () => {
      barra.remove();
      try { localStorage.setItem("pumitas_sin_instalar", "1"); } catch {}
    });
    document.body.append(barra);
  }

  // Android y computadora
  addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    mostrar("Instala Pumitas como app", async () => { e.prompt(); await e.userChoice; barra.remove(); });
  });
  addEventListener("appinstalled", () => barra?.remove());
  // iPhone no ofrece botón: se explica cómo hacerlo
  if (/iphone|ipad|ipod/i.test(navigator.userAgent)) mostrar("Para instalar: toca Compartir y luego «Agregar a inicio».");
})();
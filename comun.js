// Funciones que comparten el muro y los mensajes
export function el(etiqueta, clase = "", texto) {
  const n = document.createElement(etiqueta);
  if (clase) n.className = clase;
  if (texto !== undefined) n.textContent = texto;
  return n;
}
export function foto(usuario) {
  const img = el("img", "avatar");
  img.alt = "";
  const inicial = (usuario?.nombre || "?").trim().charAt(0).toUpperCase().replace(/[<&]/g, "?");
  img.src = usuario?.fotoURL || "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="#0f3d68"/><text x="20" y="27" font-family="sans-serif" font-size="19" font-weight="700" fill="#fff" text-anchor="middle">${inicial}</text></svg>`);
  return img;
}
export function hace(marca) {
  const d = marca?.toDate?.();
  if (!d) return "ahora";
  const s = Math.max(0, (Date.now() - d.getTime()) / 1000);
  if (s < 60) return "ahora";
  if (s < 3600) return `${Math.floor(s / 60)} min`;
  if (s < 86400) return `${Math.floor(s / 3600)} h`;
  if (s < 604800) return `${Math.floor(s / 86400)} d`;
  return d.toLocaleDateString("es-MX", { day: "numeric", month: "short" });
}
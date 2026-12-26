// Insignias que solo el administrador puede poner (campo "insignia" en usuarios)
const COLORES = { ADM: "#16a34a", GP: "#dc2626" };
export const insigniaDe = (u) => (COLORES[u?.insignia] ? u.insignia : "");

export function crearInsignia(u) {
  const s = document.createElement("span");
  s.textContent = u.insignia;
  s.title = u.insignia === "ADM" ? "Administrador" : "Profesor";
  s.style.cssText = `display:inline-block;flex-shrink:0;background:${COLORES[u.insignia]};color:#fff;border-radius:4px;padding:1px 5px;font-size:11px;font-weight:800;line-height:1.5`;
  return s;
}

// Escribe "ASP · 1041 Elo", o la insignia de color en lugar del título
export function pintarTitulo(nodo, u, titulo, resto = "") {
  if (insigniaDe(u)) nodo.replaceChildren(crearInsignia(u), resto);
  else nodo.textContent = titulo + resto;
}
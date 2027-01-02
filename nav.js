// Barra inferior y tema, iguales en todas las páginas
import { auth, db } from "./firebase-config.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { collection, doc, onSnapshot, query, where, orderBy, limit }
  from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

try { document.body.classList.toggle("dark-mode", localStorage.getItem("pumitas_theme") === "dark"); } catch {}

const PAGINAS = [
  ["curso.html", "Inicio", '<path d="M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'],
  ["competitivo.html", "Competir", '<path d="M13 2 4 14h6l-1 8 9-12h-6z"/>'],
  ["muro.html", "Muro", '<path d="M4 4h16v16H4z" style="display:none"/><rect x="3" y="3" width="18" height="18" rx="5"/><path d="M8 9h8M8 13h8M8 17h4"/>'],
  ["mensajes.html", "Mensajes", '<path d="M21 4 3 10.5l7 2.5 2.5 7zM10 13l5-4"/>'],
  ["perfil.html", "Perfil", ""]
];
const actual = location.pathname.split("/").pop().replace(/\.html$/, "").replace("grupos", "mensajes").replace(/^(practica|ranking)$/, "competitivo");
const COMPETIR = [["competitivo", "Jugar"], ["practica", "Practicar"], ["ranking", "Ranking"]];
const pagina = location.pathname.split("/").pop().replace(/\.html$/, "");
if (COMPETIR.some(([p]) => p === pagina)) {
  const cabeza = document.createElement("header");
  cabeza.id = "pestanas";
  cabeza.innerHTML = `<h1>Competir</h1><div class="seg">${COMPETIR.map(([p, t]) =>
    `<a href="${p}.html"${p === pagina ? ' aria-current="page"' : ""}>${t}</a>`).join("")}</div>`;
  document.body.prepend(cabeza);
}

const barra = document.createElement("nav");
barra.id = "barraPumitas";
barra.setAttribute("aria-label", "Principal");
for (const [href, nombre, dibujo] of PAGINAS) {
  const a = document.createElement("a");
  a.href = href;
  a.setAttribute("aria-label", nombre);
  a.title = nombre;
  if (href.startsWith(actual + ".")) a.setAttribute("aria-current", "page");
  a.innerHTML = dibujo ? `<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true">${dibujo}</svg>`
    : '<img alt="" src="icono-192.png" width="30" height="30">';
  // El nombre solo se ve en computadora, donde el menú va a la izquierda
  const etiqueta = document.createElement("span");
  etiqueta.className = "etq";
  etiqueta.textContent = nombre;
  a.append(etiqueta);
  barra.append(a);
}
document.body.append(barra);
if (!getComputedStyle(barra).getPropertyValue("position").includes("fixed")) {
  console.warn("Falta el tema.css nuevo: súbelo junto a esta página.");
  barra.style.cssText = "position:fixed;left:0;right:0;bottom:0;z-index:50;display:flex;justify-content:space-around;padding:10px;background:#fff;color:#1d1d1f";
  barra.querySelectorAll("a").forEach(a => a.style.color = "#1d1d1f");
}
document.body.classList.add("con-barra");

function punto(pagina, hay) {
  const a = barra.querySelector(`a[href="${pagina}"]`);
  a.querySelector(".punto")?.remove();
  if (hay) a.insertAdjacentHTML("beforeend", '<span class="punto"></span>');
}

// Hasta dónde se ha leído cada conversación
export const leidoHasta = (uid) => { try { return Number(localStorage.getItem(`pumitas_leido_${uid}`)) || 0; } catch { return 0; } };

let cortes = [];
onAuthStateChanged(auth, (user) => {
  cortes.forEach(c => c()); cortes = [];
  if (!user) return;
  const yo = user.uid;
  const chats = new Map(), sinLeer = new Set();
  let amigos = [], aceptados = [];
  const fallo = (e) => console.warn("Aviso de la barra:", e.code || e);

  function escucharChats() {
    for (const uid of new Set([...amigos, ...aceptados])) {
      if (chats.has(uid) || chats.size >= 30) continue;
      const q = query(collection(db, "chats", [yo, uid].sort().join("_"), "mensajes"), orderBy("creadoEn", "desc"), limit(1));
      chats.set(uid, onSnapshot(q, (s) => {
        const m = s.docs[0]?.data();
        const nuevo = m && m.autorUid !== yo && (m.creadoEn?.toMillis?.() || 0) > leidoHasta(uid);
        sinLeer[nuevo ? "add" : "delete"](uid);
        punto("mensajes.html", sinLeer.size > 0);
      }, fallo));
      cortes.push(chats.get(uid));
    }
  }

  cortes.push(onSnapshot(doc(db, "usuarios", yo), (s) => {
    const datos = s.data() || {};
    if (datos.fotoURL) barra.querySelector("img").src = datos.fotoURL;
    amigos = datos.amigos || [];
    escucharChats();
  }, fallo));

  const solicitudes = collection(db, "solicitudesAmistad");
  cortes.push(onSnapshot(query(solicitudes, where("paraUid", "==", yo), where("estado", "==", "pendiente")),
    (s) => punto("perfil.html", s.size > 0), fallo));
  // Amistades aceptadas que aún no estén en la lista propia
  cortes.push(onSnapshot(query(solicitudes, where("deUid", "==", yo), where("estado", "==", "aceptada")),
    (s) => { aceptados = s.docs.map(d => d.data().paraUid); escucharChats(); }, fallo));
});
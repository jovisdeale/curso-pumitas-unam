// Publicaciones estilo X: las usan el muro y el perfil
import { db } from "./firebase-config.js";
import { collection, doc, getDoc, getDocs, addDoc, setDoc, updateDoc, deleteDoc, query, orderBy, limit,
  arrayUnion, arrayRemove, serverTimestamp, getCountFromServer }
  from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { el, foto, hace } from "./comun.js";
import { insigniaDe, crearInsignia } from "./insignia.js";

document.head.append(el("style", "", `
.pub { display:flex; gap:12px; padding:12px 16px; border-bottom:1px solid var(--linea); color:var(--text); text-align:left; }
.pub .avatar, .respuesta .avatar { width:40px; height:40px; border-radius:50%; object-fit:cover; flex-shrink:0; display:block; }
.pub .contenido { flex:1; min-width:0; }
.pub button { font:inherit; background:none; border:0; color:inherit; cursor:pointer; padding:0; }
.pub a { color:inherit; text-decoration:none; }
.pub .quien { display:flex; gap:6px; align-items:center; }
.pub .quien a { font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.pub .fecha { color:var(--muted); font-size:14px; white-space:nowrap; }
.pub .menu { margin-left:auto; position:relative; }
.pub .menu > button { color:var(--muted); padding:0 4px; font-size:18px; line-height:1; }
.pub .menu div { position:absolute; right:0; top:22px; z-index:5; background:var(--card); border:1px solid var(--linea); border-radius:14px; box-shadow:0 8px 24px rgba(0,0,0,.2); white-space:nowrap; }
.pub .menu div button { display:block; width:100%; text-align:left; padding:11px 18px; font-weight:600; }
.pub .marca { color:var(--muted); font-size:13px; font-weight:700; margin-bottom:2px; }
.pub .texto { white-space:pre-wrap; overflow-wrap:anywhere; margin-top:2px; }
.pub .imagen { display:block; max-width:100%; max-height:480px; border-radius:16px; border:1px solid var(--linea); margin-top:10px; }
.pub .acciones { display:flex; justify-content:space-between; align-items:center; margin-top:10px; gap:12px; }
.pub .grupo { display:flex; justify-content:space-between; flex:1; max-width:290px; }
.pub .grupo.fin { flex:0; gap:20px; }
.pub .acciones button { display:flex; align-items:center; gap:6px; min-height:28px; min-width:28px; color:var(--muted); font-size:13px; }
.pub .acciones svg, .pub .adjuntar svg { width:20px; height:20px; fill:none; stroke:currentColor; stroke-width:1.7; stroke-linecap:round; stroke-linejoin:round; }
.pub .acciones .gusta { color:#f91880; } .pub .acciones .gusta svg { fill:currentColor; }
.pub .acciones .repost { color:#00ba7c; }
.pub .acciones .guardado { color:#1d9bf0; } .pub .acciones .guardado svg { fill:currentColor; }
.respuestas { margin-top:10px; }
.respuesta { display:flex; gap:10px; padding:10px 0; border-top:1px solid var(--linea); font-size:14px; }
.respuesta .avatar { width:32px; height:32px; }
.respuesta .imagen { max-height:260px; }
.respuestas form { display:flex; flex-wrap:wrap; gap:8px; align-items:center; padding-top:8px; }
.respuestas input[type=text] { flex:1; min-width:0; background:var(--hover); color:var(--text); border:0; border-radius:999px; padding:9px 14px; font-size:16px; }
.pub .adjuntar { cursor:pointer; color:var(--titulo); display:flex; }
.pub .enviar { background:var(--azul); color:#fff; border-radius:999px; padding:8px 16px; font-weight:700; }
.previa-resp { flex-basis:100%; position:relative; width:max-content; flex-grow:0; }
.previa-resp img { max-height:140px; border-radius:12px; display:block; }
.pub .previa-resp button { position:absolute; top:4px; right:4px; width:26px; height:26px; border-radius:50%; background:rgba(0,0,0,.65); color:#fff; }
.sin-nada { text-align:center; padding:36px 20px; color:var(--muted); font-size:14px; }
`));

const DIBUJOS = {
  responder: '<path d="M12 4a8 7.6 0 1 1-3.4 14.5L4 20l1.6-4A7.6 7.6 0 0 1 12 4z"/>',
  repost: '<path d="M7 18V6M3.5 9.5 7 6l3.500 3.500M7 18h7M17 6v12M13.500 14.500 17 18l3.500-3.500M17 6h-7"/>',
  gusta: '<path d="M12 20s-8-4.9-8-11a4.500 4.500 0 0 1 8-2.800A4.500 4.500 0 0 1 20 9c0 6.100-8 11-8 11z"/>',
  guardar: '<path d="M6 4h12v17l-6-4.500L6 21z"/>',
  compartir: '<path d="M12 15V3M7.500 7.500 12 3l4.500 4.500M5 13v7h14v-7"/>',
  foto: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.500" cy="9.500" r="1.500"/><path d="m4 18 6-6 4 4 2-2 4 4"/>'
};
const dibujo = (tipo) => `<svg viewBox="0 0 24 24" aria-hidden="true">${DIBUJOS[tipo]}</svg>`;
// Solo se muestran imágenes guardadas dentro de la publicación, nunca enlaces externos
const segura = (s) => /^data:image\/(jpeg|gif);base64,/.test(s || "");

// Prepara una foto o GIF para guardarlo en la base de datos
export async function prepararImagen(archivo) {
  if (archivo.type === "image/gif") {
    if (archivo.size > 500 * 1024) throw new Error(`El GIF pesa ${Math.round(archivo.size / 1024)} KB; el máximo es 500 KB.`);
    return new Promise((ok, mal) => {
      const l = new FileReader();
      l.onload = () => ok(l.result);
      l.onerror = () => mal(new Error("No se pudo leer el GIF."));
      l.readAsDataURL(archivo);
    });
  }
  const url = URL.createObjectURL(archivo);
  const img = new Image();
  img.src = url;
  try { await img.decode(); }
  catch { throw new Error("No se pudo abrir esa imagen."); }
  finally { URL.revokeObjectURL(url); }
  // Se reduce hasta que quepa; al redibujarla se pierden datos como la ubicación
  for (let lado = 1080; lado >= 360; lado = Math.round(lado * .75)) {
    const k = Math.min(1, lado / Math.max(img.width, img.height));
    const lienzo = document.createElement("canvas");
    lienzo.width = Math.round(img.width * k); lienzo.height = Math.round(img.height * k);
    const c = lienzo.getContext("2d");
    c.fillStyle = "#fff"; c.fillRect(0, 0, lienzo.width, lienzo.height);
    c.drawImage(img, 0, 0, lienzo.width, lienzo.height);
    for (const calidad of [.8, .65, .5]) {
      const datos = lienzo.toDataURL("image/jpeg", calidad);
      if (datos.length <= 350000) return datos;
    }
  }
  throw new Error("La foto es demasiado grande.");
}

export async function crearPublicaciones(yo, alCambiar = () => {}) {
  const usuarios = new Map(), abiertas = new Set(), borradores = new Map(), conteos = new Map();
  let ocultos = [];
  try { ocultos = JSON.parse(localStorage.getItem("pumitas_ocultos") || "[]"); } catch {}
  const admin = await getDoc(doc(db, "admins", yo)).then(s => s.exists()).catch(() => false);
  const guardados = new Set(await getDocs(collection(db, "usuarios", yo, "guardados"))
    .then(s => s.docs.map(d => d.id)).catch(() => []));

  function persona(uid) {
    if (!usuarios.has(uid)) usuarios.set(uid, getDoc(doc(db, "usuarios", uid)).then(s => s.data() || { nombre: "Alumno" }).catch(() => ({ nombre: "Alumno" })));
    return usuarios.get(uid);
  }
  const fallo = (e) => { console.warn(e); alert("No se pudo completar. Revisa tu conexión."); };

  function enlacePerfil(uid, hijo, etiqueta) {
    const a = el("a");
    a.href = `perfil.html?uid=${encodeURIComponent(uid)}`;
    if (etiqueta) a.setAttribute("aria-label", etiqueta);
    a.append(hijo);
    return a;
  }

  function menu(opciones) {
    const caja = el("span", "menu"), b = el("button", "", "⋯"), lista = el("div");
    b.type = "button";
    b.setAttribute("aria-label", "Más opciones");
    lista.hidden = true;
    b.onclick = (e) => { e.stopPropagation(); lista.hidden = !lista.hidden; if (!lista.hidden) document.addEventListener("click", () => { lista.hidden = true; }, { once: true }); };
    for (const [texto, hacer] of opciones) {
      const o = el("button", "", texto);
      o.type = "button";
      o.onclick = () => Promise.resolve(hacer()).catch(fallo);
      lista.append(o);
    }
    caja.append(b, lista);
    return caja;
  }

  async function reportar(datos, autor) {
    const motivo = prompt("¿Por qué lo reportas?");
    if (!motivo?.trim()) return;
    await addDoc(collection(db, "reportes"), { uid: yo, tipo: "publicacion", ...datos, motivo: motivo.trim().slice(0, 300), creadoEn: serverTimestamp() });
    if (confirm(`Gracias, lo revisaremos. ¿Quieres dejar de ver a ${autor.nombre || "esta persona"}?`)) {
      ocultos.push(datos.autorUid);
      try { localStorage.setItem("pumitas_ocultos", JSON.stringify(ocultos)); } catch {}
      alCambiar();
    }
  }

  async function cargarRespuestas(p, caja, contador) {
    const s = await getDocs(query(collection(db, "publicaciones", p.id, "respuestas"), orderBy("creadoEn", "asc"), limit(50)));
    conteos.set(p.id, s.docs.length);
    contador.textContent = s.docs.length || "";
    const lista = el("div");
    for (const d of s.docs) {
      const r = d.data(), u = await persona(r.autorUid);
      if (ocultos.includes(r.autorUid)) continue;
      const linea = el("div", "respuesta"), cuerpo = el("div", "contenido"), quien = el("div", "quien");
      quien.append(enlacePerfil(r.autorUid, document.createTextNode(u.nombre || "Alumno")), ...(insigniaDe(u) ? [crearInsignia(u)] : []), el("span", "fecha", `· ${hace(r.creadoEn)}`));
      quien.append(menu(r.autorUid === yo || admin
        ? [["Borrar", async () => { if (confirm("¿Borrar respuesta?")) { await deleteDoc(d.ref); await cargarRespuestas(p, caja, contador); } }]]
        : [["Reportar", () => reportar({ postId: p.id, respuestaId: d.id, autorUid: r.autorUid, texto: r.texto || "" }, u)]]));
      cuerpo.append(quien);
      if (r.texto) cuerpo.append(el("p", "texto", r.texto));
      if (segura(r.imagen)) {
        const img = el("img", "imagen");
        img.src = r.imagen; img.alt = `Imagen de ${u.nombre || "un alumno"}`; img.loading = "lazy";
        cuerpo.append(img);
      }
      linea.append(enlacePerfil(r.autorUid, foto(u), `Perfil de ${u.nombre || "Alumno"}`), cuerpo);
      lista.append(linea);
    }

    const borrador = borradores.get(p.id) || { texto: "", imagen: "" };
    borradores.set(p.id, borrador);
    const form = el("form"), previa = el("div", "previa-resp"), mini = el("img"), quitar = el("button", "", "✕");
    const adjuntar = el("label", "adjuntar"), archivo = el("input"), campo = el("input"), enviar = el("button", "enviar", "Enviar");
    mini.alt = "Imagen elegida"; quitar.type = "button"; quitar.setAttribute("aria-label", "Quitar imagen");
    previa.append(mini, quitar);
    const verPrevia = () => { previa.hidden = !borrador.imagen; if (borrador.imagen) mini.src = borrador.imagen; };
    quitar.onclick = () => { borrador.imagen = ""; archivo.value = ""; verPrevia(); };
    adjuntar.innerHTML = dibujo("foto");
    adjuntar.title = "Foto o GIF";
    archivo.type = "file"; archivo.accept = "image/*"; archivo.hidden = true;
    archivo.onchange = async () => {
      if (!archivo.files[0]) return;
      enviar.disabled = true;
      try { borrador.imagen = await prepararImagen(archivo.files[0]); verPrevia(); }
      catch (e) { alert(e.message); }
      enviar.disabled = false;
    };
    adjuntar.append(archivo);
    campo.type = "text"; campo.maxLength = 300; campo.placeholder = "Tu respuesta"; campo.setAttribute("aria-label", "Tu respuesta");
    campo.value = borrador.texto;
    campo.oninput = () => { borrador.texto = campo.value; };
    enviar.type = "submit";
    form.append(previa, adjuntar, campo, enviar);
    verPrevia();
    form.onsubmit = async (e) => {
      e.preventDefault();
      const texto = campo.value.trim();
      if (!texto && !borrador.imagen) return;
      enviar.disabled = true;
      try {
        await addDoc(collection(db, "publicaciones", p.id, "respuestas"), { autorUid: yo, texto, imagen: borrador.imagen, creadoEn: serverTimestamp() });
        borradores.delete(p.id);
        await cargarRespuestas(p, caja, contador);
      } catch (err) { fallo(err); enviar.disabled = false; }
    };
    caja.replaceChildren(lista, form);
  }

  async function compartir(p, u) {
    const url = new URL(`muro.html?post=${encodeURIComponent(p.id)}`, location.href).href;
    try {
      if (navigator.share) await navigator.share({ title: "Pumitas UNAM", text: `Publicación de ${u.nombre || "un alumno"}`, url });
      else { await navigator.clipboard.writeText(url); alert("Enlace copiado."); }
    } catch (e) { if (e.name !== "AbortError") prompt("Copia el enlace:", url); }
  }

  // marcaDe: uid cuyo repost explica por qué aparece en su perfil
  async function tarjeta(p, { abierta = false, marcaDe } = {}) {
    const u = await persona(p.autorUid);
    if (abierta) abiertas.add(p.id);
    const art = el("article", "pub"), cuerpo = el("div", "contenido"), quien = el("div", "quien");
    if (marcaDe && p.autorUid !== marcaDe) cuerpo.append(el("p", "marca", marcaDe === yo ? "Reposteaste" : "Reposteó"));
    quien.append(enlacePerfil(p.autorUid, document.createTextNode(u.nombre || "Alumno")), ...(insigniaDe(u) ? [crearInsignia(u)] : []), el("span", "fecha", `· ${hace(p.creadoEn)}`));
    const opciones = [];
    if (p.autorUid === yo || admin) opciones.push(["Borrar publicación", async () => {
      if (!confirm("¿Borrar esta publicación?")) return;
      await deleteDoc(doc(db, "publicaciones", p.id));
      art.remove();
      alCambiar(p.id);
    }]);
    if (p.autorUid !== yo) opciones.push(["Reportar publicación", () => reportar({ postId: p.id, autorUid: p.autorUid, texto: p.texto || "" }, u)]);
    quien.append(menu(opciones));
    cuerpo.append(quien);
    if (p.texto) cuerpo.append(el("p", "texto", p.texto));
    if (segura(p.imagen)) {
      const img = el("img", "imagen");
      img.src = p.imagen; img.alt = `Imagen publicada por ${u.nombre || "un alumno"}`; img.loading = "lazy";
      cuerpo.append(img);
    }

    const respuestas = el("div", "respuestas");
    respuestas.hidden = !abiertas.has(p.id);
    function boton(tipo, etiqueta, clase) {
      const b = el("button", clase), n = el("span");
      b.type = "button"; b.title = etiqueta; b.setAttribute("aria-label", etiqueta);
      b.innerHTML = dibujo(tipo);
      b.append(n);
      return [b, n];
    }
    const [bResp, nResp] = boton("responder", "Responder");
    bResp.onclick = async () => {
      if (abiertas.has(p.id)) { abiertas.delete(p.id); respuestas.hidden = true; return; }
      abiertas.add(p.id); respuestas.hidden = false;
      await cargarRespuestas(p, respuestas, nResp).catch(fallo);
    };
    if (conteos.has(p.id)) nResp.textContent = conteos.get(p.id) || "";
    else getCountFromServer(collection(db, "publicaciones", p.id, "respuestas"))
      .then(s => { conteos.set(p.id, s.data().count); nResp.textContent = s.data().count || ""; }).catch(() => {});

    // Repost y me gusta: se pintan al momento y se guardan después
    function alternar(campo, tipo, etiqueta, clase) {
      const [b, n] = boton(tipo, etiqueta);
      const pintar = () => {
        const lista = p[campo] || [];
        b.classList.toggle(clase, lista.includes(yo));
        b.setAttribute("aria-pressed", lista.includes(yo));
        n.textContent = lista.length || "";
      };
      b.onclick = async () => {
        const antes = p[campo] || [], tenia = antes.includes(yo);
        p[campo] = tenia ? antes.filter(x => x !== yo) : [...antes, yo];
        pintar(); b.disabled = true;
        try { await updateDoc(doc(db, "publicaciones", p.id), { [campo]: tenia ? arrayRemove(yo) : arrayUnion(yo) }); }
        catch (e) { p[campo] = antes; pintar(); fallo(e); }
        b.disabled = false;
      };
      pintar();
      return b;
    }

    const [bGuardar] = boton("guardar", "Guardar");
    const pintarGuardado = () => { bGuardar.classList.toggle("guardado", guardados.has(p.id)); bGuardar.setAttribute("aria-pressed", guardados.has(p.id)); };
    bGuardar.onclick = async () => {
      const ref = doc(db, "usuarios", yo, "guardados", p.id);
      try {
        if (guardados.has(p.id)) { await deleteDoc(ref); guardados.delete(p.id); }
        else { await setDoc(ref, { creadoEn: serverTimestamp() }); guardados.add(p.id); }
        pintarGuardado();
      } catch (e) { fallo(e); }
    };
    pintarGuardado();
    const [bComp] = boton("compartir", "Compartir");
    bComp.onclick = () => compartir(p, u);

    const acciones = el("div", "acciones"), grupo = el("div", "grupo"), fin = el("div", "grupo fin");
    grupo.append(bResp, alternar("reposts", "repost", "Repostear", "repost"), alternar("likes", "gusta", "Me gusta", "gusta"));
    fin.append(bGuardar, bComp);
    acciones.append(grupo, fin);
    cuerpo.append(acciones, respuestas);
    if (abiertas.has(p.id)) cargarRespuestas(p, respuestas, nResp).catch(console.warn);
    art.append(enlacePerfil(p.autorUid, foto(u), `Perfil de ${u.nombre || "Alumno"}`), cuerpo);
    return art;
  }

  return { tarjeta, persona, oculto: (uid) => ocultos.includes(uid), idsGuardados: () => guardados };
}
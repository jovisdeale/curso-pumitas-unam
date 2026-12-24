// Errores guardados, reportes de preguntas y ligas semanales
import { collection, doc, addDoc, runTransaction, serverTimestamp }
  from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

export const DIVISIONES = ["Wood", "Bronce", "Plata", "Oro", "Diamante"];
export const PARA_SUBIR = 60;
export const PARA_NO_BAJAR = 15;

// Fecha AAAA-MM-DD en hora del centro de México
export const hoy = (d = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City" }).format(d);

export function lunesDe(d = new Date()) {
  const f = new Date(`${hoy(d)}T12:00:00Z`);
  f.setUTCDate(f.getUTCDate() - ((f.getUTCDay() + 6) % 7));
  return f.toISOString().slice(0, 10);
}

export function puntosSemana(u, semana) {
  const duelos = (u.historialPartidas || []).reduce((suma, p) => {
    const fecha = p.fecha?.toDate ? p.fecha.toDate() : new Date(p.fecha);
    if (Number.isNaN(fecha.getTime()) || lunesDe(fecha) !== semana) return suma;
    return suma + (p.resultado === "Victoria" ? 10 : p.resultado === "Empate" ? 5 : 2);
  }, 0);
  const retos = (u.diasReto || []).reduce((suma, r) =>
    lunesDe(new Date(`${r.fecha}T12:00:00Z`)) === semana ? suma + Number(r.aciertos || 0) : suma, 0);
  return duelos + retos;
}

// Al cambiar de semana sube o baja de división según los puntos de la anterior
export async function actualizarLiga(db, uid) {
  return runTransaction(db, async (tx) => {
    const ref = doc(db, "usuarios", uid);
    const u = (await tx.get(ref)).data() || {};
    const semana = lunesDe();
    let division = Number(u.liga?.division || 0);

    if (u.liga?.semana !== semana) {
      if (u.liga?.semana) {
        const puntos = puntosSemana(u, u.liga.semana);
        if (puntos >= PARA_SUBIR) division += 1;
        else if (puntos < PARA_NO_BAJAR) division -= 1;
        const semanas = Math.round((new Date(semana) - new Date(u.liga.semana)) / 604800000);
        division -= Math.max(0, semanas - 1);
      }
      division = Math.max(0, Math.min(DIVISIONES.length - 1, division));
      tx.update(ref, { liga: { semana, division } });
    }
    return { division, nombre: DIVISIONES[division], puntos: puntosSemana(u, semana) };
  });
}

// Guarda las falladas y quita las que ya contestaste bien (máximo 100)
export async function actualizarErrores(db, uid, nuevas = [], acertadas = []) {
  await runTransaction(db, async (tx) => {
    const ref = doc(db, "usuarios", uid);
    const u = (await tx.get(ref)).data() || {};
    const fuera = new Set([...acertadas, ...nuevas.map(e => e.q)]);
    const lista = (u.errores || []).filter(e => !fuera.has(e.q));
    const limpias = nuevas.map(e => ({
      q: e.q, opts: e.opts, ans: e.ans, materia: e.materia || "", explicacion: e.explicacion || ""
    }));
    tx.update(ref, { errores: [...limpias, ...lista].slice(0, 100) });
  });
}

export function botonReporte(db, uid, p) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "reportar";
  b.textContent = "Reportar pregunta";
  b.onclick = async () => {
    const motivo = prompt("¿Qué está mal en esta pregunta?");
    if (motivo === null) return;
    b.disabled = true;
    try {
      await addDoc(collection(db, "reportes"), {
        uid, motivo: motivo.slice(0, 300), pregunta: p.q, opciones: p.opts,
        marcadaCorrecta: p.opts[p.ans], materia: p.materia || "", creadoEn: serverTimestamp()
      });
      b.textContent = "Reporte enviado, ¡gracias!";
    } catch (err) {
      console.warn(err);
      b.disabled = false;
      b.textContent = "No se pudo enviar. Reintentar";
    }
  };
  return b;
}
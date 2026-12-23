// Guarda el Elo de duelos que terminaron cuando ya habías salido de la página
import { collection, doc, query, where, getDocs, runTransaction }
  from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

export async function liquidarPendientes(db, uid) {
  const retos = collection(db, "retos");
  const [a, b] = await Promise.all([
    getDocs(query(retos, where("retadorUid", "==", uid))),
    getDocs(query(retos, where("retadoUid", "==", uid)))
  ]);

  const pendiente = (r) => {
    const rivalUid = r.retadorUid === uid ? r.retadoUid : r.retadorUid;
    return rivalUid && !r.eloAplicado?.[uid] &&
      r.progreso?.[uid]?.terminado && r.progreso?.[rivalUid]?.terminado;
  };

  for (const d of [...a.docs, ...b.docs].filter(d => pendiente(d.data()))) {
    await runTransaction(db, async (tx) => {
      const retoRef = doc(db, "retos", d.id);
      const userRef = doc(db, "usuarios", uid);
      const reto = (await tx.get(retoRef)).data();
      const u = (await tx.get(userRef)).data();
      if (!reto || !u || !pendiente(reto)) return;

      const soyRetador = reto.retadorUid === uid;
      const rivalUid = soyRetador ? reto.retadoUid : reto.retadorUid;
      const mios = Number(reto.progreso[uid].puntos || 0);
      const suyos = Number(reto.progreso[rivalUid].puntos || 0);
      const resultado = mios > suyos ? 1 : mios < suyos ? 0 : 0.5;
      const antes = Number(u.eloGlobal ?? 1000);
      const rivalElo = Number((soyRetador ? reto.retadoElo : reto.retadorElo) ?? antes);
      const materia = String(reto.materia || "matematicas")
        .toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

      const nuevo = (base) => Math.max(100, base + Math.round(24 * (resultado - 1 / (1 + Math.pow(10, (rivalElo - base) / 400)))));
      const despues = nuevo(antes);
      const partida = {
        materia,
        rival: (soyRetador ? reto.retadoNombre : reto.retadorNombre) || "Rival",
        resultado: resultado === 1 ? "Victoria" : resultado === 0 ? "Derrota" : "Empate",
        deltaElo: despues - antes,
        fecha: new Date()
      };

      tx.update(userRef, {
        eloGlobal: despues,
        [`eloPorMateria.${materia}`]: nuevo(Number(u.eloPorMateria?.[materia] ?? 1000)),
        historialPartidas: [partida, ...(u.historialPartidas || [])].slice(0, 30),
        partidasJugadas: Number(u.partidasJugadas || 0) + 1
      });
      tx.update(retoRef, { estado: "finalizado", [`eloAplicado.${uid}`]: { antes, despues, delta: despues - antes } });
    });
  }
}
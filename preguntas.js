// Carga y selección de preguntas (simulacro y reto del día)
import { db } from "./firebase-config.js";
import { collection, getDocs } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

    // Correcciones hechas desde el panel de administrador
    export function idCorreccion(texto) {
      return `c_${hashSeed(texto).toString(36)}_${texto.length}`;
    }

    let correccionesCache = null;
    function cargarCorrecciones() {
      correccionesCache ??= getDocs(collection(db, "correcciones"))
        .then(s => new Map(s.docs.map(d => [d.data().original, d.data()])))
        .catch(err => { console.warn("Sin correcciones:", err); correccionesCache = null; return new Map(); });
      return correccionesCache;
    }

    function aplicarCorrecciones(lista, mapa) {
      return lista.flatMap(p => {
        const c = mapa.get(p.q);
        if (!c) return [p];
        if (c.oculta) return [];
        return [{ ...p, q: c.q, opts: c.opts, ans: c.ans, explicacion: c.explicacion || p.explicacion }];
      });
    }

    const BANCO_RESPALDO = {
      matematicas: [
        { id: "m_1000_1", elo: 1000, q: "¿Cuál es la derivada de x²?", opts: ["2x", "x", "x²", "2"], ans: 0 },
        { id: "m_1000_2", elo: 1050, q: "Resuelve: 3x + 6 = 21", opts: ["3", "5", "7", "9"], ans: 2 },
        { id: "m_1250_1", elo: 1250, q: "Factoriza: x² - 9", opts: ["(x-9)²", "(x-3)(x+3)", "(x-3)²", "x(x-9)"], ans: 1 },
        { id: "m_1250_2", elo: 1300, q: "Log₁₀(1000) es igual a:", opts: ["2", "3", "4", "10"], ans: 1 },
        { id: "m_1500_1", elo: 1500, q: "¿Cuánto vale sen(90°)?", opts: ["0", "1", "-1", "√2/2"], ans: 1 }
      ],
      espanol: [
        { id: "e_1000_1", elo: 1000, q: "¿Qué función predomina en un poema lírico?", opts: ["Referencial", "Emotiva", "Apelativa", "Fática"], ans: 1 },
        { id: "e_1250_1", elo: 1250, q: "Núcleo del sintagma nominal:", opts: ["Adverbio", "Sustantivo", "Preposición", "Conjunción"], ans: 1 },
        { id: "e_1500_1", elo: 1500, q: "Tiempo verbal de 'hubiera estudiado':", opts: ["Pretérito perfecto", "Pluscuamperfecto subjuntivo", "Futuro simple", "Condicional"], ans: 1 }
      ],
      fisica: [
        { id: "f_1000_1", elo: 1000, q: "Unidad SI de fuerza:", opts: ["Joule", "Watt", "Newton", "Pascal"], ans: 2 },
        { id: "f_1250_1", elo: 1250, q: "Ley de Ohm:", opts: ["V = I/R", "V = I·R", "P = V·R", "R = I·V"], ans: 1 },
        { id: "f_1500_1", elo: 1500, q: "Si la velocidad se duplica, la energía cinética:", opts: ["Se duplica", "Se cuadruplica", "Se reduce a la mitad", "No cambia"], ans: 1 }
      ],
      quimica: [
        { id: "q_1000_1", elo: 1000, q: "Símbolo químico del potasio:", opts: ["P", "Po", "K", "Pt"], ans: 2 },
        { id: "q_1250_1", elo: 1250, q: "pH de una disolución neutra a 25 °C:", opts: ["0", "5", "7", "14"], ans: 2 },
        { id: "q_1500_1", elo: 1500, q: "Número de Avogadro aproximado:", opts: ["6.02×10²³", "3.0×10⁸", "9.81×10²", "1.6×10⁻¹⁹"], ans: 0 }
      ],
      historia: [
        { id: "h_1000_1", elo: 1000, q: "Año de inicio de la Independencia de México:", opts: ["1808", "1810", "1821", "1910"], ans: 1 },
        { id: "h_1250_1", elo: 1250, q: "Constitución mexicana vigente:", opts: ["1824", "1857", "1917", "1929"], ans: 2 },
        { id: "h_1500_1", elo: 1500, q: "Tratado que puso fin a la Primera Guerra Mundial:", opts: ["Yalta", "Versalles", "Utrecht", "París"], ans: 1 }
      ]
    };

    const RUTAS_MATERIA_150 = {
      biologia: "./biologia_150.json",
      espanol: "./espanol_150.json",
      filosofia: "./filosofia_150.json",
      fisica: "./fisica_150.json",
      geografia: "./geografia_150.json",
      historia_mexico: "./historia_mexico_150.json",
      historia_universal: "./historia_universal_150.json",
      literatura: "./literatura_150.json",
      matematicas: "./matematicas_150.json",
      quimica: "./quimica_150.json"
    };

    let BANCO_UNAM_CACHE = null;
    let usoRespaldo = false;
    let fuenteBanco = "respaldo local";

    function normalizarClave(str = "") {
      return String(str)
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim();
    }

    function hashSeed(str) {
      let h = 2166136261;
      for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      return h >>> 0;
    }

    function rngFromSeed(seedStr) {
      let s = hashSeed(seedStr) || 1;
      return () => {
        s = (s + 0x6d2b79f5) >>> 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }

    function resolverIndiceRespuesta(candidato, opts) {
      if (!Array.isArray(opts) || !opts.length) return -1;

      if (typeof candidato === "number" && Number.isInteger(candidato)) {
        if (candidato >= 0 && candidato < opts.length) return candidato;
        return -1;
      }

      if (typeof candidato === "string") {
        const limpio = candidato.trim();
        const letras = { a: 0, b: 1, c: 2, d: 3, e: 4 };
        const lower = limpio.toLowerCase();
        if (lower in letras && letras[lower] < opts.length) {
          return letras[lower];
        }
        if (/^\d+$/.test(limpio)) {
          const num = Number(limpio);
          if (num >= 0 && num < opts.length) return num;
        }
        const idxExacto = opts.findIndex(o => String(o).trim() === limpio);
        if (idxExacto >= 0) return idxExacto;
        const idxCase = opts.findIndex(o => String(o).trim().toLowerCase() === lower);
        if (idxCase >= 0) return idxCase;
      }

      return -1;
    }

    function normalizarPregunta(raw, fallbackId, fallbackElo) {
      if (!raw || typeof raw !== "object") return null;
      if (raw.activa === false) return null;

      const q = String(raw.pregunta ?? raw.q ?? raw.enunciado ?? "").trim();
      const optsRaw = Array.isArray(raw.opciones)
        ? raw.opciones
        : Array.isArray(raw.opts)
          ? raw.opts
          : [];
      const opts = optsRaw.map(o => String(o ?? "").trim()).filter(Boolean);

      if (!q || opts.length < 2) return null;

      const candidato =
        raw.respuestaCorrecta ??
        raw.ans ??
        raw.respuesta ??
        raw.correcta ??
        raw.correct ??
        raw.answer;

      const ans = resolverIndiceRespuesta(candidato, opts);
      if (ans < 0) return null;

      const eloBase =
        raw.elo ??
        raw.nivel ??
        (typeof raw.eloMin === "number" && typeof raw.eloMax === "number"
          ? Math.round((raw.eloMin + raw.eloMax) / 2)
          : raw.eloMin ?? fallbackElo ?? 1000);

      return {
        id: raw.id ?? fallbackId,
        elo: Number(eloBase) || 1000,
        q,
        opts,
        ans,
        explicacion: raw.explicacion ?? ""
      };
    }

    async function cargarBancoUnam() {
      if (BANCO_UNAM_CACHE) return BANCO_UNAM_CACHE;
      if (window.location.protocol === "file:") return null;
      try {
        const res = await fetch("./data/banco-unam.json", { cache: "no-store" });
        if (!res.ok) return null;
        BANCO_UNAM_CACHE = await res.json();
        return BANCO_UNAM_CACHE;
      } catch {
        return null;
      }
    }

    function extraerListaDesdeObjeto(data, materiaKey, { ignorarMateria = false } = {}) {
      if (!data) return [];
      if (Array.isArray(data)) {
        if (ignorarMateria) return data;
        return data.filter(p => !p?.materia || normalizarClave(p.materia) === materiaKey);
      }

      const entries = Object.entries(data);
      const match = entries.find(([k]) => normalizarClave(k) === materiaKey);
      if (match) {
        const val = match[1];
        if (Array.isArray(val)) return val;
        if (val && typeof val === "object") {
          if (Array.isArray(val.preguntas)) return val.preguntas;
          return Object.entries(val).flatMap(([tierKey, arr]) => {
            if (!Array.isArray(arr)) return [];
            const eloTier = Number(String(tierKey).replace(/\D+/g, "")) || 1000;
            return arr.map(item => ({ ...item, elo: item?.elo ?? item?.nivel ?? eloTier }));
          });
        }
      }

      if (data.materias && typeof data.materias === "object") {
        return extraerListaDesdeObjeto(data.materias, materiaKey, { ignorarMateria });
      }
      if (Array.isArray(data.preguntas)) {
        if (ignorarMateria) return data.preguntas;
        return data.preguntas.filter(p => normalizarClave(p?.materia || "") === materiaKey);
      }
      return [];
    }

    function obtenerTierElo(elo) {
      if (elo >= 1450) return 1500;
      if (elo >= 1150) return 1250;
      return 1000;
    }

    function leerHistorialVistas(materia) {
      try {
        return JSON.parse(localStorage.getItem(`pumitas_vistas_${materia}`) || "[]");
      } catch {
        return [];
      }
    }

    function guardarHistorialVistas(materia, idsNuevos) {
      try {
        const prev = leerHistorialVistas(materia);
        const merged = [...new Set([...prev, ...idsNuevos])].slice(-40);
        localStorage.setItem(`pumitas_vistas_${materia}`, JSON.stringify(merged));
      } catch {}
    }

    async function obtenerPoolMateria(materia, eloObjetivo) {
      const materiaKey = normalizarClave(materia);
      const tier = obtenerTierElo(eloObjetivo);
      const rawItems = [];
      const fuentes = [];

      const bancoUnam = await cargarBancoUnam();
      if (bancoUnam) {
        const desdeUnam = extraerListaDesdeObjeto(bancoUnam, materiaKey);
        if (desdeUnam.length) {
          rawItems.push(...desdeUnam);
          fuentes.push("banco-unam.json");
        }
      }

      const rutaArchivo = RUTAS_MATERIA_150[materiaKey] || `./${materiaKey}_150.json`;
      if (rawItems.length < 150 && window.location.protocol !== "file:") {
        try {
          const res = await fetch(rutaArchivo, { cache: "no-store" });
          if (res.ok) {
            const jsonMat = await res.json();
            const desdeMat = extraerListaDesdeObjeto(jsonMat, materiaKey, { ignorarMateria: true });
            if (desdeMat.length) {
              rawItems.push(...desdeMat);
              fuentes.push(rutaArchivo.replace("./", ""));
            }
          }
        } catch {}
      }

      const normalizadas = rawItems
        .map((p, i) => normalizarPregunta(p, `${materiaKey}_${p?.elo ?? tier}_${i}`, p?.elo ?? tier))
        .filter(Boolean)
        .filter((p, i, todas) => todas.findIndex(x => x.q === p.q) === i);

      if (!normalizadas.length) {
        usoRespaldo = true;
        fuenteBanco = "respaldo local";
        const fallback = BANCO_RESPALDO[materiaKey] || [];
        return fallback
          .map((p, i) => normalizarPregunta(p, `${materiaKey}_fb_${i}`, p.elo ?? 1000))
          .filter(Boolean);
      }

      usoRespaldo = false;
      fuenteBanco = fuentes.join(" + ");
      return normalizadas;
    }

    export async function seleccionarPreguntas(materia, total, seedStr, eloObjetivo = 1000, usarHistorial = true) {
      if (normalizarClave(materia) === "mixto") return seleccionarMixto(total, seedStr, eloObjetivo, usarHistorial);
      const pool = aplicarCorrecciones(await obtenerPoolMateria(materia, eloObjetivo), await cargarCorrecciones());
      if (!pool.length) return [];

      const materiaKey = normalizarClave(materia);
      const tier = obtenerTierElo(eloObjetivo);
      const vistas = new Set(usarHistorial ? leerHistorialVistas(materiaKey) : []);
      const rand = rngFromSeed(`${seedStr}_${tier}`);

      const shuffleConSeed = (arr) => {
        const copia = [...arr];
        for (let i = copia.length - 1; i > 0; i--) {
          const j = Math.floor(rand() * (i + 1));
          [copia[i], copia[j]] = [copia[j], copia[i]];
        }
        return copia;
      };

      const delTier = pool.filter(p => obtenerTierElo(p.elo) === tier);
      const tierNoVistas = shuffleConSeed(delTier.filter(p => !vistas.has(p.id)));
      const tierVistas = shuffleConSeed(delTier.filter(p => vistas.has(p.id)));

      const resto = shuffleConSeed(pool.filter(p => obtenerTierElo(p.elo) !== tier))
        .sort((a, b) => Math.abs(a.elo - eloObjetivo) - Math.abs(b.elo - eloObjetivo));

      const elegidas = [...tierNoVistas, ...tierVistas, ...resto].slice(0, Math.min(total, pool.length));
      guardarHistorialVistas(materiaKey, elegidas.map(p => p.id));
      return elegidas.map(p => revolverOpciones(p, seedStr));
    }

    const NOMBRES_MATERIA = {
      matematicas: "Matemáticas", espanol: "Español", fisica: "Física", literatura: "Literatura",
      geografia: "Geografía", biologia: "Biología", quimica: "Química", filosofia: "Filosofía",
      historia_universal: "Historia Universal", historia_mexico: "Historia de México"
    };

    // Simulacro: más Matemáticas y Español, y el resto repartido al azar
    async function seleccionarMixto(total, seedStr, eloObjetivo, usarHistorial) {
      const rand = rngFromSeed(`${seedStr}_mixto`);
      const barajar = (a) => {
        for (let i = a.length - 1; i > 0; i--) {
          const j = Math.floor(rand() * (i + 1));
          [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
      };

      const fijas = total >= 10 ? 2 : 1;
      const otras = barajar(Object.keys(NOMBRES_MATERIA).filter(m => m !== "matematicas" && m !== "espanol"));
      const turnos = [...Array(fijas).fill("matematicas"), ...Array(fijas).fill("espanol"), ...otras];
      // Si alguna materia no tiene preguntas, se completa con las demás
      turnos.push("matematicas", "espanol", ...otras, ...otras);

      const bolsas = {};
      const usadas = new Set();
      const elegidas = [];
      for (const materia of turnos) {
        if (elegidas.length >= total) break;
        bolsas[materia] ??= await seleccionarPreguntas(materia, total, `${seedStr}_${materia}`, eloObjetivo, usarHistorial);
        const p = bolsas[materia].find(x => !usadas.has(x.q));
        if (!p) continue;
        usadas.add(p.q);
        elegidas.push({ ...p, materia: NOMBRES_MATERIA[materia] });
      }
      return barajar(elegidas);
    }

    // Cambia el orden de las respuestas; con la misma semilla ambos ven lo mismo
    function revolverOpciones(p, seedStr) {
      // Si una opción menciona letras (p. ej. "A y B"), el orden importa
      if (p.opts.some(o => /\b[A-D] y [A-D]\b/.test(o))) return p;

      const rand = rngFromSeed(`${seedStr}_${p.id}_opciones`);
      const items = p.opts.map((texto, i) => ({ texto, correcta: i === p.ans }));
      const fija = (x) => /(todas|ninguna)\b.*anteriores/i.test(x.texto);
      const libres = items.filter(x => !fija(x));

      for (let i = libres.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [libres[i], libres[j]] = [libres[j], libres[i]];
      }

      const orden = [...libres, ...items.filter(fija)];
      return { ...p, opts: orden.map(x => x.texto), ans: orden.findIndex(x => x.correcta) };
    }
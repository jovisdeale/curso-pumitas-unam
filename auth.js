import { auth, db } from "./firebase-config.js";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
  sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  doc,
  setDoc,
  getDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const formRegistro = document.getElementById("formRegistro");
const formLogin = document.getElementById("formLogin");
const msgEstado = document.getElementById("msgEstado");

function mostrarMensaje(texto, esError = false) {
  if (!msgEstado) return;
  msgEstado.textContent = texto;
  msgEstado.style.color = esError ? "#c0392b" : "#1e8449";
}

// REGISTRARSE
if (formRegistro) {
  formRegistro.addEventListener("submit", async (e) => {
    e.preventDefault();
    const nombre = document.getElementById("regNombre").value.trim();
    const email = document.getElementById("regEmail").value.trim();
    const password = document.getElementById("regPassword").value;

    try {
      mostrarMensaje("Creando cuenta...");
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      const user = cred.user;

      // Crear perfil inicial en Firestore para el modo competitivo / Elo
      await setDoc(doc(db, "usuarios", user.uid), {
        uid: user.uid,
        nombre: nombre,
        email: email,
        eloGlobal: 1000,
        eloPorMateria: {
          matematicas: 1000,
          fisica: 1000,
          quimica: 1000,
          espanol: 1000,
          historia: 1000
        },
        partidasJugadas: 0,
        victorias: 0,
        derrotas: 0,
        empates: 0,
        rachaActual: 0,
        creadoEn: serverTimestamp(),
        avisoAceptado: serverTimestamp()
      });

      localStorage.setItem("pumitas_nombre", nombre);
      localStorage.setItem("pumitas_elo", "1000");
      localStorage.setItem("pumitas_sesion_activa", "1");

      mostrarMensaje("¡Cuenta creada! Entrando al portal...");
      setTimeout(() => {
        window.location.href = "curso.html";
      }, 800);
    } catch (error) {
      if (error.code === "auth/email-already-in-use") {
        mostrarMensaje("Ese correo ya está registrado. Inicia sesión.", true);
      } else if (error.code === "auth/weak-password") {
        mostrarMensaje("La contraseña debe tener al menos 6 caracteres.", true);
      } else {
        mostrarMensaje("Error al registrar: " + error.message, true);
      }
    }
  });
}

// INICIAR SESIÓN
if (formLogin) {
  formLogin.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    try {
      mostrarMensaje("Verificando...");
      const cred = await signInWithEmailAndPassword(auth, email, password);

      // Marcamos sesión activa antes de leer Firestore para no bloquear el acceso
      localStorage.setItem("pumitas_sesion_activa", "1");

      // Leemos el perfil aparte para que un error de Firestore no bloquee el login
      try {
        const docSnap = await getDoc(doc(db, "usuarios", cred.user.uid));
        if (docSnap.exists()) {
          localStorage.setItem("pumitas_nombre", docSnap.data().nombre);
          localStorage.setItem("pumitas_elo", docSnap.data().eloGlobal);
        }
      } catch (fsError) {
        console.warn("Error leyendo perfil en Firestore:", fsError);
      }

      mostrarMensaje("¡Bienvenido! Entrando...");
      setTimeout(() => {
        window.location.href = "curso.html";
      }, 600);
    } catch (error) {
      console.error("Error de login:", error.code, error.message);
      if (
        error.code === "auth/invalid-credential" ||
        error.code === "auth/wrong-password" ||
        error.code === "auth/user-not-found"
      ) {
        mostrarMensaje("Correo o contraseña incorrectos.", true);
      } else {
        mostrarMensaje("Error al entrar: " + error.code, true);
      }
    }
  });
}

// ¿OLVIDÓ SU CONTRASEÑA?
const btnOlvide = document.getElementById("btnOlvide");
if (btnOlvide) {
  btnOlvide.addEventListener("click", async () => {
    const campo = document.getElementById("loginEmail");
    const email = campo.value.trim();
    if (!email || !campo.checkValidity()) {
      mostrarMensaje("Escribe tu correo arriba y vuelve a tocar el enlace.", true);
      campo.focus();
      return;
    }
    btnOlvide.disabled = true;
    try {
      auth.languageCode = "es";
      await sendPasswordResetEmail(auth, email);
      mostrarMensaje("Si ese correo está registrado, te llegará un enlace para cambiar la contraseña. Revisa también spam.");
    } catch (error) {
      console.error(error);
      mostrarMensaje("No se pudo enviar el correo. Intenta más tarde.", true);
    }
    btnOlvide.disabled = false;
  });
}

// Helper opcional para cerrar sesión desde cualquier botón con id="btnLogout"
const btnLogout = document.getElementById("btnLogout");
if (btnLogout) {
  btnLogout.addEventListener("click", async () => {
    await signOut(auth);
    localStorage.removeItem("pumitas_nombre");
    localStorage.removeItem("pumitas_elo");
    localStorage.removeItem("pumitas_sesion_activa");
    window.location.href = "login.html";
  });
}

// Comprobar sesión activa en consola
onAuthStateChanged(auth, (user) => {
  if (user) {
    localStorage.setItem("pumitas_sesion_activa", "1");
    console.log("Sesión activa:", user.email);
  }
});
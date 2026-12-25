// Imagen para compartir el resultado del reto del día
const SITIO = location.protocol.startsWith("http") && !/localhost|127\.0\.0\.1/.test(location.hostname)
  ? location.origin : "https://curso-pumitas-unam-6za1.netlify.app";

// Días seguidos jugando, contando hacia atrás desde la fecha
export function racha(dias = [], fecha) {
  const jugados = new Set(dias.map(d => d.fecha));
  const d = new Date(`${fecha}T12:00:00`);
  let n = 0;
  while (jugados.has(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`)) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

function dibujar({ nombre, aciertos, tiempo, fecha, puesto, total, dias }) {
  const lienzo = document.createElement("canvas");
  lienzo.width = 1080; lienzo.height = 1350;
  const c = lienzo.getContext("2d");
  const fondo = c.createLinearGradient(0, 0, 0, 1350);
  fondo.addColorStop(0, "#0f3d68"); fondo.addColorStop(1, "#00102e");
  c.fillStyle = fondo; c.fillRect(0, 0, 1080, 1350);
  c.strokeStyle = "#c59b27"; c.lineWidth = 8; c.strokeRect(36, 36, 1008, 1278);
  c.textAlign = "center";

  const texto = (t, y, tam, color = "#fff", peso = 700) => {
    c.fillStyle = color;
    do { c.font = `${peso} ${tam}px -apple-system, "Segoe UI", Roboto, sans-serif`; tam -= 4; }
    while (c.measureText(t).width > 920 && tam > 20);
    c.fillText(t, 540, y);
  };

  texto("PUMITAS UNAM", 150, 54, "#f2c94c", 800);
  const dia = new Date(`${fecha}T12:00:00`).toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" });
  texto(`Reto del día · ${dia}`, 220, 38, "#bcd8f5", 500);
  texto(nombre, 345, 68);

  // Círculo con el marcador
  c.lineWidth = 30; c.strokeStyle = "rgba(255,255,255,.14)";
  c.beginPath(); c.arc(540, 640, 220, 0, Math.PI * 2); c.stroke();
  c.strokeStyle = "#f2c94c"; c.lineCap = "round";
  if (aciertos) { c.beginPath(); c.arc(540, 640, 220, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * aciertos / 10); c.stroke(); }
  texto(`${aciertos}/10`, 675, 130, "#fff", 800);
  texto("aciertos", 740, 40, "#bcd8f5", 500);

  texto(`Tiempo ${tiempo}`, 975, 52);
  const extras = [puesto ? `Puesto ${puesto} de ${total}` : "", dias > 1 ? `${dias} días seguidos` : ""].filter(Boolean).join("  ·  ");
  if (extras) texto(extras, 1055, 44, "#f2c94c");
  texto("¿Me ganas?", 1180, 64, "#fff", 800);
  texto(SITIO.replace("https://", ""), 1250, 32, "#bcd8f5", 500);
  return lienzo;
}

export async function compartirReto(datos) {
  const mensaje = `Saqué ${datos.aciertos}/10 en el reto del día de Pumitas UNAM. ¿Me ganas? ${SITIO}/login.html`;
  const blob = await new Promise(ok => dibujar(datos).toBlob(ok, "image/png"));
  const archivo = new File([blob], `reto-pumitas-${datos.fecha}.png`, { type: "image/png" });

  // En el celular se abre el menú de compartir, con WhatsApp incluido
  if (navigator.canShare?.({ files: [archivo] })) {
    try { await navigator.share({ files: [archivo], text: mensaje }); return ""; }
    catch (err) { if (err.name === "AbortError") return ""; console.warn(err); }
  }
  // Si no se puede, se descarga la imagen y se abre WhatsApp con el texto
  const enlace = document.createElement("a");
  enlace.href = URL.createObjectURL(blob);
  enlace.download = archivo.name;
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 5000);
  window.open(`https://wa.me/?text=${encodeURIComponent(mensaje)}`, "_blank", "noopener");
  return "Se descargó la imagen. Adjúntala en tu chat de WhatsApp.";
}
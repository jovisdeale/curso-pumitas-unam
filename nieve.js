// Efecto temporal de Navidad: copos cayendo y nieve acumulada abajo
(() => {
  // Último día que se muestra (AAAA-MM-DD). Después se apaga solo.
  const HASTA = "2027-01-06";
  if (new Date() > new Date(`${HASTA}T23:59:59`)) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const lienzo = document.createElement("canvas");
  lienzo.setAttribute("aria-hidden", "true");
  lienzo.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:5";
  document.body.append(lienzo);
  document.body.style.paddingBottom = "6rem"; // para que la nieve no tape el enlace del aviso
  const c = lienzo.getContext("2d");
  let ancho, alto, copos = [];
  const azar = (a, b) => a + Math.random() * (b - a);

  const copo = (inicial) => {
    const r = azar(1.2, 8);
    return {
      x: azar(0, ancho), y: inicial ? azar(0, alto) : -10, r,
      vy: 0.35 + r * 0.14, fase: azar(0, 6.3), giro: azar(-0.012, 0.012), angulo: azar(0, 6.3)
    };
  };

  function medir() {
    const escala = Math.min(devicePixelRatio || 1, 2);
    ancho = innerWidth; alto = innerHeight;
    lienzo.width = ancho * escala; lienzo.height = alto * escala;
    c.setTransform(escala, 0, 0, escala, 0, 0);
    copos = Array.from({ length: Math.round(ancho / 6) }, () => copo(true));
  }

  // Los grandes se dibujan como cristal de seis puntas y los chicos como puntos
  function dibujarCopo(p) {
    c.fillStyle = c.strokeStyle = document.body.classList.contains("dark-mode")
      ? `rgba(255,255,255,${0.45 + p.r / 18})` : `rgba(100,150,210,${0.4 + p.r / 18})`;
    if (p.r < 4.5) {
      c.beginPath(); c.arc(p.x, p.y, p.r * 0.7, 0, 6.3); c.fill();
      return;
    }
    c.lineWidth = 1.1;
    c.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = p.angulo + i * Math.PI / 3, cos = Math.cos(a), sen = Math.sin(a);
      const mx = p.x + cos * p.r * 0.55, my = p.y + sen * p.r * 0.55;
      c.moveTo(p.x, p.y); c.lineTo(p.x + cos * p.r, p.y + sen * p.r);
      [-0.8, 0.8].forEach(d => {
        c.moveTo(mx, my); c.lineTo(mx + Math.cos(a + d) * p.r * 0.35, my + Math.sin(a + d) * p.r * 0.35);
      });
    }
    c.stroke();
  }

  function monticulo(altura, fase, color) {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, alto);
    for (let x = 0; x <= ancho + 8; x += 8) {
      c.lineTo(x, alto - altura - Math.sin(x / 70 + fase) * 9 - Math.sin(x / 29 + fase * 2) * 4);
    }
    c.lineTo(ancho, alto);
    c.fill();
  }

  function cuadro() {
    c.clearRect(0, 0, ancho, alto);
    const oscuro = document.body.classList.contains("dark-mode");
    monticulo(38, 1, oscuro ? "rgba(180,200,240,0.55)" : "rgba(150,185,230,0.45)");
    monticulo(20, 4, oscuro ? "#eef4ff" : "#dbe8fb");
    copos.forEach((p, i) => {
      p.y += p.vy; p.fase += 0.015; p.angulo += p.giro; p.x += Math.sin(p.fase) * 0.45;
      if (p.y > alto - 20) { copos[i] = copo(); return; }
      dibujarCopo(p);
    });
    requestAnimationFrame(cuadro);
  }

  addEventListener("resize", medir);
  medir();
  cuadro();
})();
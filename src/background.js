const COLORS = ['#b0175a', '#d63384', '#f7a541', '#f2e000'];
const LINE_SPACING = 28; // Abstand zwischen den Leitungen in Pixeln
const PULSE_COUNT = 70; // Anzahl gleichzeitiger Datenpakete

export function startBackground(canvas) {
  const ctx = canvas.getContext('2d');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let width = 0;
  let height = 0;
  let pulses = [];

  /** Ein neues Datenpaket. Beim Start irgendwo, später immer vom linken Rand aus. */
  function createPulse(anywhere) {
    const lineCount = Math.max(1, Math.floor(height / LINE_SPACING));
    const length = 20 + Math.random() * 100;
    return {
      x: anywhere ? Math.random() * width : -length,
      y: (Math.floor(Math.random() * lineCount) + 0.5) * LINE_SPACING,
      speed: 40 + Math.random() * 200, // Pixel pro Sekunde
      length,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
    };
  }

  /** Canvas an die Fenstergröße anpassen, scharf auch auf hochauflösenden Displays. */
  function resize() {
    const ratio = window.devicePixelRatio || 1;
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    pulses = Array.from({ length: PULSE_COUNT }, () => createPulse(true));
    if (reduceMotion) draw(0);
  }

  /** Ein Bild zeichnen. dt = vergangene Zeit seit dem letzten Bild in Sekunden. */
  function draw(dt) {
    ctx.clearRect(0, 0, width, height);

    // feine Leitungen
    ctx.strokeStyle = 'rgba(214, 51, 132, 0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let y = LINE_SPACING / 2; y < height; y += LINE_SPACING) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();

    // Datenpakete: ein Strich, der hinten durchsichtig ausläuft
    ctx.lineWidth = 2;
    for (const pulse of pulses) {
      pulse.x += pulse.speed * dt;
      if (pulse.x - pulse.length > width) Object.assign(pulse, createPulse(false));

      const tail = pulse.x - pulse.length;
      const gradient = ctx.createLinearGradient(tail, 0, pulse.x, 0);
      gradient.addColorStop(0, 'transparent');
      gradient.addColorStop(1, pulse.color);
      ctx.strokeStyle = gradient;
      ctx.beginPath();
      ctx.moveTo(tail, pulse.y);
      ctx.lineTo(pulse.x, pulse.y);
      ctx.stroke();
    }
  }

  let last = performance.now();
  function frame(now) {
    // höchstens 0,1 s auf einmal, sonst springen die Pakete nach einem Tab-Wechsel
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    draw(dt);
    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', resize);
  resize();
  if (!reduceMotion) requestAnimationFrame(frame);
}
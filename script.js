(() => {
  "use strict";

  const gamesSection = document.querySelector("#games");
  if (gamesSection) {
    gamesSection.dataset.ready = "true";
  }

  const canvas = document.querySelector("#fireworks");
  const toggleButton = document.querySelector("#toggle-fireworks");
  if (!canvas || !toggleButton) return;

  const context = canvas.getContext("2d");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const colors = ["#1ed760", "#57b5ff", "#ffcf33", "#ff7a59", "#c77dff", "#f38ba8", "#72efdd"];
  let particles = [];
  let enabled = !reducedMotion.matches;
  let nextBurst = 0;

  function resize() {
    const scale = window.devicePixelRatio || 1;
    canvas.width = window.innerWidth * scale;
    canvas.height = window.innerHeight * scale;
    context.setTransform(scale, 0, 0, scale, 0, 0);
  }

  function updateButton() {
    toggleButton.textContent = enabled ? "Disable fireworks" : "Enable fireworks";
    toggleButton.setAttribute("aria-pressed", String(!enabled));
    canvas.hidden = !enabled;
    if (!enabled) particles = [];
  }

  function burst(centerX, centerY) {
    const color = colors[Math.floor(Math.random() * colors.length)];
    const count = 24 + Math.floor(Math.random() * 20);
    for (let index = 0; index < count; index += 1) {
      const angle = (Math.PI * 2 * index) / count;
      const speed = 1.2 + Math.random() * 2.8;
      particles.push({ x: centerX, y: centerY, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 45 + Math.random() * 25, length: 8 + Math.random() * 13, width: 1.5 + Math.random() * 2.5, color });
    }
  }

  function drawParticle(particle) {
    context.fillStyle = particle.color;
    context.save();
    context.translate(particle.x, particle.y);
    context.rotate(Math.atan2(particle.vy, particle.vx));
    context.beginPath();
    context.moveTo(-particle.length / 2, 0);
    context.lineTo(0, -particle.width / 2);
    context.lineTo(particle.length / 2, 0);
    context.lineTo(0, particle.width / 2);
    context.closePath();
    context.fill();
    context.restore();
  }

  function animate(timestamp) {
    if (enabled) {
      if (timestamp >= nextBurst) {
        burst(Math.random() * window.innerWidth, 80 + Math.random() * Math.max(120, window.innerHeight * 0.5));
        nextBurst = timestamp + 250 + Math.random() * 1000;
      }
      context.clearRect(0, 0, window.innerWidth, window.innerHeight);
      particles = particles.filter((particle) => {
        particle.x += particle.vx;
        particle.y += particle.vy;
        particle.vy += 0.025;
        particle.life -= 1;
        context.globalAlpha = Math.max(0, particle.life / 70);
        drawParticle(particle);
        return particle.life > 0;
      });
      context.globalAlpha = 1;
    }
    window.requestAnimationFrame(animate);
  }

  toggleButton.addEventListener("click", () => { enabled = !enabled; updateButton(); });
  window.addEventListener("resize", resize);
  resize();
  updateButton();
  window.requestAnimationFrame(animate);
})();

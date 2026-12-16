export class Effects {
  constructor() {
    this.particles = [];
  }

  emit(x, y, color, count = 5) {
    for (let index = 0; index < count; index += 1) {
      this.particles.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 32,
        vy: -12 - Math.random() * 30,
        life: 0.45 + Math.random() * 0.35,
        age: 0,
        size: 1.5 + Math.random() * 2.5,
        color,
      });
    }
  }

  update(delta) {
    for (const particle of this.particles) {
      particle.age += delta;
      particle.x += particle.vx * delta;
      particle.y += particle.vy * delta;
    }
    this.particles = this.particles.filter((particle) => particle.age < particle.life);
  }

  draw(context) {
    for (const particle of this.particles) {
      context.save();
      context.globalAlpha = 1 - particle.age / particle.life;
      context.fillStyle = particle.color;
      context.beginPath();
      context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
  }
}

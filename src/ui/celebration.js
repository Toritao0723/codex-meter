// A tiny solar-system Christmas tree for a completed Codex turn.
// The crab silhouette remains Bon Yeung's original Clawd © 2026.
(() => {
  const fract = value => value - Math.floor(value);
  const random = seed => fract(Math.sin(seed * 127.1 + 31.7) * 43758.5453);
  const dust = Array.from({ length: 430 }, (_, i) => {
    const depth = Math.pow(random(i + 3), .8);
    return {
      x: (random(i + 1001) * 2 - 1) * (3 + depth * 39),
      y: 19 + depth * 74,
      r: .22 + random(i + 2001) * .6,
      phase: random(i + 3001) * Math.PI * 2,
      color: ['#eaf7ff', '#9ccaff', '#c7b4ff', '#a6e6d7'][i % 4],
    };
  });
  const stars = Array.from({ length: 85 }, (_, i) => ({
    x: random(i + 5001), y: random(i + 6001),
    size: .35 + random(i + 7001) * .65, phase: random(i + 8001) * 6,
  }));
  const crab = [
    'O.OOOOOOO.O', 'OOOKOOOKOOO', '.OOKOOOKOO.',
    '.OOOOOOOOO.', '.OOOOOOOOO.', '..O.O.O.O..',
  ];

  function glow(ctx, x, y, radius, color, opacity = 1) {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = opacity;
    ctx.fillStyle = gradient;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    ctx.globalAlpha = 1;
  }

  function dot(ctx, x, y, radius, color, alpha = 1) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  function sparkle(ctx, x, y, size, alpha) {
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = '#d9f0ff';
    ctx.lineWidth = .55;
    ctx.beginPath();
    ctx.moveTo(x - size, y); ctx.lineTo(x + size, y);
    ctx.moveTo(x, y - size); ctx.lineTo(x, y + size);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function planet(ctx, x, y, radius, kind, ring = false) {
    const colors = {
      mercury:['#e6ded4', '#686b82'], mars:['#ffb75f', '#a63b2f'],
      earth:['#b8e5ff', '#1355a6'], jupiter:['#ffe3b9', '#a35d4d'],
      saturn:['#f8e2a4', '#8f976e'], neptune:['#7ce7ff', '#2165bb'],
      ice:['#e4f8ff', '#87a7e3'],
    };
    if (ring) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(-.24);
      ctx.strokeStyle = 'rgba(229,211,164,.78)'; ctx.lineWidth = .8;
      ctx.beginPath(); ctx.ellipse(0, 0, radius * 1.75, radius * .33, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    const gradient = ctx.createRadialGradient(x - radius * .35, y - radius * .4, .1, x, y, radius * 1.15);
    gradient.addColorStop(0, colors[kind][0]);
    gradient.addColorStop(1, colors[kind][1]);
    dot(ctx, x, y, radius, gradient);
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.clip();
    if (kind === 'jupiter') {
      for (let i = -2; i <= 2; i++) {
        ctx.fillStyle = i % 2 ? 'rgba(151,75,55,.48)' : 'rgba(255,238,197,.42)';
        ctx.fillRect(x - radius, y + i * radius * .38, radius * 2, radius * .16);
      }
    } else if (kind === 'earth') {
      ctx.fillStyle = 'rgba(201,237,222,.85)';
      ctx.fillRect(x - radius * .7, y - radius * .25, radius * .6, radius * .25);
      ctx.fillRect(x - radius * .25, y + radius * .08, radius * .42, radius * .42);
      ctx.fillRect(x + radius * .3, y - radius * .55, radius * .42, radius * .28);
    } else if (kind === 'mars') {
      ctx.fillStyle = 'rgba(255,217,165,.38)';
      ctx.fillRect(x - radius, y - radius * .25, radius * 1.5, radius * .22);
    }
    ctx.restore();
    dot(ctx, x - radius * .34, y - radius * .42, Math.max(.3, radius * .13), '#fff', .72);
  }

  function draw(ctx, { width, height, time, reduced }) {
    const seconds = reduced ? 0 : time / 1000;
    ctx.save();
    ctx.fillStyle = '#060a18';
    ctx.fillRect(0, 0, width, height);
    for (const star of stars) {
      const shimmer = reduced ? .55 : .35 + .25 * (1 + Math.sin(seconds * 1.2 + star.phase));
      dot(ctx, star.x * width, star.y * height, star.size * Math.max(.55, height / 120), '#dbeaff', shimmer);
    }

    // A fixed-height scene fits the full, compact and pet-only panel sizes.
    const scale = Math.min(height / 120, width / 135);
    ctx.translate(width / 2, (height - 120 * scale) / 2);
    ctx.scale(scale, scale);
    glow(ctx, 0, 55, 58, 'rgba(51,94,147,.20)');

    // The luminous cone is made of stars; ribbons spiral from the sun to the base.
    for (const p of dust) {
      const alpha = reduced ? .65 : .36 + .3 * (1 + Math.sin(seconds * 1.5 + p.phase));
      dot(ctx, p.x, p.y, p.r, p.color, alpha);
    }
    for (let i = 0; i < 270; i++) {
      const t = i / 269;
      const angle = t * Math.PI * 7.3 + .7;
      const x = Math.sin(angle) * (3 + t * 38);
      const y = 18 + t * 75 + Math.cos(angle) * (1 + t * 3);
      const pulse = reduced ? .8 : .55 + .3 * (.5 + .5 * Math.sin(seconds * 2 + i * .15));
      dot(ctx, x, y, i % 7 === 0 ? .8 : .43, i % 5 ? '#e1eaff' : '#9acbff', pulse);
    }
    ctx.strokeStyle = 'rgba(171,207,255,.25)'; ctx.lineWidth = .55;
    for (let n = 0; n < 2; n++) {
      ctx.beginPath(); ctx.ellipse(0, 95 + n * 3, 43 + n * 7, 5 + n * 2, -.025, 0, Math.PI * 2); ctx.stroke();
    }

    // Orbiting ornaments, with a few distinct surfaces and Saturn's ring.
    planet(ctx, -6, 27, 2.5, 'mercury');
    planet(ctx, 11, 34, 3.5, 'mars');
    planet(ctx, -15, 46, 4.8, 'earth');
    planet(ctx, 21, 53, 3.6, 'mars');
    planet(ctx, 0, 64, 6.1, 'jupiter');
    planet(ctx, -26, 77, 5.1, 'saturn', true);
    planet(ctx, 27, 79, 4.6, 'neptune', true);
    planet(ctx, -10, 89, 4.2, 'ice');

    // The reference's warm sun crowns the tree.
    glow(ctx, 0, 9, 12, 'rgba(255,154,34,.48)');
    const sun = ctx.createRadialGradient(-2, 6, .4, 0, 9, 7.2);
    sun.addColorStop(0, '#fff19c'); sun.addColorStop(.43, '#ffc139'); sun.addColorStop(1, '#e87413');
    dot(ctx, 0, 9, 7, sun);
    for (let i = 0; i < 23; i++) {
      const a = random(i + 9001) * Math.PI * 2, r = random(i + 9101) * 6;
      dot(ctx, Math.cos(a) * r, 9 + Math.sin(a) * r, .35, '#ffe59a', .65);
    }
    sparkle(ctx, -35, 30, 2.1, .8); sparkle(ctx, 39, 61, 1.8, .7);

    // A little comet crosses the open sky without obscuring the ornaments.
    ctx.strokeStyle = 'rgba(142,190,255,.55)'; ctx.lineWidth = .9;
    ctx.beginPath(); ctx.moveTo(-34, 35); ctx.lineTo(-23, 42); ctx.stroke();
    dot(ctx, -34, 35, 1, '#e9faff');

    // Bon's cheerful pixel crab throws small pieces of confetti under the tree.
    const hop = reduced ? 0 : Math.sin(seconds * 4) > .45 ? 1 : 0;
    const unit = 1.8, left = -5.5 * unit, top = 105 - hop;
    for (let y = 0; y < crab.length; y++) for (let x = 0; x < crab[y].length; x++) {
      const pixel = crab[y][x];
      if (pixel !== '.') {
        ctx.fillStyle = pixel === 'K' ? '#272930' : '#D97757';
        ctx.fillRect(left + x * unit, top + y * unit, unit, unit);
      }
    }
    const colors = ['#f5cb7f', '#a5dfca', '#f4a9bc', '#a5d4ff', '#cbb8ff'];
    for (let i = 0; i < 18; i++) {
      const t = reduced ? random(i + 300) : fract(seconds * .24 + random(i + 300));
      const side = i % 2 ? 1 : -1;
      const x = side * (9 + t * (18 + random(i + 400) * 16));
      const y = 108 - Math.sin(t * Math.PI) * (8 + random(i + 500) * 11);
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(x, y, i % 3 ? 1.1 : 1.8, i % 4 ? 1.1 : 2.2);
    }
    ctx.restore();
  }
  window.CosmicCelebration = { draw };
})();

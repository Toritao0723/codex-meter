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
  const confettiColors = ['#ffd078', '#8ee5c2', '#ff9fbb', '#91cfff', '#d0b5ff', '#ffb67e'];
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

  function draw(ctx, { canvas, width, height, dpr = 1, time, reduced }) {
    const seconds = reduced ? 0 : time / 1000;
    ctx.save();
    ctx.fillStyle = '#060a18';
    ctx.fillRect(0, 0, width, height);
    // Reuse the same Tori Patterns sampler as the other scenes for a softer
    // cosmic character landscape behind the tree and original crab.
    if (canvas && window.CrabTexture) {
      ctx.save();
      ctx.globalAlpha = .64;
      window.CrabTexture.draw(ctx, canvas, { width, height, dpr, scene:'done', theme:'dark', time, reduced });
      ctx.restore();
    }
    for (const star of stars) {
      const shimmer = reduced ? .55 : .35 + .25 * (1 + Math.sin(seconds * 1.2 + star.phase));
      dot(ctx, star.x * width, star.y * height, star.size * Math.max(.55, height / 120), '#dbeaff', shimmer);
    }

    // Small, bounded bursts sit behind the foreground rather than covering the
    // tree or crab. Their phases are staggered so the sky keeps celebrating.
    const fireworks = [
      { x:.10, y:.27, phase:0, color:'#ffd078' },
      { x:.80, y:.20, phase:.38, color:'#ff9fbb' },
      { x:.94, y:.40, phase:.73, color:'#91cfff' },
    ];
    for (const firework of fireworks) {
      const progress = reduced ? .55 : fract(seconds / 2.8 + firework.phase);
      const radius = height * .19 * (.3 + progress * .7);
      const opacity = reduced ? .55 : .8 * (1 - progress * .65);
      const centerX = width * firework.x, centerY = height * firework.y;
      ctx.globalAlpha = opacity;
      ctx.strokeStyle = firework.color;
      ctx.lineWidth = Math.max(.7, height / 140);
      ctx.beginPath();
      for (let ray = 0; ray < 12; ray++) {
        const angle = ray * Math.PI / 6 + .16;
        ctx.moveTo(centerX + Math.cos(angle) * radius * .45, centerY + Math.sin(angle) * radius * .45);
        ctx.lineTo(centerX + Math.cos(angle) * radius, centerY + Math.sin(angle) * radius);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // A colorful shower fills the scene behind the tree and the crab.
    for (let i = 0; i < 54; i++) {
      const x = width * (.025 + .95 * random(i + 10001));
      const fall = reduced ? random(i + 11001) : fract(seconds * (.10 + random(i + 12001) * .07) + random(i + 11001));
      const y = height * (.06 + fall * .78);
      const size = Math.max(1.2, Math.min(width / 110, height / 68) * (i % 3 ? 1.35 : 1.8));
      ctx.fillStyle = confettiColors[i % confettiColors.length];
      ctx.globalAlpha = .8;
      ctx.fillRect(x, y, size * (i % 3 ? 1 : 1.4), size * (i % 4 ? 1 : 1.7));
    }
    ctx.globalAlpha = 1;

    // Leave room on the right for a crab at the same scale as the other scenes.
    const scale = Math.min(height / 120, width / 135);
    const cell = Math.max(1, Math.floor(Math.min(width / 48, height / 26) * 2) / 2);
    const gap = Math.max(3, cell * 1.4);
    const treeX = Math.min(width * .42, width - 44 * scale - 11 * cell - gap - 3);
    ctx.save();
    ctx.translate(treeX, (height - 120 * scale) / 2);
    ctx.scale(scale, scale);
    glow(ctx, 0, 55, 58, 'rgba(51,94,147,.20)');

    // Each ornament travels on a shallow ellipse around the tree. Planets on
    // the far side are drawn first; those on the near side cross its star dust.
    const orbits = [
      { y:27, width:7, radius:2.5, kind:'mercury', phase:-1.0, speed:.75 },
      { y:34, width:12, radius:3.5, kind:'mars', phase:1.2, speed:.68 },
      { y:46, width:16, radius:4.8, kind:'earth', phase:-1.2, speed:.60 },
      { y:53, width:22, radius:3.6, kind:'mars', phase:1.3, speed:.57 },
      { y:64, width:26, radius:6.1, kind:'jupiter', phase:0, speed:.52 },
      { y:77, width:28, radius:5.1, kind:'saturn', phase:-1.2, speed:.48, ring:true },
      { y:79, width:30, radius:4.6, kind:'neptune', phase:1.1, speed:.44, ring:true },
      { y:89, width:35, radius:4.2, kind:'ice', phase:-.3, speed:.40 },
    ].map(o => {
      const angle = o.phase + seconds * o.speed;
      return { ...o, x:Math.sin(angle) * o.width, posY:o.y + Math.cos(angle) * o.width * .12, near:Math.cos(angle) >= 0 };
    });
    ctx.strokeStyle = 'rgba(171,207,255,.13)'; ctx.lineWidth = .45;
    for (const o of orbits) {
      ctx.beginPath(); ctx.ellipse(0, o.y, o.width, Math.max(1, o.width * .12), 0, 0, Math.PI * 2); ctx.stroke();
    }
    const planets = near => {
      for (const o of orbits) if (o.near === near) planet(ctx, o.x, o.posY, o.radius, o.kind, o.ring);
    };
    planets(false);

    // The luminous cone is made of stars; its ribbons rotate slowly around it.
    for (const p of dust) {
      const alpha = reduced ? .65 : .36 + .3 * (1 + Math.sin(seconds * 1.5 + p.phase));
      dot(ctx, p.x, p.y, p.r, p.color, alpha);
    }
    for (let i = 0; i < 270; i++) {
      const t = i / 269;
      const angle = t * Math.PI * 7.3 + .7 + seconds * .25;
      const x = Math.sin(angle) * (3 + t * 38);
      const y = 18 + t * 75 + Math.cos(angle) * (1 + t * 3);
      const pulse = reduced ? .8 : .55 + .3 * (.5 + .5 * Math.sin(seconds * 2 + i * .15));
      dot(ctx, x, y, i % 7 === 0 ? .8 : .43, i % 5 ? '#e1eaff' : '#9acbff', pulse);
    }
    ctx.strokeStyle = 'rgba(171,207,255,.25)'; ctx.lineWidth = .55;
    for (let n = 0; n < 2; n++) {
      ctx.beginPath(); ctx.ellipse(0, 95 + n * 3, 43 + n * 7, 5 + n * 2, -.025, 0, Math.PI * 2); ctx.stroke();
    }

    // Different surfaces and Saturn's ring stay visible as the planets orbit.
    planets(true);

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
    ctx.restore();

    // Bon's cheering crab is raised beside the tree, using the same sprite
    // cell size as the working scenes. Its confetti arcs from the raised claws.
    const hop = reduced ? 0 : (1 - Math.cos(seconds * 7)) * cell * .75;
    const unit = cell, left = treeX + 44 * scale + gap, top = height * .62 - hop;
    for (let y = 0; y < crab.length; y++) for (let x = 0; x < crab[y].length; x++) {
      const pixel = crab[y][x];
      if (pixel !== '.') {
        ctx.fillStyle = pixel === 'K' ? '#272930' : '#D97757';
        ctx.fillRect(left + x * unit, top + y * unit, unit, unit);
      }
    }
    for (let i = 0; i < 64; i++) {
      const t = reduced ? random(i + 300) : fract(seconds * .32 + random(i + 300));
      const side = i % 2 ? 1 : -1;
      const origin = side > 0 ? left + 10 * unit : left + unit;
      const x = Math.max(1, Math.min(width - unit * .65, origin + side * t * (2 + random(i + 400) * 4) * unit));
      const y = Math.max(1, top - (.35 + Math.sin(t * Math.PI) * (1.8 + random(i + 500) * 3.2)) * unit);
      ctx.fillStyle = confettiColors[i % confettiColors.length];
      ctx.fillRect(x, y, unit * (i % 3 ? .45 : .65), unit * (i % 4 ? .45 : .8));
    }
    ctx.restore();
  }
  window.CosmicCelebration = { draw };
})();

/* One continuous irregular contour, drawn from the outer edge inward. */
(() => {
  const target = document.querySelector('.board');
  if (!target) return;
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', 'paper-contours');
  svg.setAttribute('viewBox', '0 0 1000 820');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  const path = document.createElementNS(ns, 'path');
  const turns = 19, steps = turns * 110;
  const points = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = -Math.PI / 2 + t * turns * Math.PI * 2;
    const wobble = 1 + .052 * Math.sin(a * 3 + .7) + .025 * Math.cos(a * 5 - .4);
    const rx = (450 - 285 * t) * wobble;
    const ry = (380 - 235 * t) * wobble;
    const x = 550 + Math.cos(a) * rx + 8 * Math.sin(a * 2);
    const y = 390 + Math.sin(a) * ry + 7 * Math.cos(a * 4);
    points.push(`${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  path.setAttribute('d', points.join(' '));
  path.setAttribute('pathLength', '100');
  svg.append(path);
  target.prepend(svg);
})();

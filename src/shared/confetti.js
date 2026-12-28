const COLORS = ['#ffcb2e', '#d3321d', '#0c7a7c', '#16794a', '#8a2a5b'];

export function confetti() {
  const pieces = Array.from({ length: 26 }, (_, i) => {
    const turn = (i % 2 ? 1 : -1) * (200 + i * 17);
    return `<i style="left:${(i * 37) % 100}%;background:${COLORS[i % 5]};animation-delay:${(i % 7) * 0.09}s;--r:${turn}deg"></i>`;
  });
  return `<div class="cf" aria-hidden="true">${pieces.join('')}</div>`;
}

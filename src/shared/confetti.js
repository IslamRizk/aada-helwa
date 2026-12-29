const COLORS = ['#ff7350', '#fbd382', '#a9d8b8', '#fff'];

export function confetti() {
  const pieces = Array.from({ length: 32 }, (_, i) => {
    const turn = (i % 2 ? 1 : -1) * (200 + i * 17);
    return `<i style="left:${(i * 37) % 100}%;background:${COLORS[i % 4]};animation-delay:${(i % 7) * 0.09}s;--r:${turn}deg"></i>`;
  });
  return `<div class="confetti" aria-hidden="true">${pieces.join('')}</div>`;
}

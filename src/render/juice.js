// Gắn hiệu ứng U10 vào một gốc .go; trả hàm tháo khi thay màn hình.
export function mountJuice(root) {
  if (!root) return () => {};
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const hover = matchMedia('(hover: hover) and (pointer: fine)');
  const enabled = () => !reduced.matches && hover.matches;
  const reset = card => {
    card.style.removeProperty('--tilt-x');
    card.style.removeProperty('--tilt-y');
  };
  const resetAll = () => {
    root.querySelectorAll('[data-juice-tilt]').forEach(reset);
    root.querySelectorAll('.juice-bounce').forEach(button => button.classList.remove('juice-bounce'));
  };
  const move = event => {
    if (!enabled() || event.pointerType === 'touch') return;
    const card = event.target.closest('[data-juice-tilt]');
    if (!card || !root.contains(card)) return;
    const rect = card.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = Math.max(-1, Math.min(1, (event.clientX - rect.left) / rect.width * 2 - 1));
    const y = Math.max(-1, Math.min(1, (event.clientY - rect.top) / rect.height * 2 - 1));
    card.style.setProperty('--tilt-x', `${(-y * 8).toFixed(2)}deg`);
    card.style.setProperty('--tilt-y', `${(x * 8).toFixed(2)}deg`);
  };
  const leave = event => {
    const card = event.target.closest('[data-juice-tilt]');
    if (card && root.contains(card) && !card.contains(event.relatedTarget)) reset(card);
  };
  const click = event => {
    if (!enabled()) return;
    const button = event.target.closest('.btn[data-juice-bounce]');
    if (!button || !root.contains(button)) return;
    button.classList.remove('juice-bounce');
    void button.offsetWidth;
    button.classList.add('juice-bounce');
  };
  const animationEnd = event => {
    if (event.animationName === 'juice-button-bounce') event.target.classList.remove('juice-bounce');
  };
  root.addEventListener('pointermove', move);
  root.addEventListener('pointerout', leave);
  root.addEventListener('click', click);
  root.addEventListener('animationend', animationEnd);
  reduced.addEventListener('change', resetAll);
  hover.addEventListener('change', resetAll);
  return () => {
    root.removeEventListener('pointermove', move);
    root.removeEventListener('pointerout', leave);
    root.removeEventListener('click', click);
    root.removeEventListener('animationend', animationEnd);
    reduced.removeEventListener('change', resetAll);
    hover.removeEventListener('change', resetAll);
    resetAll();
  };
}

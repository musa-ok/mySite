// The black pill that follows the cursor over a project, shared by the rings and the 3D gallery.
let current = null;
const subscribers = new Set();
const emit = () => subscribers.forEach((fn) => fn());

export const tooltip = {
  show(next) {
    if (current && current.key === next.key) return;
    current = next;
    emit();
  },
  hide(key) {
    if (!current || (key && current.key !== key)) return;
    current = null;
    emit();
  },
  get: () => current,
  subscribe(fn) {
    subscribers.add(fn);
    return () => subscribers.delete(fn);
  },
};

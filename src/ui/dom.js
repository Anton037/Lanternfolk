export const getById = (id) => document.getElementById(id);
export const escapeHtml = (text) =>
  String(text).replace(
    /[&<>"']/g,
    (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch],
  );

let rlInsets = null,
  rlInsetsKey = "";
export function invalidateSafeAreaInsets() {
  rlInsets = null;
}
export function safeAreaInsets() {
  const angle = typeof screen < "u" && screen.orientation ? screen.orientation.angle : 0;
  const key = window.innerWidth + "x" + window.innerHeight + ":" + angle;
  if (rlInsets && key === rlInsetsKey) return rlInsets;
  let style = getComputedStyle(document.documentElement),
    read = (name) => parseFloat(style.getPropertyValue(name)) || 0;
  rlInsets = { t: read("--st"), b: read("--sb"), l: read("--sl"), r: read("--sr") };
  rlInsetsKey = key;
  return rlInsets;
}

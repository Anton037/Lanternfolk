// The developer panel (src/ui/dev-panel.js) opens with ?dev or #dev in the address.
export function devPanelWanted(search = window.location.search, hash = window.location.hash) {
  return /[?&]dev(=|&|$)/.test(search) || hash === "#dev";
}

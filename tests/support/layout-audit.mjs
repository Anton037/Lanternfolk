export function auditLayout() {
  try {
    // 3.28.1: the rotate screen covers everything on purpose (a phone held upright): nothing under it is "covered"
    const all = document.body.classList.contains("needs-rotate")
      ? []
      : [
          ...document.querySelectorAll(
            ".screen:not([hidden]) button:not([disabled]), #hud:not(.editing) button:not([hidden]):not([disabled]), #hudEdit:not([hidden]) button:not([disabled])",
          ),
        ];
    const findings = [];
    let scrolled = 0;
    const scrollParent = (el) => {
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        const s = getComputedStyle(p);
        if (
          /(auto|scroll)/.test(s.overflowY + " " + s.overflowX) &&
          (p.scrollHeight > p.clientHeight + 1 || p.scrollWidth > p.clientWidth + 1)
        )
          return p;
      }
      return null;
    };
    for (const b of all) {
      const r = b.getBoundingClientRect(),
        st = getComputedStyle(b);
      if (r.width < 1 || r.height < 1 || st.display === "none" || st.visibility === "hidden") continue;
      const x = r.left + r.width / 2,
        y = r.top + r.height / 2;
      const sp = scrollParent(b);
      // 3.32.0: a middle on the very edge of the scroll area (or within a pixel of it) counts as scrolled away: the point
      // there belongs to the page behind the list (the nightly fuzz of 12.10.2026)
      if (sp) {
        const pr = sp.getBoundingClientRect();
        if (y < pr.top + 1 || y > pr.bottom - 1 || x < pr.left + 1 || x > pr.right - 1) {
          scrolled++;
          continue;
        }
      }
      if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) {
        findings.push(`${b.id || b.textContent.trim().slice(0, 20)} offscreen`);
        continue;
      }
      const hit = document.elementFromPoint(x, y);
      // 3.18.2: a button under a modal dialog or under another screen on top of its own (the pause menu behind the
      // confirm box) is covered by design
      const over = hit && hit.closest('[aria-modal="true"], .dialog-wrap, .screen');
      if (over && over !== b.closest(".screen")) continue;
      if (hit && hit !== b && !b.contains(hit))
        findings.push(
          `${b.id || b.textContent.trim().slice(0, 20)} covered by ${hit.id || hit.className || hit.tagName}`,
        );
    }
    if (!document.body.classList.contains("needs-rotate")) {
      const parts = [
        ...document.querySelectorAll(
          "#hud:not([hidden]):not(.editing) :is(.hp-block, .wave-block, #shardChip, #pauseBtn, #bossBar, #performanceOverlay, #hudFeedback, .act-btn)",
        ),
      ]
        .filter((el) => getComputedStyle(el).visibility !== "hidden")
        .map((el) => ({ name: el.id || el.className, rect: el.getBoundingClientRect() }))
        .filter(({ rect }) => rect.width > 1 && rect.height > 1);
      for (let i = 0; i < parts.length; i++) {
        const { name, rect } = parts[i];
        for (let j = i + 1; j < parts.length; j++) {
          const { name: other, rect: r } = parts[j];
          if (
            Math.min(rect.right, r.right) - Math.max(rect.left, r.left) > 1 &&
            Math.min(rect.bottom, r.bottom) - Math.max(rect.top, r.top) > 1
          ) {
            findings.push(`${name} overlaps ${other}`);
          }
        }
      }
    }
    return { ok: findings.length === 0, checked: all.length, bad: findings.length, scrolled, findings };
  } catch (e) {
    return { ok: false, checked: 0, bad: 1, findings: [String(e.message || e)] };
  }
}

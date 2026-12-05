// Changing a page's language with a sweep: a soft edge goes across each text from left to right,
// the new words showing in front of it and the old ones gone behind, the texts further right a
// little later, so that one sweep seems to cross the page. The words don't move: each text's box
// goes from the old words' size to the new ones' as the edge goes, and both are pinned to the side
// the text is aligned to, or to its middle if centred.
//
//   langSweep(textOf, done): textOf(key) is the new text (HTML allowed) of the elements with
//   data-t="key"; done() then sets the page in the new language for good. Without motion (the user
//   asked for less), done() at once.
window.langSweep = (() => {
  const SWEEP = 0.9, SPREAD = 0.45;
  let settle = 0;

  const style = document.createElement('style');
  style.textContent = `
    .sw { display: inline-block; position: relative; vertical-align: top; }
    .sw > span {
      position: absolute; top: 0; left: 0;
      -webkit-mask-size: 300% 100%; mask-size: 300% 100%;
      -webkit-mask-repeat: no-repeat; mask-repeat: no-repeat;
      animation: lang-sweep var(--d) cubic-bezier(0.55, 0, 0.35, 1) var(--delay) both;
    }
    .sw.end > span { left: auto; right: 0; text-align: right; }
    .sw.center > span { left: 50%; transform: translateX(-50%); text-align: center; }
    .sw .in { -webkit-mask-image: linear-gradient(90deg, #000 42%, transparent 58%); mask-image: linear-gradient(90deg, #000 42%, transparent 58%); }
    .sw .out { -webkit-mask-image: linear-gradient(90deg, transparent 42%, #000 58%); mask-image: linear-gradient(90deg, transparent 42%, #000 58%); }
    @keyframes lang-sweep {
      from { -webkit-mask-position: 100% 0; mask-position: 100% 0; }
      to { -webkit-mask-position: 0 0; mask-position: 0 0; }
    }`;
  document.head.append(style);

  return function sweep(textOf, done) {
    clearTimeout(settle);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return done();
    const vw = innerWidth;
    const items = [...document.querySelectorAll('[data-t]')].flatMap(el => {
      const to = textOf(el.dataset.t);
      if (to == null) return [];
      return [{
        el, to,
        from: (el.querySelector(':scope > .sw > .in') || el).innerHTML,
        delay: Math.max(0, el.getBoundingClientRect().left / vw) * SPREAD,
      }];
    });

    // The size of each text alone, in the page as it lays out with all of them so.
    const measure = key => {
      items.forEach(it => {
        const box = document.createElement('span');
        box.style.display = 'inline-block';
        box.innerHTML = it[key];
        it.el.replaceChildren(box);
        it.box = box;
      });
      items.forEach(it => {
        const b = it.box.getBoundingClientRect();
        Object.assign(it, { [key + 'W']: b.width, [key + 'H']: b.height, [key + 'L']: b.left, [key + 'R']: b.right });
      });
    };
    measure('from');
    measure('to');
    // The side that stays put as the page lays out with the new words instead of the old: the
    // start, the end, or the middle if centred.
    items.forEach(it => {
      const start = Math.abs(it.fromL - it.toL), end = Math.abs(it.fromR - it.toR);
      const middle = Math.abs((it.fromL + it.fromR) / 2 - (it.toL + it.toR) / 2);
      it.align = start <= Math.min(end, middle) + 0.5 ? 'start' : end <= middle ? 'end' : 'center';
    });

    items.forEach(it => {
      const sw = document.createElement('span');
      sw.className = 'sw ' + it.align;
      sw.style.setProperty('--d', SWEEP + 's');
      sw.style.setProperty('--delay', it.delay.toFixed(3) + 's');
      sw.style.width = it.fromW + 'px';
      sw.style.height = it.fromH + 'px';
      const W = Math.max(it.fromW, it.toW) + 'px';
      const out = Object.assign(document.createElement('span'), { className: 'out', innerHTML: it.from });
      const inn = Object.assign(document.createElement('span'), { className: 'in', innerHTML: it.to });
      out.style.width = inn.style.width = W;
      sw.append(out, inn);
      it.el.replaceChildren(sw);
      it.box = sw;
    });
    document.body.offsetWidth; // the old sizes in place before they change
    items.forEach(it => {
      const t = `${SWEEP}s cubic-bezier(0.55, 0, 0.35, 1) ${it.delay.toFixed(3)}s`;
      it.box.style.transition = `width ${t}, height ${t}`;
      it.box.style.width = it.toW + 'px';
      it.box.style.height = it.toH + 'px';
    });
    // Then plain text again, at the size the boxes have come to.
    settle = setTimeout(done, (SPREAD + SWEEP) * 1000 + 50);
  };
})();

// The card that covers X and the small countdown. Also drawn inside the fake X in setup and in the trailer.
globalThis.Xhale = globalThis.Xhale || {};

(() => {
  const CSS = `
  :host { all: initial; }
  * { box-sizing: border-box; }
  .veil, .pill { font: 400 17px/1.5 system-ui, sans-serif; color: #f4f6f9; z-index: 2147483647; }
  .veil { position: fixed; inset: 0; display: grid; place-items: center; padding: 24px; background: #0c0c10f2; }
  .card { max-width: 420px; display: grid; justify-items: start; zoom: var(--zoom, 1); }
  .card svg { width: 88px; height: 88px; margin-bottom: 20px; }
  h2 { font-size: 34px; line-height: 1.15; letter-spacing: -.035em; font-weight: 800; margin: 0 0 8px; text-wrap: balance; }
  p { margin: 0 0 28px; color: #a3a9b5; }
  .row { display: flex; gap: 10px; flex-wrap: wrap; }
  button { font: 600 15px/1 system-ui, sans-serif; border: 0; border-radius: 99px; padding: 14px 20px; cursor: pointer; background: #ffffff1a; color: inherit; }
  button.main { background: #32beff; color: #0c0c10; }
  .foot { margin: 24px 0 0; font-size: 15px; }
  button.link { padding: 4px 2px; border-radius: 4px; background: none; color: #f4f6f9; text-decoration: underline; text-underline-offset: 3px; }
  button:hover { filter: brightness(1.12); }
  button:focus-visible { outline: 3px solid #ff3385; outline-offset: 3px; }
  .pill { position: fixed; right: 20px; bottom: var(--up, 20px); zoom: var(--zoom, 1); display: flex; align-items: center; gap: 8px; padding: 7px 14px 7px 8px; border-radius: 99px;
    background: #0c0c10; box-shadow: 0 0 0 1px #ffffff26, 0 6px 20px #0003; font-size: 15px; font-weight: 650; line-height: 24px; font-variant-numeric: tabular-nums; pointer-events: none; }
  .pill svg { width: 24px; height: 24px; }
  .pill.soon { background: #ff3385; }
  :host([inside]) > :is(.veil, .pill) { position: absolute; z-index: 5; }`;

  const minutes = (n) => `${n} minute${n === 1 ? '' : 's'}`;

  /** What each card says. The first button is the main one. */
  Xhale.CARDS = {
    ask: () => ({
      title: 'Just scrolling?',
      text: 'Pick a time, so you don’t have to keep track.',
      buttons: [...Xhale.LOOKS.map((m) => [`look-${m}`, `${m} min`]), ['stay', 'No timer']],
      foot: ['Only here to post?', 'write', 'Just write'],
    }),
    up: (spent) => ({
      title: `That was ${minutes(spent)}`,
      text: 'Back to what you were doing.',
      buttons: [['leave', 'Leave X'], ['more', `${minutes(Xhale.MORE)} more`], ['stay', 'I’m staying']],
    }),
    wrote: () => ({
      title: 'Done writing?',
      text: 'The feed can wait.',
      buttons: [['leave', 'Leave X'], ['write', 'Write another'], ['read', 'Show the feed']],
    }),
    limit: (limit) => ({
      title: `That’s your ${minutes(limit)}`,
      text: 'X will still be here tomorrow.',
      buttons: [['leave', 'Leave X'], ['extra', '5 more minutes'], ['off', 'Don’t remind me today']],
    }),
  };

  Xhale.countdown = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

  const cardHtml = ({ title, text, buttons, foot }) => `
<div class="veil" role="dialog" aria-modal="true" aria-labelledby="t"><div class="card">
  ${Xhale.logoSvg('xhale')}
  <h2 id="t">${title}</h2>
  <p>${text}</p>
  <div class="row">${buttons.map(([id, name], i) => `<button data-do="${id}"${i ? '' : ' class="main"'}>${name}</button>`).join('')}</div>${foot ? `
  <p class="foot">${foot[0]} <button class="link" data-do="${foot[1]}">${foot[2]}</button></p>` : ''}
</div></div>`;

  const pillHtml = (seconds) => `<div class="pill${seconds <= 30 ? ' soon' : ''}">${Xhale.logoSvg('xhale')}<span>${Xhale.countdown(seconds)}</span></div>`;

  /** Fills an element with a card (`kind` from Xhale.CARDS), a countdown (`kind` "pill"), or nothing. */
  Xhale.drawCard = (host, kind, value) => {
    const root = host.shadowRoot ?? host.attachShadow({ mode: 'open' });
    root.innerHTML = kind ? `<style>${CSS}</style>${kind === 'pill' ? pillHtml(value) : cardHtml(Xhale.CARDS[kind](value))}` : '';
    return root;
  };
})();

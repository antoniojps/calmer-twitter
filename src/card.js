// The card that covers X, the small countdown and the breather. Also drawn inside the fake X in setup and in the trailer.
globalThis.Xhale = globalThis.Xhale || {};

(() => {
  /** Six slow breaths, out for longer than in. In seconds, `ready` is the pause before the first. */
  const { ready, inn, out, times } = (Xhale.BREATH = { ready: 3, inn: 4, out: 6, times: 6 });
  const breath = inn + out;
  Xhale.BREATH.total = ready + breath * times;
  const turn = (100 * inn) / breath; // where in a breath it turns, in %

  // The X that breathes. Three of them in each other, each made of two bars that start as a dot.
  const X = `.x { position: relative; width: var(--x, min(360px, 44vh)); aspect-ratio: 1; margin-bottom: 36px; }
  .x i { position: absolute; inset: 0; margin: auto; width: 100%; height: 26%; border-radius: 99px; background: var(--color, #32beff); rotate: 45deg; animation: open ${breath}s var(--wait, ${ready}s) var(--times, ${times}) both; }
  .x i:nth-child(even) { rotate: -45deg; }
  .x b { position: absolute; inset: 0; opacity: .22; animation: grow ${breath}s var(--wait, ${ready}s) var(--times, ${times}) both; }
  .x b + b { inset: 17%; opacity: .4; }
  .x b + b + b { inset: 32%; opacity: 1; }
  @keyframes open { 0%, 100% { width: 26%; animation-timing-function: cubic-bezier(.4, 0, .3, 1); } ${turn}% { width: 100%; animation-timing-function: cubic-bezier(.4, 0, .4, 1); } }
  @keyframes grow { 0%, 100% { scale: .8; } ${turn}% { scale: 1; } }
  @media (prefers-reduced-motion: reduce) {
    .x i { animation: none; }
    .x b { animation-name: glow; }
    @keyframes glow { 0%, 100% { opacity: .1; } }
  }`;
  const xHtml = `<b><i></i><i></i></b>`.repeat(3);
  /** That X on its own, breathing for as long as it is there. Its size is --x, its colour --color. */
  Xhale.breathingX = () => `<style>${X}</style><div class="x" style="--wait: 0s; --times: infinite" aria-hidden="true">${xHtml}</div>`;

  const CSS = `
  :host { all: initial; }
  * { box-sizing: border-box; }
  .veil, .pill { font: 400 17px/1.5 system-ui, sans-serif; color: #f4f6f9; z-index: 2147483647; }
  .veil { position: fixed; inset: 0; display: grid; place-items: center; padding: 24px; background: #0c0c10f2; }
  :host(:not([inside])) .veil.late { animation: late 1s cubic-bezier(.4, 0, .4, 1); }
  :host(:not([inside])) .late .card { animation: late .7s .6s cubic-bezier(.4, 0, .4, 1) backwards; } /* first the light goes down */
  @keyframes late { from { opacity: 0; } }
  .card { max-width: 420px; display: grid; justify-items: start; zoom: var(--zoom, 1); }
  .card svg { width: 76px; height: 78px; margin-bottom: 22px; }
  h2 { font-size: 34px; line-height: 1.15; letter-spacing: -.035em; font-weight: 800; margin: 0 0 8px; text-wrap: balance; }
  p { margin: 0 0 28px; color: #a3a9b5; }
  .row { display: flex; gap: 10px; flex-wrap: wrap; }
  button { font: 600 15px/1 system-ui, sans-serif; border: 0; border-radius: 99px; padding: 14px 20px; cursor: pointer; background: #ffffff1a; color: inherit; }
  button.main { background: #32beff; color: #0c0c10; }
  .foot { margin: 24px 0 0; font-size: 15px; }
  .hidden { margin: 20px 0 0; font-size: 13px; color: #8d93a0; }
  .foot + .hidden { margin-top: 10px; }
  button.link { padding: 4px 2px; border-radius: 4px; background: none; color: #f4f6f9; text-decoration: underline; text-underline-offset: 3px; }
  button:hover { filter: brightness(1.12); }
  button:focus-visible { outline: 3px solid #ff3385; outline-offset: 3px; }
  .pill { position: fixed; right: 20px; bottom: var(--up, 20px); zoom: var(--zoom, 1); display: flex; align-items: center; gap: 8px; padding: 7px 14px 7px 8px; border-radius: 99px;
    background: #0c0c10; box-shadow: 0 0 0 1px #ffffff26, 0 6px 20px #0003; font-size: 15px; font-weight: 650; line-height: 24px; font-variant-numeric: tabular-nums; pointer-events: none; }
  .pill svg { width: 24px; height: 24px; }
  .pill.soon { background: #ff3385; }
  .veil.calm { background: #0c0c10; outline: none; }
  .breath { display: grid; justify-items: center; zoom: var(--zoom, 1); }
  ${X}
  .say { display: grid; justify-items: center; text-align: center; height: 84px; }
  .say > * { grid-area: 1 / 1; margin: 0; }
  .say h2 { margin-bottom: 8px; }
  .say p { margin: 0; }
  .say .ready { animation: ready ${ready}s both; }
  .say .in { animation: in ${breath}s ${ready}s ${times} both; }
  .say .out { animation: out ${breath}s ${ready}s ${times} both; }
  @keyframes ready { 0%, 100% { opacity: 0; } 12%, 88% { opacity: 1; } }
  @keyframes in { 0%, ${turn}%, 100% { opacity: 0; } 5%, ${turn - 5}% { opacity: 1; } }
  @keyframes out { 0%, ${turn}%, 100% { opacity: 0; } ${turn + 5}%, 94% { opacity: 1; } }
  .calm button { margin-top: 36px; color: #a3a9b5; }
  :host([inside]) > :is(.veil, .pill) { position: absolute; z-index: 5; }`;

  const minutes = (n) => `${n} minute${n === 1 ? '' : 's'}`;

  const CALMER = 'You missed nothing';
  /** `breather` is "offer", "done" when one just ended, or nothing to leave it out. */
  const breatherLink = (breather) =>
    breather && (breather === 'done' ? ['One more?', 'breathe', 'Breathe again'] : ['Scrolling can wait.', 'breathe', 'Breathe']);

  /** What each card says. The first button is the main one. */
  Xhale.CARDS = {
    ask: () => ({
      title: 'Just scrolling?',
      text: 'Pick a time, so you don’t have to keep track.',
      buttons: [...Xhale.LOOKS.map((m) => [`look-${m}`, `${m} min`]), ['stay', 'No timer']],
      foot: ['Only here to post?', 'write', 'Just write'],
    }),
    up: (spent, breather, hidden) => ({
      soft: breather !== 'done', // it comes over the page slowly
      title: breather === 'done' ? CALMER : `That was ${minutes(spent)}`,
      hidden,
      text: 'Back to what you were doing.',
      buttons: [['leave', 'Leave X'], ['more', `${minutes(Xhale.MORE)} more`], ['stay', 'I’m staying']],
      foot: breatherLink(breather),
    }),
    wrote: () => ({
      title: 'Done writing?',
      text: 'The feed can wait.',
      buttons: [['leave', 'Leave X'], ['write', 'Write another'], ['read', 'Show the feed']],
    }),
    limit: (limit, breather, hidden) => ({
      soft: breather !== 'done',
      title: breather === 'done' ? CALMER : `That’s your ${minutes(limit)}`,
      hidden,
      text: 'X will still be here tomorrow.',
      buttons: [['leave', 'Leave X'], ['extra', '5 more minutes'], ['off', 'Don’t remind me today']],
      foot: breatherLink(breather),
    }),
  };

  Xhale.countdown = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

  const cardHtml = ({ title, hidden, text, buttons, foot, soft }) => `
<div class="veil${soft ? ' late' : ''}" role="dialog" aria-modal="true" aria-labelledby="t"><div class="card">
  <svg viewBox="2.6 2.3 18.8 19.4" aria-hidden="true">${Xhale.bigX()}</svg>
  <h2 id="t">${title}</h2>
  <p>${text}</p>
  <div class="row">${buttons.map(([id, name], i) => `<button data-do="${id}"${i ? '' : ' class="main"'}>${name}</button>`).join('')}</div>${foot ? `
  <p class="foot">${foot[0]} <button class="link" data-do="${foot[1]}">${foot[2]}</button></p>` : ''}${hidden ? `
  <p class="hidden">${hidden}</p>` : ''}
</div></div>`;

  /** `title` is what it says before the first breath. */
  const breatheHtml = (title = 'Scrolling can wait') => `
<div class="veil calm" role="dialog" aria-modal="true" tabindex="-1" aria-label="Breathe in for ${inn} seconds and out for ${out}, ${times} times."><div class="breath">
  <div class="x" aria-hidden="true">${xHtml}</div>
  <div class="say" aria-hidden="true"><div class="ready"><h2>${title}</h2><p>Breathe with the X.</p></div><h2 class="in">Breathe in</h2><h2 class="out">Breathe out</h2></div>
  <button data-do="stop">Stop</button>
</div></div>`;

  const pillHtml = (seconds) => `<div class="pill${seconds <= 30 ? ' soon' : ''}">${Xhale.logoSvg('xhale')}<span>${Xhale.countdown(seconds)}</span></div>`;

  const special = { pill: pillHtml, breathe: breatheHtml };

  /** Fills an element with a card (`kind` from Xhale.CARDS), a countdown ("pill"), a breather ("breathe"), or nothing. */
  Xhale.drawCard = (host, kind, ...values) => {
    const root = host.shadowRoot ?? host.attachShadow({ mode: 'open' });
    root.innerHTML = kind ? `<style>${CSS}</style>${special[kind]?.(...values) ?? cardHtml(Xhale.CARDS[kind](...values))}` : '';
    return root;
  };
})();

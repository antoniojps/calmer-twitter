// A small fake X that reacts to settings. Used by the setup page (and the trailer).
globalThis.Xhale = globalThis.Xhale || {};

(() => {
  const ICONS = {
    home: '<path d="M4 10.5 12 4l8 6.5V20h-5.5v-5.5h-5V20H4z"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
    bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5h4"/>',
    follow: '<circle cx="10" cy="8" r="3.5"/><path d="M3.5 20c.4-4 3-6 6.5-6s6.1 2 6.5 6M19 8v6M16 11h6"/>',
    chat: '<path d="M12 4c4.7 0 8.5 3.2 8.5 7.5S16.7 19 12 19c-1.2 0-2.3-.2-3.3-.6L4 20l1.3-4A7 7 0 0 1 3.5 11.5C3.5 7.2 7.3 4 12 4z"/>',
    calls: '<path d="M8.5 4.5H6A1.8 1.8 0 0 0 4.2 6.3C4.2 14 10 19.8 17.7 19.8a1.8 1.8 0 0 0 1.8-1.8v-2.5l-4-1.7-1.7 1.7c-2.5-1-4.3-2.8-5.3-5.3l1.7-1.7z"/>',
    grok: '<path d="M18.5 9.5A7 7 0 1 0 17 17M8 16 20.5 3.5"/>',
    premium: '<path d="m12 3.5 2.3 1.9 3-.2.7 2.9 2.5 1.6L19.4 12.5l1.1 2.8-2.5 1.6-.7 2.9-3-.2L12 21.5l-2.3-1.9-3 .2-.7-2.9-2.5-1.6 1.1-2.8-1.1-2.8L6 8.1l.7-2.9 3 .2z"/><path d="m9 12.5 2.2 2.2 4-4.4"/>',
    history: '<path d="M6 4h12v16.5l-6-4-6 4z"/>',
    studio: '<path d="M5 19c1-4 2-6 4-8 3-4 7-6 11-6 0 4-2 8-6 11-2 2-4 3-8 4zM9 11l4 4"/>',
    articles: '<path d="M6 4h12v16H6zM9 8.5h6M9 12h6M9 15.5h3"/>',
    person: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c.6-4.5 3.5-6.5 7.5-6.5s6.9 2 7.5 6.5"/>',
    reply: '<path d="M12 4.5c4.5 0 8 3 8 7s-3.5 7-7 7v2.5c-4-1.8-9-4.5-9-9.5 0-4 3.5-7 8-7z"/>',
    repost: '<path d="M7 18V7.5L4 10.5M7 7l3 3.5M17 6v10.5l3-3M17 17l-3-3.5M10.5 6H17M7 18h6.5"/>',
    like: '<path d="M12 20C6 16 3.5 12.5 3.5 9A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8.5 2c0 3.5-2.5 7-8.5 11z"/>',
    save: '<path d="M7 4.5h10v15l-5-3.5-5 3.5z"/>',
    views: '<path d="M6 20v-6M12 20V5M18 20v-10"/>',
  };
  const X = '<path fill="currentColor" d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.080l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>';

  const icon = (id) => `<svg class="i" viewBox="0 0 24 24">${ICONS[id]}</svg>`;
  Xhale.logoMark = (id) => `<svg viewBox="0 0 24 24">${id === 'x' ? X : id === 'none' ? '' : Xhale.LOGOS[id]()}</svg>`;

  const NAV = [
    ['home', 'Home'], ['search', 'Explore', 'navExplore'], ['bell', 'Notifications', null, '9'], ['follow', 'Follow', 'navFollow'],
    ['chat', 'Chat', 'navChat', '3'], ['calls', 'Calls', 'navCalls'], ['grok', 'Grok', 'grok', ' '], ['premium', 'Premium', 'premium'],
    ['history', 'History', 'navHistory'], ['studio', 'Creator Studio', 'navStudio'], ['articles', 'Articles', 'navArticles'], ['person', 'Profile'],
  ];

  const ROAD = `<svg class="pic" viewBox="0 0 400 190" preserveAspectRatio="xMidYMid slice"><path fill="#f3cfa6" d="M0 0h400v190H0z"/><circle class="sun" cx="292" cy="70" r="24" fill="#fff3dc"/><path fill="#c98d79" d="m0 104 70-42 66 34 74-52 88 56 102-30v120H0z"/><path fill="#7f6473" d="m0 130 96-32 98 30 96-22 110 26v58H0z"/><path fill="#3f4a5a" d="M0 150c120-14 280-14 400 0v40H0z"/><path fill="#e9dcc7" d="m196 146 8 0 34 44h-76z"/></svg>`;
  const BLOBS = `<svg class="pic" viewBox="0 0 400 150" preserveAspectRatio="xMidYMid slice"><path fill="#5a2fc2" d="M0 0h400v150H0z"/><circle cx="90" cy="120" r="96" fill="#ff4fa3"/><circle cx="300" cy="24" r="104" fill="#21d4c5"/><circle cx="214" cy="104" r="58" fill="#ffd23f"/></svg>`;

  const POSTS = [
    { who: 'Maya Lind', at: 'mayalind', t: '12m', c: '#c0694e', text: 'Finally fixed the squeaky door. It took four years and one drop of oil.', n: [14, 6, 312, '9.1K'] },
    { part: 'alarm', who: 'Doom Desk', at: 'doomdesk', t: '18m', c: '#5b5f66', text: '🚨 BREAKING: Everything is slightly worse than it was ten minutes ago.', n: ['3K', '2.2K', '5K', '2.4M'] },
    { part: 'ads', who: 'VaultMaxx', at: 'vaultmaxx', t: 'Ad', c: '#111', text: 'Your savings are ASLEEP. Wake them up.', extra: '<div class="banner"><b>Earn up to 900%*</b><span>*Up to</span><i>Get started</i></div>', n: [2, 1, 9, '4.2M'] },
    { part: 'bait', note: 'Hidden: looks like engagement bait. Show it', who: 'Chad Growth', at: 'chadgrowth', t: '1h', c: '#2f6b3c', text: 'I made $48,212 in my sleep.\n\nComment “SLEEP” and I’ll DM you the playbook.', n: ['2.1K', 804, '3.3K', '1.8M'] },
    { who: 'Jonas Reed', at: 'jonasreed', t: '2h', c: '#3d6f8e', text: 'Took the long way home.', extra: `<div class="clip">${ROAD}<b></b></div>`, n: [5, 11, 428, '12K'] },
    { part: 'reposts', by: 'Tom', who: 'Hot Takes Daily', at: 'hottakes', t: '3h', c: '#b3261e', text: 'Soup is just wet salad and nobody is ready for this conversation.', n: ['4K', '1.2K', '9K', '3M'] },
    { part: 'ai', who: 'Dreamfeed', at: 'dreamfeed', t: '4h', c: '#7a3fd0', text: 'She baked this at 104 years old and nobody congratulated her.', extra: `${BLOBS}<small>Made with AI</small>`, n: [320, 91, '6K', '880K'] },
    { who: 'Ines Prado', at: 'inesprado', t: '5h', c: '#8a7a2e', text: 'My neighbour has started naming the pigeons. The big one is Kevin.', n: [21, 30, 690, '15K'] },
    { who: 'Sam Okoro', at: 'samokoro', t: '6h', c: '#46606b', text: 'Shipped it. Closing the laptop. Going outside to look at a tree.', n: [8, 4, 201, '6K'] },
  ];

  const attr = (part) => (part ? ` data-part="${part}"` : '');
  const count = (i, v) => `<span>${icon(i)}<em data-part="counts">${v}</em></span>`;

  const post = (p) => `
<div class="fold"${attr(p.part)}><div>
  <article>
    <div class="av" style="background:${p.c}">${p.who[0]}</div>
    <div class="body">
      ${p.by ? `<div class="by">${icon('repost')}${p.by} reposted</div>` : ''}
      <div class="top"><b>${p.who}</b><span>@${p.at} · ${p.t}</span></div>
      <p>${p.text}</p>${p.extra ?? ''}
      <div class="acts">${count('reply', p.n[0])}${count('repost', p.n[1])}${count('like', p.n[2])}<span data-part="views">${icon('views')}<em>${p.n[3]}</em></span><span class="end"><span data-part="grok">${icon('grok')}</span>${icon('save')}</span></div>
    </div>
  </article></div></div>${p.note ? `<div class="fold note gone" data-note="${p.part}"><div><span>${p.note}</span></div></div>` : ''}`;

  const card = (part, title, rows) => `<div class="fold"${attr(part)}><div><section><h4>${title}</h4>${rows}</section></div></div>`;

  const HTML = `
<nav>
  <div class="logo"></div>
  ${NAV.map(([i, name, part, badge]) => `<div class="fold"${attr(part)}><div><a>${icon(i)}${badge ? `<sup data-part="badges">${badge}</sup>` : ''}<span>${name}</span></a></div></div>`).join('')}
  <div class="postbtn">Post</div>
</nav>
<main>
  <header><div data-part="forYou"><b>For you</b></div><div class="following"><b>Following</b></div></header>
  <div class="box"><div class="av"></div><p>What’s happening?</p><b>Post</b></div>
  ${POSTS.map(post).join('')}
</main>
<aside>
  <div class="find">${icon('search')}Search</div>
  ${card('premium', 'Subscribe to Premium', '<p>Get rid of the ads we put here.</p><i>Subscribe</i>')}
  ${card('news', 'Today’s News', '<p><b>Local man refreshes feed, finds feed</b><span>2h ago · 16K posts</span></p><p><b>Experts agree to keep disagreeing</b><span>5h ago · 9K posts</span></p>')}
  ${card('trends', 'What’s happening', '<p><span>Trending</span><b>#MondayMotivation</b></p><p><span>Politics · Trending</span><b>Everyone Is Wrong</b></p><p><span>Trending</span><b>Soup</b></p>')}
  ${card('suggestions', 'Who to follow', '<p><b>Chad’s Brother</b><span>@bradgrowth</span></p><p><b>A Brand</b><span>@brand</span></p>')}
  <div class="fold" data-part="footer"><div><small>Terms · Privacy · Cookies · Ads info</small></div></div>
</aside>
<div class="dock"><span data-part="grok">${icon('grok')}</span><span data-part="chatButton">${icon('chat')}</span></div>`;

  Xhale.createMock = (el) => {
    el.classList.add('mock');
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = HTML;
    let logo = null;
    return (s) => {
      for (const part of el.querySelectorAll('[data-part]')) part.classList.toggle('gone', s.on && s.hide[part.dataset.part]);
      for (const note of el.querySelectorAll('[data-note]')) note.classList.toggle('gone', !(s.on && s.notes && s.hide[note.dataset.note]));
      el.classList.toggle('writer', Boolean(s.on && s.hide.feed));
      el.classList.toggle('still', Boolean(s.on && s.hide.autoplay));
      el.querySelector('.following').classList.toggle('active', s.on && s.hide.forYou);
      const next = s.on ? s.logo : 'x';
      if (next !== logo) el.querySelector('.logo').innerHTML = `<i>${Xhale.logoMark(next)}</i>`;
      logo = next;
    };
  };
})();

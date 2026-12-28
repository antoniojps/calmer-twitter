// Runs inside the page itself, because only there can X's own play() calls be seen.
// X starts videos by calling play() with no click behind it. Those calls get the same answer
// a browser gives when autoplay is blocked, so X leaves its normal play button on the video.
// content.js switches this on with <html data-xhale-still>.
(() => {
  const RECENT = 1000; // how long after a click a play() still counts as yours
  const nativePlay = HTMLMediaElement.prototype.play;
  const chosen = new WeakSet(); // videos you started and have not paused
  let tap = null;

  const isOn = () => document.documentElement?.hasAttribute('data-xhale-still');

  const covers = (video, { x, y }) => {
    const r = video.getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  };

  const onTap = (event) => {
    if (!event.isTrusted || (event.type === 'keydown' && event.key !== 'Enter' && event.key !== ' ')) return;
    const target = event.composedPath()[0];
    let point = { x: event.clientX, y: event.clientY };
    // Keys, and clicks made with a key, have no position: use the middle of the focused button.
    if (event.type === 'keydown' || (event.type === 'click' && event.detail === 0)) {
      const r = target.getBoundingClientRect?.();
      if (!r) return;
      point = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }
    const videos = [...document.querySelectorAll('video')].filter((v) => covers(v, point));
    tap = { at: performance.now(), target, point, videos };
  };
  for (const type of ['pointerdown', 'pointerup', 'click', 'keydown']) addEventListener(type, onTap, true);

  const tapped = (video) => {
    if (!tap || performance.now() - tap.at > RECENT) return false;
    // Some players only add their video after the click.
    return tap.videos.length ? tap.videos.includes(video) : tap.target.isConnected && covers(video, tap.point);
  };

  const mayPlay = (video) =>
    !isOn() ||
    !(video instanceof HTMLVideoElement) ||
    video.srcObject || // calls and screen sharing
    (video.closest('[role="dialog"]') && !video.closest('[role="article"]')) || // the viewer you opened, not the replies next to it
    chosen.has(video) ||
    tapped(video);

  HTMLMediaElement.prototype.play = function play() {
    if (!mayPlay(this)) return Promise.reject(new DOMException('Autoplay is off', 'NotAllowedError'));
    if (tapped(this)) chosen.add(this);
    return nativePlay.call(this);
  };

  // Once paused, a video needs a new click, or X restarts it with sound when you scroll back.
  // A loop pauses at its end before starting over, so that one stays chosen.
  const forget = ({ target }) => {
    if (target instanceof HTMLVideoElement && !target.ended) chosen.delete(target);
  };
  addEventListener('pause', forget, true);
  addEventListener('emptied', forget, true);

  // Switching this on also stops what is already playing by itself. Sound means you chose it.
  new MutationObserver(() => {
    if (!isOn()) return;
    for (const video of document.querySelectorAll('video')) if (!video.paused && video.muted && !mayPlay(video)) video.pause();
  }).observe(document, { attributes: true, subtree: true, attributeFilter: ['data-xhale-still'] });
})();

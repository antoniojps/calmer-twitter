// Spots posts that ask for something and offer something back: comment for a file,
// repost to win, repost to vote. Questions and most hooks are left alone.
// It is a guess, and missing one is better than hiding a good post.
globalThis.Xhale = globalThis.Xhale || {};

(() => {
  const TRADES = [
    // Comment a word, get a file.
    /\b(comment|reply|drop)\b[^\n]{1,60}?\b(i|we)(['’]?ll| will) (send|dm|message|share|give|drop|email)\b/i,
    /\b(?:[Cc]omment|COMMENT|[Rr]eply|REPLY) (?:with )?(?:the word )?(?:["“'‘][^"”'’\n]{1,30}["”'’]|#\w+|[A-Z]{3,}\b)(?! to (every|all))/,
    /\b(like|rt|retweet|repost|follow)\b\s*(?:[+&,/]|and)\s*\b(like|rt|retweet|repost|follow|comment|reply)\b[^.]{0,80}\b(send|dm|win|enter|get|free|access|support)\b/i,
    /\b(must be following|make sure you(['’]re| are) following)\b/i,
    /\b(f4f|follow (4|for) follow|follow ?back)\b/i,
    /\bsave (rn|this (post )?(now|before))\b/i,
    /\b([Tt]hanks? me later|THANK ME LATER)\b/, // not "You'll Thank Me Later", a SpaceX barge that is often in the news
    // Repost to vote.
    /\b(rt|retweet|repost) (this )?if\b/i,
    /^like (this )?if (you|u)\b/i,
    /\blike for\b[^\n]{1,40}\b(rt|retweet|repost) for\b/i,
  ];

  const PRIZES = [
    /\bchance (to win|at winning)(?=[!\s])(?! (it|back|over|both|tonight|today|at|in|on|against|and|when|as|games|matches|(a|an|the|another|his|her|their) (\w+ )?(game|match|title|league|championship|cup|race|series|medal|trophy|election|seat|set|point))\b)/i,
    /\b(enter(ed)? (today |now |here )?to win|in the draw|enter (our|the|this) prize draw)\b/i,
    /\b(win|grab|get|for|split) (your |a |the )?share of (the |our |over |up to )*([$€£]?\d|prize|reward)/i,
    /\b(follow|like|rt|retweet|repost|enter|claim|trade)\b[\s\S]{0,200}\bprize pool\b|\bprize pool\b[\s\S]{0,200}\b(follow|like|rt|retweet|repost|enter|claim|trade)\b/i,
    /\bgiveaway\b/i,
    /\bgiving away\b[\s\S]{0,300}\b(to enter|retweet|repost|rt|follow|tag)\b/i,
    /\bgiving away ([$€£]\d|[^\n]{1,140}\b(to|for) (\d+|one|two|three|five|ten|somebody|someone|anyone|whoever|people)\b)/i,
    /\bgiving (away )?(x )?premium to\b/i,
  ];
  // A prize that is over, a charity's, or a warning about fake ones.
  const NO_PRIZE = /\b(congrat\w*|we have a winner|giveaway winners?|winners? of|for winning|won(?!['’]t)|scam\w*|foundation|charity)\b/i;

  Xhale.isBait = (text) =>
    Boolean(text) && (TRADES.some((sign) => sign.test(text)) || (PRIZES.some((sign) => sign.test(text)) && !NO_PRIZE.test(text)));

  // Emotional bait: news that opens with an alarm for a label: "BREAKING:", "🚨 JUST IN:", "SITUATION DETECTED:".
  // The colon is what makes it a label, so "breaking changes" and "just in time" stay.
  // Shops write "Just in: a new book", so that one has to shout.
  const ALARMS = [
    /^[^\p{L}\p{N}@#$]*(breaking( news)?|situation (detected|developing|updated?|alert)|urgent)[\s\p{Extended_Pictographic}\p{RI}\uFE0F]*:/iu,
    /^[^\p{L}\p{N}@#$]*(JUST IN|ALERT|DEVELOPING|SITUATION)[\s\p{Extended_Pictographic}\p{RI}\uFE0F]*:/u,
    /^[^\p{L}\p{N}]*🚨[^\p{L}\p{N}@#$]*(HUGE|BIG|MASSIVE|IMPORTANT|WARNING|INSANE|SHOCKING|HAPPENING NOW)\s*:/u, // only after a siren
  ];
  Xhale.isAlarm = (text) => Boolean(text) && ALARMS.some((sign) => sign.test(text));

  /** Builds a matcher for whole words and phrases, or null when there are none. */
  Xhale.wordMatcher = (words) => {
    if (!words.length) return null;
    const list = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
    return new RegExp(`(?<![\\p{L}\\p{N}_])(?:${list})(?![\\p{L}\\p{N}_])`, 'iu');
  };
})();

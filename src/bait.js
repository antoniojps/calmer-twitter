// Spots posts written to farm replies. It is a guess, so one clear trade is needed
// ("comment X and I'll send it") or two softer signs together.
globalThis.Xhale = globalThis.Xhale || {};

(() => {
  const CLEAR = 2;
  const HINT = 1;

  const SIGNS = [
    // Do something, get something.
    [CLEAR, /\b(comment|reply|type|drop|say)\b[^\n]{1,60}?\b((i|we)(['’]?ll| will) (send|dm|message|share|give|drop|email)|and get|to get|to receive)\b/i],
    [CLEAR, /\b(like|rt|retweet|repost|follow)\b\s*(?:[+&,]|and)\s*\b(like|rt|retweet|repost|follow|comment|reply)\b[^.]{0,80}\b(send|dm|win|enter|get|free|access)\b/i],
    [CLEAR, /\b(rt|retweet|repost|like) (this )?if (you|u)\b/i],
    [CLEAR, /\b(must be following|make sure you(['’]re| are) following)\b/i],
    [CLEAR, /\b(f4f|follow (4|for) follow|follow ?back)\b/i],
    [CLEAR, /\b(giveaway|giving away)\b[\s\S]{0,300}\b(to enter|retweet|repost|rt|follow|tag)\b/i],
    // Softer.
    [HINT, /\b(bookmark|save) this\b/i],
    [HINT, /\b(nobody|no one|no-one)(['’]s| is) talking about\b/i],
    [HINT, /\b(let that sink in|read that again)\b/i],
    [HINT, /\bfollow (me|@\w+) for more\b/i],
    [HINT, /\btag (a friend|someone)\b/i],
    [HINT, /\bagree( or disagree)?\?/i],
    [HINT, /\b\d+ (ai )?(tools|prompts|websites|apps|habits|lessons)\b[^\n]{0,80}\b(you|your|feel illegal)\b/i],
    [HINT, /\b(steal|copy) (this|my) (prompt|playbook|template|framework|system)/i],
    [HINT, /\b(thread|🧵|👇)\s*$/iu],
  ];

  /** Lots of one-line paragraphs, each on its own. */
  const isBroetry = (text) => {
    const blocks = text.split(/\n\s*\n/).filter((b) => b.trim());
    return blocks.length >= 6 && blocks.filter((b) => b.length < 80 && !b.includes('\n')).length / blocks.length > 0.8;
  };

  Xhale.isBait = (text) => {
    if (!text) return false;
    let score = isBroetry(text) ? HINT : 0;
    for (const [weight, sign] of SIGNS) {
      if (sign.test(text)) score += weight;
      if (score >= CLEAR) return true;
    }
    return false;
  };

  /** Builds a matcher for whole words and phrases, or null when there are none. */
  Xhale.wordMatcher = (words) => {
    if (!words.length) return null;
    const list = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
    return new RegExp(`(?<![\\p{L}\\p{N}_])(?:${list})(?![\\p{L}\\p{N}_])`, 'iu');
  };
})();

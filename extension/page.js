// Runs in the page itself: LinkedIn keeps a post's ID only in React's data,
// not in the HTML, so this script finds it and writes it on the post card
// as data-nope-post for content.js.
//
// The ID is the post's content URN (urn:li:share:… or urn:li:ugcPost:…). The
// activity URNs are no good: one post has several (the post itself, someone's
// like or comment shown in the feed), and the feed and the post's own page
// show different ones.
(() => {
  const CARD = 'div[role="listitem"][componentkey^="update-card-focus"]';
  const CONTENT = /urn:li:(share|ugcPost):\d+/;

  // The first content URN in the props of the React components above the card.
  function contentIn(card, depth) {
    const key = Object.keys(card).find((k) => k.startsWith('__reactFiber'));
    let fiber = key && card[key];
    for (let i = 0; fiber && i < depth; i++, fiber = fiber.return) {
      const props = fiber.memoizedProps;
      if (!props || typeof props !== 'object') continue;
      for (const [name, value] of Object.entries(props)) {
        if (name === 'children') continue; // DOM nodes and other posts
        let text;
        try {
          text = JSON.stringify(value);
        } catch {
          continue; // circular
        }
        const found = text?.match(CONTENT);
        if (found) return found[0];
      }
    }
    return null;
  }

  function postOf(card) {
    // In the feed the URN is a few levels up; higher up are the props of the
    // whole feed, with other posts in them.
    const near = contentIn(card, 15);
    if (near || document.querySelectorAll(CARD).length !== 1) return near;
    // A post's own page holds one card, and its URN may sit further up or only
    // in the address (/posts/<author>_<slug>-ugcPost-<id>-<code>).
    const fromUrl = location.pathname.match(/-(share|ugcPost)-(\d+)-/);
    return fromUrl ? `urn:li:${fromUrl[1]}:${fromUrl[2]}` : contentIn(card, 40);
  }

  function scan() {
    for (const card of document.querySelectorAll(`${CARD}:not([data-nope-post])`)) {
      const post = postOf(card);
      if (post) card.setAttribute('data-nope-post', post);
    }
  }

  let queued = false;
  new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      scan();
    });
  }).observe(document.body, { childList: true, subtree: true });
  scan();
})();

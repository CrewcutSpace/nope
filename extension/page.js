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

  // The first content URN in the props of the React components above the card,
  // up to the element that holds other post cards too: from there on the props
  // belong to the whole feed, with other posts in them.
  function contentIn(card) {
    const key = Object.keys(card).find((k) => k.startsWith('__reactFiber'));
    let fiber = key && card[key];
    for (let i = 0; fiber && i < 50; i++, fiber = fiber.return) {
      const node = fiber.stateNode;
      if (node instanceof Element && node.querySelectorAll(CARD).length > 1) break;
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
    // A post's own page holds one card, and its URN may be in the address
    // (/posts/<author>_<slug>-ugcPost-<id>-<code>).
    if (document.querySelectorAll(CARD).length === 1) {
      const fromUrl = location.pathname.match(/-(share|ugcPost)-(\d+)-/);
      if (fromUrl) return `urn:li:${fromUrl[1]}:${fromUrl[2]}`;
    }
    return contentIn(card);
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

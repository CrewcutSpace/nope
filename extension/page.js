// Runs in the page itself: LinkedIn keeps a post's ID only in React's data,
// not in the HTML, so this script finds it and writes it on the post card
// as data-nope-post for content.js.
(() => {
  const CARD = 'div[role="listitem"][componentkey^="update-card-focus"]';
  const URN = /urn:li:(activity|share|ugcPost):(\d+)/g;

  // The URNs in the props of the nearest React component above the card that has any.
  function urnsOf(card) {
    const key = Object.keys(card).find((k) => k.startsWith('__reactFiber'));
    let fiber = key && card[key];
    for (let i = 0; fiber && i < 15; i++, fiber = fiber.return) {
      const props = fiber.memoizedProps;
      if (props && typeof props === 'object') {
        for (const [name, value] of Object.entries(props)) {
          if (name === 'children') continue; // DOM nodes and other posts
          let text;
          try {
            text = JSON.stringify(value);
          } catch {
            continue; // circular
          }
          const found = [...(text || '').matchAll(URN)];
          if (found.length) return found.map((m) => ({ kind: m[1], id: BigInt(m[2]) }));
        }
      }
    }
    return [];
  }

  // A card can hold several activities: the post, and someone's comment or repost of it.
  // The post's activity is created together with its content (share/ugcPost), so its ID
  // is the closest one to the content's ID.
  function postOf(card) {
    const urns = urnsOf(card);
    const activities = urns.filter((u) => u.kind === 'activity').map((u) => u.id);
    if (!activities.length) return null;
    const content = urns.find((u) => u.kind !== 'activity');
    const dist = (a) => (a > content.id ? a - content.id : content.id - a);
    const best = content ? activities.reduce((a, b) => (dist(b) < dist(a) ? b : a)) : activities[0];
    return `urn:li:activity:${best}`;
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

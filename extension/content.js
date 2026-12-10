// Adds the 👎 button to every post card that page.js has marked with its ID,
// next to LinkedIn's own Comment / Repost buttons.
const pending = new Set();
let timer = null;
let thumbIcon = null;
const waitingSince = new WeakMap();
const ICON_WAIT_MS = 2000;

// The action row: React, Comment and Repost are buttons, Send is a link. Found by that
// shape, not by labels, so any UI language works; the header row (… and ✕) has no link.
function actionRow(card) {
  return [...card.querySelectorAll('div')].find((d) => {
    const kids = [...d.children];
    return kids.filter((k) => k.tagName === 'BUTTON').length >= 2 && kids.some((k) => k.tagName === 'A');
  });
}

function render(button, count, mine) {
  button.querySelector('.nope-count').textContent = count ? String(count) : '';
  button.classList.toggle('nope-mine', mine);
  button.setAttribute('aria-pressed', String(mine));
}

function addButton(card) {
  const post = card.getAttribute('data-nope-post');
  const row = actionRow(card);
  if (!row) return;
  const old = row.querySelector('.nope-btn');
  if (old?.dataset.post === post) return;

  // The icon is LinkedIn's own grey thumbs-up from a Like button, turned upside
  // down, so it has the same size, line and colour as the icons next to it.
  // It is taken from any post: on a post you liked the Like icon is the blue one.
  // LinkedIn draws the icons a moment after the row, so wait for one; on a page
  // whose only post you liked there is none, and after a while this row's own
  // Like icon does.
  thumbIcon ||= document.querySelector('svg[id^="thumbs-up-outline"]')?.cloneNode(true);
  let iconSource = thumbIcon;
  if (!iconSource) {
    if (!waitingSince.has(row)) {
      waitingSince.set(row, Date.now());
      setTimeout(scan, ICON_WAIT_MS + 100);
    }
    if (Date.now() - waitingSince.get(row) < ICON_WAIT_MS) return;
    iconSource = row.querySelector('svg');
  }
  old?.remove();

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'nope-btn';
  button.dataset.post = post;
  button.title = 'Nope';
  button.setAttribute('aria-label', 'Nope');
  button.innerHTML = '<span class="nope-inner"><span class="nope-icon"></span><span class="nope-count"></span></span>';
  if (iconSource) {
    const icon = iconSource.cloneNode(true);
    icon.removeAttribute('id');
    button.querySelector('.nope-icon').append(icon);
  } else {
    button.querySelector('.nope-icon').textContent = '👎';
  }
  // The grey of the neighbouring Comment button, so a dark theme matches too.
  const grey = row.querySelector(':scope > button > span');
  if (grey) button.querySelector('.nope-inner').style.color = getComputedStyle(grey).color;
  button.addEventListener('click', async () => {
    const on = !button.classList.contains('nope-mine');
    const res = await chrome.runtime.sendMessage({ type: 'vote', post, on });
    if (!res.error) render(button, res.count, res.mine);
  });
  const buttons = [...row.children].filter((k) => k.tagName === 'BUTTON');
  buttons.at(-1).after(button);

  pending.add(post);
  clearTimeout(timer);
  timer = setTimeout(fetchCounts, 300);
}

// One request for all the posts that appeared on screen in the last moment.
async function fetchCounts() {
  const posts = [...pending].slice(0, 50);
  posts.forEach((p) => pending.delete(p));
  if (pending.size) timer = setTimeout(fetchCounts, 300);
  const res = await chrome.runtime.sendMessage({ type: 'counts', posts });
  if (res.error) return;
  for (const button of document.querySelectorAll('.nope-btn')) {
    const post = button.dataset.post;
    if (posts.includes(post)) render(button, res.counts[post] ?? 0, res.mine.includes(post));
  }
}

function scan() {
  for (const card of document.querySelectorAll('[data-nope-post]')) addButton(card);
}

let queued = false;
new MutationObserver(() => {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    scan();
  });
}).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-nope-post'] });
scan();

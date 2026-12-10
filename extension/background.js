// Talks to the server for the content script: the extension's host permission
// lets it call nope.crewcut.space without CORS.
const API = 'https://nope.crewcut.space/api';

// A random ID made once per install; the server keeps only its hash.
async function installId() {
  const { install } = await chrome.storage.local.get('install');
  if (install) return install;
  const id = crypto.randomUUID();
  await chrome.storage.local.set({ install: id });
  return id;
}

async function call(method, path, body) {
  const res = await fetch(API + path, {
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...body, install: await installId() }),
  });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json();
}

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  const job = msg.type === 'counts' ? call('POST', '/counts', { posts: msg.posts })
    : msg.type === 'vote' ? call('PUT', '/dislike', { post: msg.post, on: msg.on })
    : null;
  if (!job) return false;
  job.then(reply, (e) => reply({ error: String(e) }));
  return true; // the reply comes later
});

# Chrome Web Store listing

What goes into each field of the Developer Dashboard. The ZIP is built from
`extension/` (see README); the images are made from `screenshot.html` and
`promo.html` in this folder.

## Package

- File: `nope-<version>.zip` — the contents of `extension/` without `icons/icon.svg`.

## Store listing

- **Name** (from the manifest): Nope — dislike button
- **Summary** (from the manifest): Adds a dislike button with a shared counter under posts.
- **Category:** Social & Communication
- **Language:** English
- **Icon:** `extension/icons/icon128.png`
- **Screenshot:** `screenshot-1280x800.png`
- **Small promo tile:** `promo-440x280.png`
- **Homepage URL:** https://nope.crewcut.space
- **Support URL:** https://github.com/CrewcutSpace/nope/issues

**Description:**

```
Some posts deserve a like. Some deserve a Nope.

Nope adds a 👎 button under every post on linkedin.com, right next to Like, Comment and Repost. The counter is shared: everyone who has the extension sees how many people disliked the post.

• Click 👎 to dislike a post, click again to take it back.
• One dislike per post per browser.
• Looks like the buttons next to it, in any interface language.

Private by design
• No account, no sign-in, nothing about your profile is read or sent.
• The extension sends only the public ID of a post and a random install ID; the server keeps a one-way hash of it.
• No ads, no analytics, no tracking.

Open source: https://github.com/CrewcutSpace/nope
Privacy policy: https://nope.crewcut.space/privacy

Nope is an independent project and is not affiliated with or endorsed by LinkedIn.
```

## Privacy practices

**Single purpose:**

```
Adds a dislike button with a shared counter under posts on linkedin.com.
```

**Permission justification:**

- `storage`:
  ```
  Keeps a random install ID in the browser, so that one browser can dislike a post only once and can take its dislike back.
  ```
- Host permission `https://nope.crewcut.space/*`:
  ```
  The extension's own server, which stores the dislikes and returns the counts shown under posts.
  ```
- Content scripts on `https://www.linkedin.com/*`:
  ```
  Finds each post on the page, reads its public post ID and adds the dislike button and counter under it.
  ```

**Remote code:** No, I am not using remote code.

**Data usage** — tick:

- **Website content** — the public IDs of the posts on screen, sent to get their counts.
- **User activity** — which posts this browser disliked.

Nothing else: no personally identifiable information, health, financial,
authentication, personal communications, location or web history.

Tick all three certifications: not sold to third parties; not used or
transferred for purposes unrelated to the single purpose; not used to
determine creditworthiness or for lending.

**Privacy policy URL:** https://nope.crewcut.space/privacy

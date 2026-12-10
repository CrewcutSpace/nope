import { createHash } from 'node:crypto';
import { join } from 'node:path';
import Fastify, { type FastifyReply } from 'fastify';
import fastifyStatic from '@fastify/static';
import rateLimit from '@fastify/rate-limit';
import { migrate, pool } from './db.js';

const salt = process.env.NOPE_SALT;
if (!salt) throw new Error('NOPE_SALT is not set');

const app = Fastify({ logger: true });
// Limits count per install, not per IP: the k3s load balancer in front of the
// ingress replaces the client address, so every request comes from the same IP.
// The hook runs after the body is parsed, so the install ID is there to read.
await app.register(rateLimit, {
  max: 120,
  timeWindow: '1 minute',
  hook: 'preHandler',
  keyGenerator: (req) => {
    const install = (req.body as { install?: unknown } | undefined)?.install;
    return isInstall(install) ? install : req.ip;
  },
});

// The post's content URN, the one in its /posts/… link (see extension/page.js).
const isPost = (s: unknown): s is string => typeof s === 'string' && /^urn:li:(share|ugcPost):\d{1,25}$/.test(s);
// The extension makes a random UUID on install and keeps it.
const isInstall = (s: unknown): s is string => typeof s === 'string' && /^[0-9a-f-]{36}$/.test(s);
const voter = (install: string) => createHash('sha256').update(install + salt).digest();
const bad = (reply: FastifyReply, message: string) => reply.code(400).send({ message });

app.get('/healthz', async () => {
  await pool.query('SELECT 1');
  return 'ok';
});

// Counts for the posts on screen, and which of them this install disliked.
app.post<{ Body: { posts: string[]; install: string } }>('/api/counts', async (req, reply) => {
  const { posts, install } = req.body ?? {};
  if (!Array.isArray(posts) || posts.length > 50 || !posts.every(isPost)) return bad(reply, 'bad posts');
  if (!isInstall(install)) return bad(reply, 'bad install');
  const rows = (await pool.query<{ post: string; count: number; mine: boolean }>(
    `SELECT post, count(*)::int AS count, bool_or(voter = $2) AS mine
       FROM dislike WHERE post = ANY($1) GROUP BY post`, [posts, voter(install)])).rows;
  return {
    counts: Object.fromEntries(rows.map((r) => [r.post, r.count])),
    mine: rows.filter((r) => r.mine).map((r) => r.post),
  };
});

// Dislike a post (on = true) or take the dislike back. One per post per install.
app.put<{ Body: { post: string; install: string; on: boolean } }>('/api/dislike', {
  config: { rateLimit: { max: 30, timeWindow: '1 minute' } },
}, async (req, reply) => {
  const { post, install, on } = req.body ?? {};
  if (!isPost(post)) return bad(reply, 'bad post');
  if (!isInstall(install)) return bad(reply, 'bad install');
  await pool.query(on
    ? 'INSERT INTO dislike (post, voter) VALUES ($1, $2) ON CONFLICT DO NOTHING'
    : 'DELETE FROM dislike WHERE post = $1 AND voter = $2', [post, voter(install)]);
  const count = (await pool.query<{ count: number }>('SELECT count(*)::int AS count FROM dislike WHERE post = $1', [post])).rows[0].count;
  return { count, mine: !!on };
});

// The home page and the privacy policy the Chrome Web Store asks for.
await app.register(fastifyStatic, { root: join(process.cwd(), 'server/public'), extensions: ['html'] });

await migrate();
await app.listen({ host: '0.0.0.0', port: Number(process.env.PORT || 3000) });

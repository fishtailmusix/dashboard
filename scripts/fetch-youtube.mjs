// Runs in GitHub Actions (or locally via env vars).
// The YouTube API key is read from YT_API_KEY and is never written to data.json or client code.
import fs from 'node:fs';

const KEY = process.env.YT_API_KEY;
const HANDLE = process.env.YT_HANDLE;
const CID = process.env.YT_CHANNEL_ID;

if (!KEY || (!HANDLE && !CID)) {
  console.error('Set YT_API_KEY and YT_CHANNEL_ID (or YT_HANDLE).');
  process.exit(1);
}

async function api(path, params) {
  const url = new URL('https://www.googleapis.com/youtube/v3/' + path);
  for (const [k, v] of Object.entries({ ...params, key: KEY })) {
    if (v !== undefined && v !== '') url.searchParams.set(k, v);
  }
  const res = await fetch(url);
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error?.message || `YouTube API error (${res.status})`);
  }
  return json;
}

const channelParams = { part: 'snippet,statistics,contentDetails' };
if (CID) channelParams.id = CID;
else channelParams.forHandle = HANDLE;

const channelRes = await api('channels', channelParams);
const c = channelRes.items?.[0];
if (!c) {
  throw new Error('Channel not found. Check YT_CHANNEL_ID or YT_HANDLE.');
}

const channel = {
  id: c.id,
  title: c.snippet.title,
  handle: c.snippet.customUrl || '',
  subs: Number(c.statistics.subscriberCount) || 0,
  hidden: Boolean(c.statistics.hiddenSubscriberCount),
  views: Number(c.statistics.viewCount) || 0,
  count: Number(c.statistics.videoCount) || 0,
  thumb:
    c.snippet.thumbnails?.high?.url ||
    c.snippet.thumbnails?.medium?.url ||
    c.snippet.thumbnails?.default?.url ||
    ''
};

const uploadsId = c.contentDetails?.relatedPlaylists?.uploads;
if (!uploadsId) {
  throw new Error('Uploads playlist not found for this channel.');
}

const ids = [];
let pageToken = '';
do {
  const pl = await api('playlistItems', {
    part: 'contentDetails',
    playlistId: uploadsId,
    maxResults: 50,
    pageToken
  });
  for (const item of pl.items || []) {
    if (item.contentDetails?.videoId) ids.push(item.contentDetails.videoId);
  }
  pageToken = pl.nextPageToken || '';
} while (pageToken && ids.length < 1000);

const videos = [];
for (let i = 0; i < ids.length; i += 50) {
  const r = await api('videos', {
    part: 'snippet,statistics,contentDetails',
    id: ids.slice(i, i + 50).join(',')
  });
  for (const v of r.items || []) {
    videos.push({
      id: v.id,
      title: v.snippet.title,
      date: v.snippet.publishedAt,
      thumb: (v.snippet.thumbnails?.medium || v.snippet.thumbnails?.default)?.url || '',
      views: Number(v.statistics?.viewCount) || 0,
      likes: Number(v.statistics?.likeCount) || 0,
      comments: Number(v.statistics?.commentCount) || 0,
      dur: v.contentDetails?.duration || 'PT0S'
    });
  }
}

let existing = { history: [] };
try {
  existing = JSON.parse(fs.readFileSync('data.json', 'utf8'));
} catch {
  // First run: data.json does not exist yet.
}

const now = Date.now();
const today = new Date(now).toISOString().slice(0, 10);
const snapshot = {
  t: now,
  day: today,
  total: channel.views,
  subs: channel.subs,
  v: Object.fromEntries(videos.map((v) => [v.id, v.views]))
};

// Keep at most one snapshot per UTC day so manual re-runs keep yesterday's baseline intact.
const prevHistory = Array.isArray(existing.history) ? existing.history : [];
const filteredHistory = prevHistory.filter((entry) => {
  const entryDay = entry.day || new Date(entry.t).toISOString().slice(0, 10);
  return entryDay !== today;
});
const history = [...filteredHistory, snapshot].slice(-365);

fs.writeFileSync(
  'data.json',
  JSON.stringify({ updated: now, channel, videos, history })
);

console.log(`Saved ${videos.length} videos and ${history.length} daily snapshots for ${channel.title}.`);

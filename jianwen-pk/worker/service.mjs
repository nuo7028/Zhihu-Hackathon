const demoChannels = new Set(['hot', 'stories', 'knowledge', 'circles', 'follow', 'recommend']);

function httpsUrl(value, domain) {
  if (typeof value !== 'string') return;
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && !url.username && !url.password &&
        (url.hostname === domain || url.hostname.endsWith('.' + domain))) return url.href;
  } catch {}
}

function text(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function count(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : undefined;
}

export function normalize(items) {
  return items.flatMap((raw) => {
    const title = text(raw?.Title);
    const url = httpsUrl(raw?.Url, 'zhihu.com');
    if (!title || !url) return [];
    return [{
      title, url,
      summary: text(raw.ContentText) ?? text(raw.Summary),
      image: httpsUrl(raw.ThumbnailUrl, 'zhimg.com'),
      author: text(raw.AuthorName),
      votes: count(raw.VoteUpCount),
      comments: count(raw.CommentCount),
      favorites: count(raw.FavoriteCount),
      likes: count(raw.LikeCount)
    }];
  });
}

async function searchPosts(secret, query) {
  const url = new URL('https://developer.zhihu.com/api/v1/content/zhihu_search');
  url.search = new URLSearchParams({Query: query, Count: '8'});
  const response = await fetch(url, {
    headers: {
      Authorization: 'Bearer ' + secret,
      'X-Request-Timestamp': String(Math.floor(Date.now() / 1000)),
      'Content-Type': 'application/json'
    },
    redirect: 'error',
    signal: AbortSignal.timeout(12000)
  });
  if (!response.ok) throw new Error('Zhihu HTTP ' + response.status);
  const result = await response.json();
  if (result.Code !== 0 || !Array.isArray(result.Data?.Items)) {
    throw new Error('Zhihu business code ' + (Number.isInteger(result.Code) ? result.Code : 'unknown'));
  }
  return normalize(result.Data.Items);
}

export function createWorker(assets, demoFeeds) {
  return {
    async fetch(request, env) {
      const url = new URL(request.url);
      if (request.method !== 'GET') return new Response(null, {status: 405, headers: {Allow: 'GET'}});
      if (url.pathname === '/api/posts') {
        const channel = url.searchParams.get('channel');
        if (demoChannels.has(channel)) {
          const items = Object.hasOwn(demoFeeds, channel) ? demoFeeds[channel] : [];
          return Response.json({items}, {headers: {'Cache-Control': 'private, max-age=120'}});
        }
        const query = url.searchParams.get('q')?.trim();
        if (channel !== 'search' || !query || query.length > 100) {
          return Response.json({items: []}, {status: 400});
        }
        const answer = url.searchParams.get('answer');
        if (answer !== null && !/^\d{1,24}$/.test(answer)) {
          return Response.json({items: []}, {status: 400});
        }
        try {
          if (!env.ZHIHU_ACCESS_SECRET) throw new Error('Missing runtime secret');
          const items = await searchPosts(env.ZHIHU_ACCESS_SECRET, query);
          const selected = answer === null ? items : items.filter(item =>
            new URL(item.url).pathname.match(/\/answer\/(\d+)\/?$/)?.[1] === answer
          ).map(({votes, comments, favorites, likes}) => ({votes, comments, favorites, likes}));
          return Response.json({items: selected}, {
            headers: {'Cache-Control': answer !== null && selected.length ? 'private, max-age=300' : 'private, no-store'}
          });
        } catch (error) {
          const known = /^(Zhihu (HTTP|business code) (\d+|unknown)|Missing runtime secret)$/;
          const reason = known.test(error.message) ? error.message : error.name;
          console.warn('Zhihu request failed', channel, reason);
          return Response.json({items: []}, {status: 503, headers: {'Cache-Control': 'no-store'}});
        }
      }
      if (!Object.hasOwn(assets, url.pathname)) return new Response(null, {status: 404});
      const [type, body] = assets[url.pathname];
      return new Response(body, {headers: {
        'Content-Type': type + '; charset=utf-8',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, no-cache'
      }});
    }
  };
}

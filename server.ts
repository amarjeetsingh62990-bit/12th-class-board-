import express from 'express';
import { fileURLToPath } from 'url';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import { parseYouTubeUrl } from './src/utils/youtubeUtils.ts';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

interface LiveYouTubeItem {
  videoId: string;
  title: string;
  channelTitle: string;
  channelId?: string;
  channelAvatar?: string;
  duration: string;
  views: string;
  publishedTime?: string;
  thumbnailUrl: string;
  isShort: boolean;
}

interface LiveYouTubeChannelCard {
  channelId: string;
  name: string;
  handle: string;
  subscribers: string;
  avatarUrl: string;
  description: string;
}

function extractYtSearchAndContinuation(
  root: any,
  category: 'all' | 'videos' | 'shorts' | 'music'
): {
  items: LiveYouTubeItem[];
  channels: LiveYouTubeChannelCard[];
  nextToken: string | null;
} {
  const results: LiveYouTubeItem[] = [];
  const channels: LiveYouTubeChannelCard[] = [];
  const seen = new Set<string>();
  const seenChannels = new Set<string>();
  let nextToken: string | null = null;

  const walk = (node: any) => {
    if (!node || typeof node !== 'object') return;

    if (!nextToken) {
      const cirToken = node.continuationItemRenderer?.continuationEndpoint?.continuationCommand?.token;
      if (typeof cirToken === 'string' && cirToken) {
        nextToken = cirToken;
        return;
      }
    }

    if (node.channelRenderer && node.channelRenderer.channelId) {
      const c = node.channelRenderer;
      const cid = String(c.channelId);
      if (!seenChannels.has(cid)) {
        seenChannels.add(cid);
        const name = c.title?.simpleText || c.title?.runs?.[0]?.text || 'YouTube Channel';
        const handle = c.subscriberCountText?.simpleText?.startsWith('@')
          ? c.subscriberCountText.simpleText
          : '';
        const subs =
          c.videoCountText?.simpleText ||
          c.subscriberCountText?.simpleText ||
          '';
        const thumbs = Array.isArray(c.thumbnail?.thumbnails) ? c.thumbnail.thumbnails : [];
        const rawAvatar = thumbs[thumbs.length - 1]?.url || thumbs[0]?.url || '';
        const avatarUrl =
          typeof rawAvatar === 'string' && rawAvatar.startsWith('//')
            ? `https:${rawAvatar}`
            : typeof rawAvatar === 'string'
              ? rawAvatar
              : '';
        const desc = c.descriptionSnippet?.runs?.map((r: any) => r.text).join('') || '';
        channels.push({
          channelId: cid,
          name,
          handle,
          subscribers: subs,
          avatarUrl,
          description: desc,
        });
      }
      return;
    }

    if (node.videoRenderer && node.videoRenderer.videoId) {
      const v = node.videoRenderer;
      const vid = String(v.videoId);
      if (!seen.has(vid)) {
        seen.add(vid);
        const title =
          v.title?.runs?.map((r: any) => r.text).join('') ||
          v.title?.simpleText ||
          'YouTube Video';
        const ownerRun = v.ownerText?.runs?.[0] || v.longBylineText?.runs?.[0];
        const channelTitle = ownerRun?.text || 'YouTube Creator';
        const channelId =
          ownerRun?.navigationEndpoint?.browseEndpoint?.browseId ||
          v.channelThumbnailSupportedRenderers?.channelThumbnailWithLinkRenderer?.navigationEndpoint?.browseEndpoint?.browseId ||
          '';
        const chThumbs =
          v.channelThumbnailSupportedRenderers?.channelThumbnailWithLinkRenderer?.thumbnail?.thumbnails || [];
        const rawChAvatar = chThumbs[chThumbs.length - 1]?.url || chThumbs[0]?.url || '';
        const channelAvatar =
          typeof rawChAvatar === 'string' && rawChAvatar.startsWith('//')
            ? `https:${rawChAvatar}`
            : typeof rawChAvatar === 'string'
              ? rawChAvatar
              : '';
        const duration = v.lengthText?.simpleText || '';
        const views = v.shortViewCountText?.simpleText || v.viewCountText?.simpleText || '';
        const publishedTime = v.publishedTimeText?.simpleText || '';
        const thumbs = Array.isArray(v.thumbnail?.thumbnails) ? v.thumbnail.thumbnails : [];
        const bestThumb = thumbs[thumbs.length - 1]?.url;
        const thumb =
          (typeof bestThumb === 'string' && bestThumb.startsWith('http') ? bestThumb : '') ||
          `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`;
        const navUrl = v.navigationEndpoint?.commandMetadata?.webCommandMetadata?.url || '';
        const isShort = navUrl.includes('/shorts/');

        results.push({
          videoId: vid,
          title,
          channelTitle,
          channelId: channelId || undefined,
          channelAvatar: channelAvatar || undefined,
          duration,
          views,
          publishedTime: publishedTime || undefined,
          thumbnailUrl: thumb,
          isShort,
        });
      }
      return;
    }

    if (node.shortsLockupViewModel) {
      const s = node.shortsLockupViewModel;
      const endpoint = s.onTap?.innertubeCommand?.reelWatchEndpoint;
      const vid = endpoint?.videoId;
      if (vid && !seen.has(vid)) {
        seen.add(vid);
        const rawAccessibility = String(s.accessibilityText || '');
        const title =
          s.overlayMetadata?.primaryText?.content ||
          rawAccessibility.split(',')[0] ||
          'Short Reel';
        const views = s.overlayMetadata?.secondaryText?.content || '';
        const thumbs =
          s.thumbnailViewModel?.image?.sources ||
          endpoint?.thumbnail?.thumbnails ||
          [];
        const bestThumb = thumbs[thumbs.length - 1]?.url;
        const thumb =
          (typeof bestThumb === 'string' && bestThumb.startsWith('http') ? bestThumb : '') ||
          `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`;

        results.push({
          videoId: String(vid),
          title,
          channelTitle: 'Shorts & Reels',
          duration: 'Short',
          views,
          thumbnailUrl: thumb,
          isShort: true,
        });
      }
      return;
    }

    if (node.reelItemRenderer && node.reelItemRenderer.videoId) {
      const r = node.reelItemRenderer;
      const vid = String(r.videoId);
      if (!seen.has(vid)) {
        seen.add(vid);
        const title = r.headline?.simpleText || 'Short Reel';
        const views = r.viewCountText?.simpleText || '';
        const thumbs = r.thumbnail?.thumbnails || [];
        const bestThumb = thumbs[thumbs.length - 1]?.url;
        const thumb =
          (typeof bestThumb === 'string' && bestThumb.startsWith('http') ? bestThumb : '') ||
          `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`;

        results.push({
          videoId: vid,
          title,
          channelTitle: 'Shorts & Reels',
          duration: 'Short',
          views,
          thumbnailUrl: thumb,
          isShort: true,
        });
      }
      return;
    }

    if (Array.isArray(node)) {
      for (const item of node) walk(item);
    } else {
      for (const key of Object.keys(node)) {
        walk(node[key]);
      }
    }
  };

  walk(root);

  if (category === 'shorts') {
    const shortsOnly = results.filter((r) => r.isShort);
    return {
      items: shortsOnly.length > 0 ? shortsOnly : results.map((r) => ({ ...r, isShort: true })),
      channels,
      nextToken,
    };
  }
  if (category === 'videos' || category === 'music') {
    return {
      items: results.filter((r) => !r.isShort),
      channels,
      nextToken,
    };
  }
  return { items: results, channels, nextToken };
}

async function runPublicYouTubeSearchPage(params: {
  query: string;
  category: 'all' | 'videos' | 'shorts' | 'music';
  sp?: string;
  pageToken?: string;
}): Promise<{
  items: LiveYouTubeItem[];
  channels: LiveYouTubeChannelCard[];
  nextPageToken: string | null;
}> {
  const { query, category, sp, pageToken = '' } = params;

  const callContinuation = async (apiKey: string, contToken: string) => {
    const contRes = await fetch(`https://www.youtube.com/youtubei/v1/search?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      },
      body: JSON.stringify({
        context: {
          client: {
            clientName: 'WEB',
            clientVersion: '2.20241201.00.00',
          },
        },
        continuation: contToken,
      }),
    });
    if (!contRes.ok) {
      return {
        items: [] as LiveYouTubeItem[],
        channels: [] as LiveYouTubeChannelCard[],
        nextToken: null as string | null,
      };
    }
    const contJson = await contRes.json();
    return extractYtSearchAndContinuation(contJson, category);
  };

  if (pageToken.startsWith('pub:')) {
    try {
      const decoded = JSON.parse(
        Buffer.from(pageToken.slice('pub:'.length), 'base64url').toString('utf8')
      );
      if (decoded?.k && decoded?.t) {
        const resPage = await callContinuation(String(decoded.k), String(decoded.t));
        const encodedNext =
          resPage.nextToken
            ? `pub:${Buffer.from(
                JSON.stringify({ k: String(decoded.k), t: resPage.nextToken }),
                'utf8'
              ).toString('base64url')}`
            : null;
        return {
          items: resPage.items,
          channels: resPage.channels,
          nextPageToken: encodedNext,
        };
      }
    } catch {
      return { items: [], channels: [], nextPageToken: null };
    }
  }

  const ytSearchUrl = new URL('https://www.youtube.com/results');
  ytSearchUrl.searchParams.set('search_query', query);
  if (sp) {
    ytSearchUrl.searchParams.set('sp', sp);
  }

  const pageRes = await fetch(ytSearchUrl.toString(), {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept-Language': 'en-US,en;q=0.9',
    },
  });

  if (!pageRes.ok) {
    throw new Error('YouTube public search fetch failed');
  }

  const html = await pageRes.text();
  const innertubeApiKey = html.match(/"INNERTUBE_API_KEY":"([^"]+)"/)?.[1] || '';
  const match = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
  if (!match) {
    return { items: [], channels: [], nextPageToken: null };
  }

  let data: any;
  try {
    data = JSON.parse(match[1]);
  } catch {
    return { items: [], channels: [], nextPageToken: null };
  }

  const extracted = extractYtSearchAndContinuation(data, category);
  const nextPageToken =
    innertubeApiKey && extracted.nextToken
      ? `pub:${Buffer.from(
          JSON.stringify({ k: innertubeApiKey, t: extracted.nextToken }),
          'utf8'
        ).toString('base64url')}`
      : null;

  return {
    items: extracted.items,
    channels: extracted.channels,
    nextPageToken,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json());

  let activeAdSensePublisherId = (process.env.ADSENSE_PUBLISHER_ID || '').trim();

  app.post('/api/ads-config', (req, res) => {
    const rawPubId = typeof req.body?.publisherId === 'string' ? req.body.publisherId.trim() : '';
    if (rawPubId && !/^ca-pub-\d{6,24}$/.test(rawPubId)) {
      return res.status(400).json({ error: 'Invalid AdSense Publisher ID format.' });
    }
    activeAdSensePublisherId = rawPubId;
    return res.json({ ok: true, publisherId: activeAdSensePublisherId });
  });

  app.get('/ads.txt', (_req, res) => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    if (!activeAdSensePublisherId) {
      return res
        .status(200)
        .send('# Google AdSense Publisher ID not configured yet in Master Admin -> Ads & Monetization Settings\n');
    }
    const pubToken = activeAdSensePublisherId.replace(/^ca-/, '');
    return res.status(200).send(`google.com, ${pubToken}, DIRECT, f08c47fec0942fa0\n`);
  });

  // Open, Unrestricted Live YouTube Search with Unlimited nextPageToken Pagination & Channel Metadata
  app.get('/api/youtube/search', async (req, res) => {
    try {
      const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim() : '';
      const rawCat = typeof req.query.category === 'string' ? req.query.category.toLowerCase() : 'all';
      const rawPageToken = typeof req.query.pageToken === 'string' ? req.query.pageToken.trim() : '';
      const category: 'all' | 'videos' | 'shorts' | 'music' =
        rawCat === 'videos' || rawCat === 'shorts' || rawCat === 'music' ? rawCat : 'all';

      const effectiveQuery = rawQuery
        ? category === 'shorts' && !rawQuery.toLowerCase().includes('short')
          ? `${rawQuery} #shorts`
          : category === 'music' && !/\b(song|music|audio|lofi)\b/i.test(rawQuery)
            ? `${rawQuery} song music`
            : rawQuery
        : category === 'shorts'
          ? 'trending shorts india'
          : category === 'music'
            ? 'trending hindi music songs 2025 2026'
            : 'trending videos india';

      const ytKey = process.env.YOUTUBE_API_KEY;
      if (ytKey && (!rawPageToken || rawPageToken.startsWith('ytapi:'))) {
        const apiPageToken = rawPageToken.startsWith('ytapi:')
          ? rawPageToken.slice('ytapi:'.length)
          : '';
        const apiUrl = new URL('https://www.googleapis.com/youtube/v3/search');
        apiUrl.searchParams.set('part', 'snippet');
        apiUrl.searchParams.set('type', 'video');
        apiUrl.searchParams.set('videoEmbeddable', 'true');
        apiUrl.searchParams.set('maxResults', '50');
        if (category === 'shorts') {
          apiUrl.searchParams.set('videoDuration', 'short');
        }
        apiUrl.searchParams.set('q', effectiveQuery);
        if (apiPageToken) {
          apiUrl.searchParams.set('pageToken', apiPageToken);
        }
        apiUrl.searchParams.set('key', ytKey);

        const ytRes = await fetch(apiUrl.toString());
        if (ytRes.ok) {
          const data = await ytRes.json();
          const rawItems = Array.isArray(data.items) ? data.items : [];
          const videos: LiveYouTubeItem[] = rawItems
            .map((item: any) => ({
              videoId: item?.id?.videoId || '',
              title: item?.snippet?.title || 'YouTube Video',
              channelTitle: item?.snippet?.channelTitle || 'YouTube Creator',
              channelId: item?.snippet?.channelId || undefined,
              duration: category === 'shorts' ? 'Short' : '',
              views: '',
              publishedTime: item?.snippet?.publishedAt ? String(item.snippet.publishedAt).slice(0, 10) : undefined,
              thumbnailUrl:
                item?.snippet?.thumbnails?.maxres?.url ||
                item?.snippet?.thumbnails?.high?.url ||
                item?.snippet?.thumbnails?.medium?.url ||
                (item?.id?.videoId ? `https://i.ytimg.com/vi/${item.id.videoId}/hqdefault.jpg` : ''),
              isShort: category === 'shorts',
            }))
            .filter((v: LiveYouTubeItem) => Boolean(v.videoId));

          return res.json({
            videos,
            channels: [],
            nextPageToken: data.nextPageToken ? `ytapi:${data.nextPageToken}` : null,
          });
        }
      }

      const sp =
        category === 'videos' || category === 'music'
          ? 'EgIQAQ=='
          : category === 'shorts'
            ? 'EgIYAQ=='
            : undefined;
      const result = await runPublicYouTubeSearchPage({
        query: effectiveQuery,
        category,
        sp,
        pageToken: rawPageToken,
      });

      return res.json({
        videos: result.items,
        channels: result.channels,
        nextPageToken: result.nextPageToken,
      });
    } catch (error) {
      console.error('YouTube search error:', error);
      return res.status(500).json({ error: 'Failed to load YouTube videos.' });
    }
  });

  // In-App YouTube Channel Explorer (Banner, Avatar, Subscribers & Unlimited Channel Videos / Shorts)
  app.get('/api/youtube/channel', async (req, res) => {
    try {
      let channelId = typeof req.query.channelId === 'string' ? req.query.channelId.trim() : '';
      const channelName = typeof req.query.channelName === 'string' ? req.query.channelName.trim() : '';
      const rawTab = typeof req.query.tab === 'string' ? req.query.tab.toLowerCase() : 'videos';
      const tab: 'videos' | 'shorts' = rawTab === 'shorts' ? 'shorts' : 'videos';
      const rawPageToken = typeof req.query.pageToken === 'string' ? req.query.pageToken.trim() : '';

      const extractChannelContent = (root: any, isShortsTab: boolean) => {
        const items: LiveYouTubeItem[] = [];
        const seen = new Set<string>();
        let nextToken: string | null = null;

        const walk = (node: any) => {
          if (!node || typeof node !== 'object') return;
          if (!nextToken) {
            const cirToken = node.continuationItemRenderer?.continuationEndpoint?.continuationCommand?.token;
            if (typeof cirToken === 'string' && cirToken) {
              nextToken = cirToken;
              return;
            }
          }

          const gvr = node.gridVideoRenderer || node.videoRenderer;
          if (gvr && gvr.videoId) {
            const vid = String(gvr.videoId);
            if (!seen.has(vid)) {
              seen.add(vid);
              const title =
                gvr.title?.runs?.map((r: any) => r.text).join('') ||
                gvr.title?.simpleText ||
                'Channel Video';
              const duration = gvr.lengthText?.simpleText || (gvr.thumbnailOverlays || [])
                .map((ov: any) => ov?.thumbnailOverlayTimeStatusRenderer?.text?.simpleText)
                .find(Boolean) || '';
              const views = gvr.shortViewCountText?.simpleText || gvr.viewCountText?.simpleText || '';
              const publishedTime = gvr.publishedTimeText?.simpleText || '';
              const thumbs = Array.isArray(gvr.thumbnail?.thumbnails) ? gvr.thumbnail.thumbnails : [];
              const bestThumb = thumbs[thumbs.length - 1]?.url;
              const thumb =
                (typeof bestThumb === 'string' && bestThumb.startsWith('http') ? bestThumb : '') ||
                `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`;
              items.push({
                videoId: vid,
                title,
                channelTitle: channelName || 'Channel',
                channelId: channelId || undefined,
                duration: isShortsTab ? 'Short' : duration,
                views,
                publishedTime: publishedTime || undefined,
                thumbnailUrl: thumb,
                isShort: isShortsTab,
              });
            }
            return;
          }

          if (node.shortsLockupViewModel) {
            const s = node.shortsLockupViewModel;
            const vid = s.onTap?.innertubeCommand?.reelWatchEndpoint?.videoId;
            if (vid && !seen.has(vid)) {
              seen.add(vid);
              const title =
                s.overlayMetadata?.primaryText?.content ||
                String(s.accessibilityText || '').split(',')[0] ||
                'Channel Short';
              const views = s.overlayMetadata?.secondaryText?.content || '';
              const thumbs = s.thumbnailViewModel?.image?.sources || [];
              const bestThumb = thumbs[thumbs.length - 1]?.url;
              items.push({
                videoId: String(vid),
                title,
                channelTitle: channelName || 'Channel',
                channelId: channelId || undefined,
                duration: 'Short',
                views,
                thumbnailUrl:
                  (typeof bestThumb === 'string' && bestThumb.startsWith('http') ? bestThumb : '') ||
                  `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
                isShort: true,
              });
            }
            return;
          }

          if (node.lockupViewModel) {
            const l = node.lockupViewModel;
            const badge =
              l.contentImage?.thumbnailViewModel?.overlays?.[0]?.thumbnailBottomOverlayViewModel
                ?.badges?.[0]?.thumbnailBadgeViewModel;
            const vid =
              l.contentId ||
              l.rendererContext?.commandContext?.onTap?.innertubeCommand?.watchEndpoint?.videoId ||
              l.rendererContext?.commandContext?.onTap?.innertubeCommand?.reelWatchEndpoint?.videoId ||
              badge?.animationActivationTargetId ||
              l.metadata?.lockupMetadataViewModel?.menuButton?.buttonViewModel?.onTap?.innertubeCommand
                ?.showSheetCommand?.panelLoadingStrategy?.inlineContent?.sheetViewModel?.content
                ?.listViewModel?.listItems?.[0]?.listItemViewModel?.rendererContext?.commandContext?.onTap
                ?.innertubeCommand?.signalServiceEndpoint?.actions?.[0]?.addToPlaylistCommand?.videoIds?.[0];
            if (vid && !seen.has(String(vid))) {
              seen.add(String(vid));
              const metaVm = l.metadata?.lockupMetadataViewModel;
              const title = metaVm?.title?.content || 'Channel Video';
              const parts = metaVm?.metadata?.contentMetadataViewModel?.metadataRows?.[0]?.metadataParts || [];
              const views = parts[0]?.text?.content || parts[0]?.accessibilityLabel || '';
              const publishedTime = parts[1]?.text?.content || parts[1]?.accessibilityLabel || '';
              const duration = badge?.text || (isShortsTab ? 'Short' : '');
              const imgSources = l.contentImage?.thumbnailViewModel?.image?.sources || [];
              const bestThumb = imgSources[imgSources.length - 1]?.url;
              items.push({
                videoId: String(vid),
                title,
                channelTitle: channelName || 'Channel',
                channelId: channelId || undefined,
                duration,
                views,
                publishedTime: publishedTime || undefined,
                thumbnailUrl:
                  (typeof bestThumb === 'string' && bestThumb.startsWith('http') ? bestThumb : '') ||
                  `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
                isShort: isShortsTab,
              });
            }
            return;
          }

          if (node.reelItemRenderer && node.reelItemRenderer.videoId) {
            const r = node.reelItemRenderer;
            const vid = String(r.videoId);
            if (!seen.has(vid)) {
              seen.add(vid);
              const thumbs = r.thumbnail?.thumbnails || [];
              const bestThumb = thumbs[thumbs.length - 1]?.url;
              items.push({
                videoId: vid,
                title: r.headline?.simpleText || 'Channel Short',
                channelTitle: channelName || 'Channel',
                channelId: channelId || undefined,
                duration: 'Short',
                views: r.viewCountText?.simpleText || '',
                thumbnailUrl:
                  (typeof bestThumb === 'string' && bestThumb.startsWith('http') ? bestThumb : '') ||
                  `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
                isShort: true,
              });
            }
            return;
          }

          if (Array.isArray(node)) {
            for (const item of node) walk(item);
          } else {
            for (const key of Object.keys(node)) walk(node[key]);
          }
        };

        walk(root);
        return { items, nextToken };
      };

      if (rawPageToken.startsWith('chan:')) {
        try {
          const decoded = JSON.parse(
            Buffer.from(rawPageToken.slice('chan:'.length), 'base64url').toString('utf8')
          );
          if (decoded?.k && decoded?.t) {
            const browseRes = await fetch(
              `https://www.youtube.com/youtubei/v1/browse?key=${encodeURIComponent(String(decoded.k))}`,
              {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'User-Agent':
                    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                },
                body: JSON.stringify({
                  context: { client: { clientName: 'WEB', clientVersion: '2.20241201.00.00' } },
                  continuation: String(decoded.t),
                }),
              }
            );
            if (!browseRes.ok) {
              return res.json({ channel: null, videos: [], nextPageToken: null });
            }
            const json = await browseRes.json();
            const parsed = extractChannelContent(json, tab === 'shorts');
            const encodedNext = parsed.nextToken
              ? `chan:${Buffer.from(
                  JSON.stringify({ k: String(decoded.k), t: parsed.nextToken }),
                  'utf8'
                ).toString('base64url')}`
              : null;
            return res.json({ channel: null, videos: parsed.items, nextPageToken: encodedNext });
          }
        } catch {
          return res.json({ channel: null, videos: [], nextPageToken: null });
        }
      }

      if (!channelId && channelName) {
        const searchLookup = await runPublicYouTubeSearchPage({
          query: channelName,
          category: 'all',
        });
        channelId =
          searchLookup.channels[0]?.channelId ||
          searchLookup.items.find((it) => it.channelId)?.channelId ||
          '';
      }

      if (!channelId) {
        return res.status(400).json({ error: 'Channel could not be found.' });
      }

      const targetUrl = `https://www.youtube.com/channel/${encodeURIComponent(channelId)}/${tab}`;
      const chRes = await fetch(targetUrl, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      });

      if (!chRes.ok) {
        return res.status(502).json({ error: 'Unable to load channel page right now.' });
      }

      const html = await chRes.text();
      const innertubeApiKey = html.match(/"INNERTUBE_API_KEY":"([^"]+)"/)?.[1] || '';
      const match = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
      if (!match) {
        return res.json({
          channel: {
            id: channelId,
            name: channelName || 'Channel',
            handle: '',
            subscribers: '',
            description: '',
            avatarUrl: '',
            bannerUrl: '',
          },
          videos: [],
          nextPageToken: null,
        });
      }

      const ytData = JSON.parse(match[1]);
      const meta = ytData?.metadata?.channelMetadataRenderer || {};
      const headerC4 = ytData?.header?.c4TabbedHeaderRenderer;
      const pageHeader = ytData?.header?.pageHeaderRenderer;
      const pageHeaderVm = pageHeader?.content?.pageHeaderViewModel;

      const normalizeImgUrl = (u?: string) => {
        if (!u || typeof u !== 'string') return '';
        return u.startsWith('//') ? `https:${u}` : u;
      };

      const avatarSources =
        headerC4?.avatar?.thumbnails ||
        pageHeaderVm?.image?.decoratedAvatarViewModel?.avatar?.avatarViewModel?.image?.sources ||
        meta?.avatar?.thumbnails ||
        [];
      const bannerSources =
        headerC4?.banner?.thumbnails ||
        pageHeaderVm?.banner?.imageBannerViewModel?.image?.sources ||
        [];

      const metadataRows = pageHeaderVm?.metadata?.contentMetadataViewModel?.metadataRows || [];
      const rowTexts = metadataRows
        .flatMap((row: any) =>
          (row.metadataParts || []).flatMap((p: any) => [p?.text?.content || '', p?.accessibilityLabel || ''])
        )
        .filter(Boolean);

      const handleText =
        rowTexts.find((t: string) => t.startsWith('@')) ||
        headerC4?.channelHandleText?.runs?.[0]?.text ||
        meta?.vanityChannelUrl?.split('/').pop() ||
        '';
      const subscribersText =
        headerC4?.subscriberCountText?.simpleText ||
        rowTexts.find((t: string) => /subscriber/i.test(t)) ||
        '';

      const channelInfo = {
        id: channelId,
        name: meta?.title || headerC4?.title || pageHeader?.pageTitle || channelName || 'YouTube Channel',
        handle: handleText,
        subscribers: subscribersText,
        description: meta?.description || '',
        avatarUrl: normalizeImgUrl(avatarSources[avatarSources.length - 1]?.url || avatarSources[0]?.url),
        bannerUrl: normalizeImgUrl(bannerSources[bannerSources.length - 1]?.url || bannerSources[0]?.url),
      };

      const extracted = extractChannelContent(ytData, tab === 'shorts');
      const enrichedVideos = extracted.items.map((v) => ({
        ...v,
        channelTitle: channelInfo.name,
        channelId: channelInfo.id,
        channelAvatar: channelInfo.avatarUrl || v.channelAvatar,
      }));

      const nextPageToken =
        innertubeApiKey && extracted.nextToken
          ? `chan:${Buffer.from(
              JSON.stringify({ k: innertubeApiKey, t: extracted.nextToken }),
              'utf8'
            ).toString('base64url')}`
          : null;

      return res.json({
        channel: channelInfo,
        videos: enrichedVideos,
        nextPageToken,
      });
    } catch (error) {
      console.error('YouTube channel error:', error);
      return res.status(500).json({ error: 'Failed to load channel page.' });
    }
  });

  // In-App YouTube Video Details + Infinite-Scrolling Related Videos
  app.get('/api/youtube/video-details', async (req, res) => {
    try {
      const videoId = typeof req.query.videoId === 'string' ? req.query.videoId.trim() : '';
      const rawPageToken = typeof req.query.pageToken === 'string' ? req.query.pageToken.trim() : '';

      const extractRelatedAndCont = (root: any) => {
        const related: LiveYouTubeItem[] = [];
        const seen = new Set<string>();
        let nextToken: string | null = null;

        const walk = (node: any) => {
          if (!node || typeof node !== 'object') return;
          if (!nextToken) {
            const cirToken = node.continuationItemRenderer?.continuationEndpoint?.continuationCommand?.token;
            if (typeof cirToken === 'string' && cirToken) {
              nextToken = cirToken;
              return;
            }
          }

          if (node.compactVideoRenderer && node.compactVideoRenderer.videoId) {
            const c = node.compactVideoRenderer;
            const vid = String(c.videoId);
            if (!seen.has(vid) && vid !== videoId) {
              seen.add(vid);
              const ownerRun = c.shortBylineText?.runs?.[0] || c.longBylineText?.runs?.[0];
              const thumbs = Array.isArray(c.thumbnail?.thumbnails) ? c.thumbnail.thumbnails : [];
              const bestThumb = thumbs[thumbs.length - 1]?.url;
              related.push({
                videoId: vid,
                title: c.title?.simpleText || c.title?.runs?.map((r: any) => r.text).join('') || 'Related Video',
                channelTitle: ownerRun?.text || 'YouTube Creator',
                channelId: ownerRun?.navigationEndpoint?.browseEndpoint?.browseId || undefined,
                duration: c.lengthText?.simpleText || '',
                views: c.shortViewCountText?.simpleText || c.viewCountText?.simpleText || '',
                publishedTime: c.publishedTimeText?.simpleText || undefined,
                thumbnailUrl:
                  (typeof bestThumb === 'string' && bestThumb.startsWith('http') ? bestThumb : '') ||
                  `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
                isShort: false,
              });
            }
            return;
          }

          if (node.lockupViewModel && node.lockupViewModel.contentId && node.lockupViewModel.contentType === 'LOCKUP_CONTENT_TYPE_VIDEO') {
            const l = node.lockupViewModel;
            const vid = String(l.contentId);
            if (!seen.has(vid) && vid !== videoId) {
              seen.add(vid);
              const metaVm = l.metadata?.lockupMetadataViewModel;
              const rows = metaVm?.metadata?.contentMetadataViewModel?.metadataRows || [];
              const channelTitle = rows[0]?.metadataParts?.[0]?.text?.content || 'YouTube Creator';
              const views = rows[1]?.metadataParts?.[0]?.text?.content || '';
              const channelId =
                metaVm?.image?.decoratedAvatarViewModel?.rendererContext?.commandContext?.onTap?.innertubeCommand?.browseEndpoint?.browseId ||
                undefined;
              const imgSources = l.contentImage?.thumbnailViewModel?.image?.sources || [];
              const bestThumb = imgSources[imgSources.length - 1]?.url;
              related.push({
                videoId: vid,
                title: metaVm?.title?.content || 'Related Video',
                channelTitle,
                channelId,
                duration: '',
                views,
                thumbnailUrl:
                  (typeof bestThumb === 'string' && bestThumb.startsWith('http') ? bestThumb : '') ||
                  `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
                isShort: false,
              });
            }
            return;
          }

          if (Array.isArray(node)) {
            for (const item of node) walk(item);
          } else {
            for (const key of Object.keys(node)) walk(node[key]);
          }
        };

        walk(root);
        return { related, nextToken };
      };

      if (rawPageToken.startsWith('rel:')) {
        try {
          const decoded = JSON.parse(
            Buffer.from(rawPageToken.slice('rel:'.length), 'base64url').toString('utf8')
          );
          if (decoded?.k && decoded?.t) {
            const nextRes = await fetch(
              `https://www.youtube.com/youtubei/v1/next?key=${encodeURIComponent(String(decoded.k))}`,
              {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'User-Agent':
                    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                },
                body: JSON.stringify({
                  context: { client: { clientName: 'WEB', clientVersion: '2.20241201.00.00' } },
                  continuation: String(decoded.t),
                }),
              }
            );
            if (!nextRes.ok) {
              return res.json({ details: null, relatedVideos: [], nextPageToken: null });
            }
            const nextJson = await nextRes.json();
            const parsed = extractRelatedAndCont(nextJson);
            const encodedNext = parsed.nextToken
              ? `rel:${Buffer.from(
                  JSON.stringify({ k: String(decoded.k), t: parsed.nextToken }),
                  'utf8'
                ).toString('base64url')}`
              : null;
            return res.json({
              details: null,
              relatedVideos: parsed.related,
              nextPageToken: encodedNext,
            });
          }
        } catch {
          return res.json({ details: null, relatedVideos: [], nextPageToken: null });
        }
      }

      if (!videoId || !/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
        return res.status(400).json({ error: 'Valid videoId is required.' });
      }

      const watchRes = await fetch(`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      });

      if (!watchRes.ok) {
        return res.status(502).json({ error: 'Unable to load video details.' });
      }

      const html = await watchRes.text();
      const innertubeApiKey = html.match(/"INNERTUBE_API_KEY":"([^"]+)"/)?.[1] || '';
      const initialDataMatch = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
      const playerMatch = html.match(/var ytInitialPlayerResponse = (\{[\s\S]*?\});(?:var|const|let|<\/script>)/);

      let ytData: any = {};
      let playerData: any = {};
      try {
        if (initialDataMatch) ytData = JSON.parse(initialDataMatch[1]);
      } catch {}
      try {
        if (playerMatch) playerData = JSON.parse(playerMatch[1]);
      } catch {}

      const contents = ytData?.contents?.twoColumnWatchNextResults?.results?.results?.contents || [];
      const primary = contents.find((c: any) => c.videoPrimaryInfoRenderer)?.videoPrimaryInfoRenderer;
      const secondary = contents.find((c: any) => c.videoSecondaryInfoRenderer)?.videoSecondaryInfoRenderer;
      const owner = secondary?.owner?.videoOwnerRenderer;
      const videoDetailsPlayer = playerData?.videoDetails || {};
      const microformat = playerData?.microformat?.playerMicroformatRenderer || {};

      const title =
        primary?.title?.runs?.map((r: any) => r.text).join('') ||
        videoDetailsPlayer?.title ||
        'YouTube Video';
      const views =
        primary?.viewCount?.videoViewCountRenderer?.viewCount?.simpleText ||
        primary?.viewCount?.videoViewCountRenderer?.shortViewCount?.simpleText ||
        (videoDetailsPlayer?.viewCount ? `${Number(videoDetailsPlayer.viewCount).toLocaleString()} views` : '');
      const publishDate = primary?.dateText?.simpleText || microformat?.publishDate || '';
      const description =
        secondary?.attributedDescription?.content ||
        videoDetailsPlayer?.shortDescription ||
        '';
      const channelName =
        owner?.title?.runs?.[0]?.text ||
        videoDetailsPlayer?.author ||
        'YouTube Creator';
      const channelId =
        owner?.navigationEndpoint?.browseEndpoint?.browseId ||
        videoDetailsPlayer?.channelId ||
        '';
      const ownerThumbs = owner?.thumbnail?.thumbnails || [];
      const rawAvatar = ownerThumbs[ownerThumbs.length - 1]?.url || ownerThumbs[0]?.url || '';
      const channelAvatar =
        typeof rawAvatar === 'string' && rawAvatar.startsWith('//')
          ? `https:${rawAvatar}`
          : rawAvatar;
      const subscriberCount = owner?.subscriberCountText?.simpleText || '';

      const relExtracted = extractRelatedAndCont(
        ytData?.contents?.twoColumnWatchNextResults?.secondaryResults || ytData
      );
      const nextPageToken =
        innertubeApiKey && relExtracted.nextToken
          ? `rel:${Buffer.from(
              JSON.stringify({ k: innertubeApiKey, t: relExtracted.nextToken }),
              'utf8'
            ).toString('base64url')}`
          : null;

      return res.json({
        details: {
          videoId,
          title,
          views,
          publishDate,
          description,
          channelName,
          channelId,
          channelAvatar,
          subscriberCount,
        },
        relatedVideos: relExtracted.related,
        nextPageToken,
      });
    } catch (error) {
      console.error('YouTube video-details error:', error);
      return res.status(500).json({ error: 'Failed to load video details.' });
    }
  });

  // Unlimited Instagram / Short Reels Video Feed (with nextPageToken pagination)
  app.get('/api/reels/search', async (req, res) => {
    try {
      const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim() : '';
      const rawPageToken = typeof req.query.pageToken === 'string' ? req.query.pageToken.trim() : '';

      const cleanTopic = rawQuery.replace(/^[@#]/, '').trim();
      const effectiveQuery = cleanTopic
        ? `${cleanTopic} reels shorts`
        : 'trending reels viral shorts india';

      const ytKey = process.env.YOUTUBE_API_KEY;
      if (ytKey && (!rawPageToken || rawPageToken.startsWith('ytapi:'))) {
        const apiPageToken = rawPageToken.startsWith('ytapi:')
          ? rawPageToken.slice('ytapi:'.length)
          : '';
        const apiUrl = new URL('https://www.googleapis.com/youtube/v3/search');
        apiUrl.searchParams.set('part', 'snippet');
        apiUrl.searchParams.set('type', 'video');
        apiUrl.searchParams.set('videoEmbeddable', 'true');
        apiUrl.searchParams.set('videoDuration', 'short');
        apiUrl.searchParams.set('maxResults', '50');
        apiUrl.searchParams.set('q', effectiveQuery);
        if (apiPageToken) {
          apiUrl.searchParams.set('pageToken', apiPageToken);
        }
        apiUrl.searchParams.set('key', ytKey);

        const ytRes = await fetch(apiUrl.toString());
        if (ytRes.ok) {
          const data = await ytRes.json();
          const rawItems = Array.isArray(data.items) ? data.items : [];
          const reels: LiveYouTubeItem[] = rawItems
            .map((item: any) => ({
              videoId: item?.id?.videoId || '',
              title: item?.snippet?.title || 'Trending Reel',
              channelTitle: item?.snippet?.channelTitle || 'Reels Creator',
              duration: 'Reel',
              views: '',
              thumbnailUrl:
                item?.snippet?.thumbnails?.maxres?.url ||
                item?.snippet?.thumbnails?.high?.url ||
                item?.snippet?.thumbnails?.medium?.url ||
                (item?.id?.videoId ? `https://i.ytimg.com/vi/${item.id.videoId}/hqdefault.jpg` : ''),
              isShort: true,
            }))
            .filter((v: LiveYouTubeItem) => Boolean(v.videoId));

          return res.json({
            reels,
            nextPageToken: data.nextPageToken ? `ytapi:${data.nextPageToken}` : null,
          });
        }
      }

      const result = await runPublicYouTubeSearchPage({
        query: effectiveQuery,
        category: 'shorts',
        sp: 'EgIYAQ==',
        pageToken: rawPageToken,
      });

      return res.json({
        reels: result.items.map((item) => ({ ...item, isShort: true })),
        nextPageToken: result.nextPageToken,
      });
    } catch (error) {
      console.error('Reels search error:', error);
      return res.status(500).json({ error: 'Failed to load Reels right now.' });
    }
  });

  // Unrestricted YouTube Link Resolver (Videos, Shorts, Reels, Playlists)
  app.post('/api/youtube/resolve', async (req, res) => {
    try {
      const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
      if (!rawUrl) {
        return res.status(400).json({ error: 'Please paste a valid YouTube video, Shorts, or playlist link.' });
      }

      const parsed = parseYouTubeUrl(rawUrl);
      if (!parsed.isValidYouTubeUrl || (!parsed.videoId && !parsed.playlistId && !parsed.channelId)) {
        return res.status(400).json({
          error: 'Could not recognize that YouTube link. Please paste a YouTube video, Shorts, or playlist URL.',
        });
      }

      const canonicalUrl = parsed.videoId
        ? `https://www.youtube.com/watch?v=${parsed.videoId}`
        : parsed.playlistId
          ? `https://www.youtube.com/playlist?list=${parsed.playlistId}`
          : rawUrl;

      try {
        const oembedRes = await fetch(
          `https://www.youtube.com/oembed?url=${encodeURIComponent(canonicalUrl)}&format=json`
        );
        if (oembedRes.ok) {
          const meta = await oembedRes.json();
          return res.json({
            allowed: true,
            videoId: parsed.videoId,
            playlistId: parsed.playlistId,
            channelId: parsed.channelId,
            isShorts: parsed.isShorts,
            title: meta?.title || (parsed.isShorts ? 'YouTube Short' : 'YouTube Video'),
            channelTitle: meta?.author_name || 'YouTube',
            thumbnailUrl: meta?.thumbnail_url || '',
          });
        }
      } catch {
        // Proceed with parsed IDs cleanly even if oEmbed times out
      }

      return res.json({
        allowed: true,
        videoId: parsed.videoId,
        playlistId: parsed.playlistId,
        channelId: parsed.channelId,
        isShorts: parsed.isShorts,
        title: parsed.isShorts ? 'YouTube Short' : parsed.playlistId ? 'YouTube Playlist' : 'YouTube Video',
        channelTitle: 'YouTube',
        thumbnailUrl: '',
      });
    } catch (error) {
      console.error('YouTube resolve error:', error);
      return res.status(500).json({ error: 'Unable to load YouTube link.' });
    }
  });

  // Unlimited Live Song & Artist Search with offset (+=20) & infinite YouTube music continuation
  app.get('/api/music/search', async (req, res) => {
    try {
      const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim() : '';
      const query = rawQuery || 'Arijit Singh';
      const rawOffset = Number(req.query.offset);
      const offset = Number.isFinite(rawOffset) && rawOffset >= 0 ? Math.floor(rawOffset) : 0;
      const rawPageToken = typeof req.query.pageToken === 'string' ? req.query.pageToken.trim() : '';
      const pageSize = 20;

      // Seamless unlimited continuation via YouTube Music / audio clips after iTunes offset cap
      if (rawPageToken.startsWith('ytm:')) {
        const innerToken = rawPageToken === 'ytm:init' ? '' : rawPageToken.slice('ytm:'.length);
        const result = await runPublicYouTubeSearchPage({
          query: `${query} song`,
          category: 'all',
          pageToken: innerToken,
        });

        const songs = result.items.map((item) => ({
          id: `ytm-${item.videoId}`,
          videoId: item.videoId,
          title: item.title,
          artist: item.channelTitle || 'Music Stream',
          album: item.duration || 'Full Audio / Video',
          artworkUrl: item.thumbnailUrl || `https://i.ytimg.com/vi/${item.videoId}/hqdefault.jpg`,
          previewUrl: '',
          durationMs: 0,
          isVideoTrack: true,
        }));

        return res.json({
          songs,
          nextOffset: offset + songs.length,
          nextPageToken: result.nextPageToken ? `ytm:${result.nextPageToken}` : null,
          hasMore: Boolean(result.nextPageToken),
        });
      }

      const fetchItunes = async (country?: string) => {
        const requestLimit = Math.min(200, offset + pageSize);
        const url = new URL('https://itunes.apple.com/search');
        url.searchParams.set('term', query);
        url.searchParams.set('entity', 'song');
        url.searchParams.set('limit', String(requestLimit));
        if (country) url.searchParams.set('country', country);
        const r = await fetch(url.toString());
        if (!r.ok) return [];
        const data = await r.json();
        return Array.isArray(data?.results) ? data.results : [];
      };

      let rawResults = await fetchItunes('IN');
      if (rawResults.length === 0) {
        rawResults = await fetchItunes();
      }

      const validTracks = rawResults.filter((item: any) => item?.trackName && item?.previewUrl);
      const pageSlice = validTracks.slice(offset, offset + pageSize);

      const songs = pageSlice.map((item: any) => ({
        id: String(item.trackId || `${item.trackName}-${item.artistName || 'song'}`),
        title: String(item.trackName),
        artist: String(item.artistName || 'Unknown Artist'),
        album: String(item.collectionName || ''),
        artworkUrl: String(item.artworkUrl100 || item.artworkUrl60 || '').replace('100x100bb', '200x200bb'),
        previewUrl: String(item.previewUrl),
        durationMs: Number(item.trackTimeMillis || 30000),
        trackViewUrl: String(item.trackViewUrl || ''),
      }));

      const nextOffset = offset + pageSize;
      const hasMoreItunes = validTracks.length > nextOffset && nextOffset < 200;

      if (songs.length === 0 && offset > 0) {
        // Immediately bridge into YouTube Music stream when iTunes hits end of list
        const ytFallback = await runPublicYouTubeSearchPage({
          query: `${query} song`,
          category: 'all',
          pageToken: '',
        });
        const ytSongs = ytFallback.items.map((item) => ({
          id: `ytm-${item.videoId}`,
          videoId: item.videoId,
          title: item.title,
          artist: item.channelTitle || 'Music Stream',
          album: item.duration || 'Full Audio / Video',
          artworkUrl: item.thumbnailUrl || `https://i.ytimg.com/vi/${item.videoId}/hqdefault.jpg`,
          previewUrl: '',
          durationMs: 0,
          isVideoTrack: true,
        }));
        return res.json({
          songs: ytSongs,
          nextOffset: offset + ytSongs.length,
          nextPageToken: ytFallback.nextPageToken ? `ytm:${ytFallback.nextPageToken}` : null,
          hasMore: Boolean(ytFallback.nextPageToken),
        });
      }

      return res.json({
        songs,
        nextOffset: hasMoreItunes ? nextOffset : offset + songs.length,
        nextPageToken: hasMoreItunes ? null : 'ytm:init',
        hasMore: true,
      });
    } catch (error) {
      console.error('Music search error:', error);
      return res.status(500).json({ error: 'Unable to search songs right now.' });
    }
  });

  // Full-Length Movies Only Search (Minimum 60+ mins, Strictly Blocks Trailers/Teasers/Clips)
  const BLOCKED_MOVIE_KEYWORDS_RE =
    /(?:trailer|teaser|promo|clip|scene|review|explained|ending\s*explained|reaction|shorts|song|status|official\s*preview)/i;

  const parseDisplayDurationSeconds = (dur: string): number => {
    const parts = dur
      .trim()
      .split(':')
      .map((n) => Number(n));
    if (parts.length === 0 || parts.some((n) => !Number.isFinite(n))) return 0;
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    return 0;
  };

  const parseIso8601DurationSeconds = (iso: string): number => {
    const m = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i);
    if (!m) return 0;
    const h = Number(m[1] || 0);
    const min = Number(m[2] || 0);
    const s = Number(m[3] || 0);
    return h * 3600 + min * 60 + s;
  };

  const formatMovieDuration = (totalSeconds: number): string => {
    if (!Number.isFinite(totalSeconds) || totalSeconds < 60) return '';
    const hours = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  app.get('/api/movies/search', async (req, res) => {
    try {
      const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim() : '';
      const rawCategory = typeof req.query.category === 'string' ? req.query.category.toLowerCase() : 'hindi';

      const categoryQueries: Record<string, string> = {
        latest: 'new released hindi full movie 2025 2026',
        hindi: 'bollywood hindi full movie',
        bollywood: 'bollywood hindi full movie',
        south: 'south indian hindi dubbed full movie',
        hollywood: 'hollywood hindi dubbed full movie',
        comedy_action: 'hindi comedy action full movie',
        comedy: 'hindi comedy action full movie',
        action: 'hindi comedy action full movie',
      };

      const rawPageToken = typeof req.query.pageToken === 'string' ? req.query.pageToken.trim() : '';

      const cleanedUserQuery = rawQuery
        .replace(BLOCKED_MOVIE_KEYWORDS_RE, ' ')
        .replace(/\s+/g, ' ')
        .trim();

      const searchTerm = cleanedUserQuery
        ? /\bfull\s+movie\b/i.test(cleanedUserQuery)
          ? cleanedUserQuery
          : `${cleanedUserQuery} full movie`
        : categoryQueries[rawCategory] || categoryQueries.latest;

      const isLatestCategory = rawCategory === 'latest' && !cleanedUserQuery;

      const ytKey = process.env.YOUTUBE_API_KEY;
      if (ytKey && (!rawPageToken || rawPageToken.startsWith('ytapi:'))) {
        const apiPageToken = rawPageToken.startsWith('ytapi:')
          ? rawPageToken.slice('ytapi:'.length)
          : '';
        const apiUrl = new URL('https://www.googleapis.com/youtube/v3/search');
        apiUrl.searchParams.set('part', 'snippet');
        apiUrl.searchParams.set('type', 'video');
        apiUrl.searchParams.set('videoEmbeddable', 'true');
        apiUrl.searchParams.set('videoDuration', 'long');
        apiUrl.searchParams.set('maxResults', '50');
        apiUrl.searchParams.set('order', isLatestCategory ? 'date' : 'relevance');
        apiUrl.searchParams.set('q', searchTerm);
        if (apiPageToken) {
          apiUrl.searchParams.set('pageToken', apiPageToken);
        }
        apiUrl.searchParams.set('key', ytKey);

        const ytRes = await fetch(apiUrl.toString());
        if (ytRes.ok) {
          const data = await ytRes.json();
          const items = Array.isArray(data.items) ? data.items : [];
          const candidateIds = items
            .map((it: any) => it?.id?.videoId)
            .filter((id: any): id is string => typeof id === 'string' && Boolean(id));

          let fullMovies: any[] = [];
          if (candidateIds.length > 0) {
            const detailUrl = new URL('https://www.googleapis.com/youtube/v3/videos');
            detailUrl.searchParams.set('part', 'snippet,contentDetails');
            detailUrl.searchParams.set('id', candidateIds.join(','));
            detailUrl.searchParams.set('key', ytKey);

            const detailRes = await fetch(detailUrl.toString());
            if (detailRes.ok) {
              const detailData = await detailRes.json();
              const detailItems = Array.isArray(detailData.items) ? detailData.items : [];

              fullMovies = detailItems
                .map((vid: any) => {
                  const title = String(vid?.snippet?.title || '');
                  const secs = parseIso8601DurationSeconds(String(vid?.contentDetails?.duration || ''));
                  if (!title || BLOCKED_MOVIE_KEYWORDS_RE.test(title) || secs < 3600) {
                    return null;
                  }
                  const yearMatch = title.match(/\b(19\d\d|20[0-2]\d)\b/);
                  const thumbs = vid?.snippet?.thumbnails || {};
                  const resolvedPosterUrl =
                    thumbs?.maxres?.url ||
                    thumbs?.high?.url ||
                    thumbs?.medium?.url ||
                    `https://i.ytimg.com/vi/${vid.id}/hqdefault.jpg`;
                  return {
                    id: String(vid.id),
                    videoId: String(vid.id),
                    title,
                    year: yearMatch ? yearMatch[1] : isLatestCategory ? '2025-26' : 'Full HD',
                    channelTitle: String(vid?.snippet?.channelTitle || 'Official Free Movies'),
                    duration: formatMovieDuration(secs),
                    durationSeconds: secs,
                    thumbnails: {
                      maxres: thumbs?.maxres,
                      high: thumbs?.high,
                      medium: thumbs?.medium,
                    },
                    posterUrl: resolvedPosterUrl,
                  };
                })
                .filter(Boolean);
            }
          }

          return res.json({
            movies: fullMovies,
            nextPageToken: data.nextPageToken ? `ytapi:${data.nextPageToken}` : null,
          });
        }
      }

      // Public YouTube long-form search + unlimited InnerTube continuation pagination
      const extractContToken = (root: any): string | null => {
        let found: string | null = null;
        const scan = (node: any) => {
          if (!node || typeof node !== 'object' || found) return;
          const cirToken = node.continuationItemRenderer?.continuationEndpoint?.continuationCommand?.token;
          if (typeof cirToken === 'string' && cirToken) {
            found = cirToken;
            return;
          }
          if (Array.isArray(node)) {
            for (const item of node) scan(item);
          } else {
            for (const key of Object.keys(node)) scan(node[key]);
          }
        };
        scan(root);
        return found;
      };

      const extractVideoItemsFromJson = (root: any): LiveYouTubeItem[] => {
        const out: LiveYouTubeItem[] = [];
        const seen = new Set<string>();
        const scan = (node: any) => {
          if (!node || typeof node !== 'object') return;
          if (node.videoRenderer && node.videoRenderer.videoId) {
            const v = node.videoRenderer;
            const vid = String(v.videoId);
            if (!seen.has(vid)) {
              seen.add(vid);
              const title =
                v.title?.runs?.map((r: any) => r.text).join('') ||
                v.title?.simpleText ||
                '';
              const channelTitle =
                v.ownerText?.runs?.[0]?.text ||
                v.longBylineText?.runs?.[0]?.text ||
                'Official Free Movies';
              const duration = v.lengthText?.simpleText || '';
              const views = v.shortViewCountText?.simpleText || v.viewCountText?.simpleText || '';
              const thumbs = Array.isArray(v.thumbnail?.thumbnails) ? v.thumbnail.thumbnails : [];
              const bestThumb = thumbs[thumbs.length - 1]?.url;
              const thumb =
                (typeof bestThumb === 'string' && bestThumb.startsWith('http') ? bestThumb : '') ||
                `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`;
              const navUrl = v.navigationEndpoint?.commandMetadata?.webCommandMetadata?.url || '';
              const isShort = navUrl.includes('/shorts/');
              if (!isShort) {
                out.push({
                  videoId: vid,
                  title,
                  channelTitle,
                  duration,
                  views,
                  thumbnailUrl: thumb,
                  isShort: false,
                });
              }
            }
            return;
          }
          if (Array.isArray(node)) {
            for (const item of node) scan(item);
          } else {
            for (const key of Object.keys(node)) scan(node[key]);
          }
        };
        scan(root);
        return out;
      };

      const filterFullMovies = (items: LiveYouTubeItem[]) => {
        const seen = new Set<string>();
        return items
          .filter((v) => {
            if (!v.videoId || seen.has(v.videoId)) return false;
            if (!v.title || BLOCKED_MOVIE_KEYWORDS_RE.test(v.title)) return false;
            const secs = parseDisplayDurationSeconds(v.duration || '');
            if (secs < 3600) return false; // Strict minimum 60+ minutes full movie check
            seen.add(v.videoId);
            return true;
          })
          .map((v) => {
            const secs = parseDisplayDurationSeconds(v.duration || '');
            const yearMatch = v.title.match(/\b(19\d\d|20[0-2]\d)\b/);
            return {
              id: v.videoId,
              videoId: v.videoId,
              title: v.title,
              year: yearMatch ? yearMatch[1] : isLatestCategory ? '2025-26' : 'Full HD',
              channelTitle: v.channelTitle,
              duration: formatMovieDuration(secs),
              durationSeconds: secs,
              views: v.views,
              thumbnails: {
                high: { url: `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg` },
                medium: v.thumbnailUrl ? { url: v.thumbnailUrl } : undefined,
              },
              posterUrl: v.thumbnailUrl || `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`,
            };
          });
      };

      const fetchContinuationPage = async (apiKey: string, contToken: string) => {
        const contRes = await fetch(`https://www.youtube.com/youtubei/v1/search?key=${encodeURIComponent(apiKey)}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          },
          body: JSON.stringify({
            context: {
              client: {
                clientName: 'WEB',
                clientVersion: '2.20241201.00.00',
              },
            },
            continuation: contToken,
          }),
        });
        if (!contRes.ok) {
          return { items: [] as LiveYouTubeItem[], nextToken: null as string | null };
        }
        const contJson = await contRes.json();
        return {
          items: extractVideoItemsFromJson(contJson),
          nextToken: extractContToken(contJson),
        };
      };

      let innertubeApiKey = '';
      let currentContToken: string | null = null;
      let accumulatedRaw: LiveYouTubeItem[] = [];

      if (rawPageToken.startsWith('pub:')) {
        try {
          const decoded = JSON.parse(
            Buffer.from(rawPageToken.slice('pub:'.length), 'base64url').toString('utf8')
          );
          if (decoded?.k && decoded?.t) {
            innertubeApiKey = String(decoded.k);
            currentContToken = String(decoded.t);
            const pageData = await fetchContinuationPage(innertubeApiKey, currentContToken);
            accumulatedRaw = accumulatedRaw.concat(pageData.items);
            currentContToken = pageData.nextToken;
          }
        } catch {
          return res.json({ movies: [], nextPageToken: null });
        }
      } else {
        const ytSearchUrl = new URL('https://www.youtube.com/results');
        ytSearchUrl.searchParams.set('search_query', searchTerm);
        // CAISAhgC = Upload Date + Long (>20m), EgIYAg== = Relevance + Long (>20m)
        ytSearchUrl.searchParams.set('sp', isLatestCategory ? 'CAISAhgC' : 'EgIYAg==');

        const pageRes = await fetch(ytSearchUrl.toString(), {
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept-Language': 'en-US,en;q=0.9',
          },
        });

        if (!pageRes.ok) {
          return res.status(502).json({ error: 'Unable to load full-length movies right now.' });
        }

        const html = await pageRes.text();
        innertubeApiKey = html.match(/"INNERTUBE_API_KEY":"([^"]+)"/)?.[1] || '';
        const match = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
        if (match) {
          try {
            const initialJson = JSON.parse(match[1]);
            accumulatedRaw = extractVideoItemsFromJson(initialJson);
            currentContToken = extractContToken(initialJson);
          } catch {
            // ignore parse error
          }
        }
      }

      // If filtering <60m leaves too few movies on a page and a continuation exists, pull up to 2 more pages automatically
      let movies = filterFullMovies(accumulatedRaw);
      let extraPulls = 0;
      while (movies.length < 8 && innertubeApiKey && currentContToken && extraPulls < 2) {
        extraPulls += 1;
        const more = await fetchContinuationPage(innertubeApiKey, currentContToken);
        if (more.items.length === 0) {
          currentContToken = null;
          break;
        }
        accumulatedRaw = accumulatedRaw.concat(more.items);
        movies = filterFullMovies(accumulatedRaw);
        currentContToken = more.nextToken;
      }

      const nextPageToken =
        innertubeApiKey && currentContToken
          ? `pub:${Buffer.from(
              JSON.stringify({ k: innertubeApiKey, t: currentContToken }),
              'utf8'
            ).toString('base64url')}`
          : null;

      return res.json({ movies, nextPageToken });
    } catch (error) {
      console.error('Movies search error:', error);
      return res.status(500).json({ error: 'Failed to load full-length movies.' });
    }
  });

  // Live Google Gemini API Route for Class 12 Board Excellence AI Study Assistant
  app.post('/api/gemini', async (req, res) => {
    try {
      const { prompt, history } = req.body;
      const apiKey = process.env.GEMINI_API_KEY;

      if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
        return res.status(400).json({ error: 'Please enter a valid question.' });
      }

      if (!apiKey) {
        return res.status(503).json({
          error: 'Gemini API key is not configured on the server. Please set GEMINI_API_KEY in environment secrets.'
        });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const systemInstruction =
        'You are the Class 12 Board Excellence AI Study Assistant. ' +
        'Help Class 12 students accurately in Hindi or English across Physics, Chemistry, Mathematics, Biology, Commerce, and Humanities. ' +
        'Provide clear step-by-step solutions, key formulas, NCERT-aligned explanations, and exam-ready bullet points.';

      // Build clean multi-turn conversation input for Interactions API
      const recentHistory = Array.isArray(history)
        ? history
            .filter((h: any) => h && (h.role === 'user' || h.role === 'model') && typeof h.text === 'string' && h.text.trim())
            .slice(-8)
        : [];

      const formattedInput =
        recentHistory.length > 0
          ? `Previous conversation:\n${recentHistory
              .map((h: any) => `${h.role === 'user' ? 'Student' : 'Assistant'}: ${h.text}`)
              .join('\n')}\n\nStudent's current question: ${prompt.trim()}`
          : prompt.trim();

      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        input: formattedInput,
        system_instruction: systemInstruction,
        store: false,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        return res.status(502).json({ error: 'AI did not return a text response. Please try again.' });
      }

      res.json({ reply });
    } catch (error: any) {
      console.error('Gemini API error:', error);
      res.status(error?.status || 500).json({
        error: error?.message || 'Failed to generate response from Google Gemini API.'
      });
    }
  });

  // Setup Vite middleware for development
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });

  app.use(vite.middlewares);

  const port = process.env.PORT || 3000;
  app.listen(Number(port), '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${port}`);
  });
}

startServer();

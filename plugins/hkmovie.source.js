/**
 * 港剧网（hkmovie.net）HPP 1.0 内容源 —— TVB 港剧 / 香港电影，粤语版为主。
 *
 * 站点是服务端渲染的「港剧网」模板，实测链路：
 *   首页分区  GET /tvb/  /movie/                      （每页 25 张卡）
 *   分区翻页  GET /tvb/index{N}.html  /movie/index{N}.html
 *   类型筛选  GET /tvb/1_{cid}______.html
 *   类型翻页  GET /tvb/{N}_{cid}______.html
 *   搜索      GET /search-wd-{encodeURIComponent(wd)}-p-1.html
 *   详情      GET /tvb/{slug}/   或  /movie/{slug}/
 *   分集      /tvb/{slug}/{line}-{ep}.html   → 页面里 var player = { 'url':"...m3u8" }
 *
 * 卡片形如：
 *   <a class="tvb-tu lazyload" title="天蚕变1979" href="/tvb/tcb1/"
 *      data-original="https://tuantu.cc/vod/jj1979/t54015332552691424.jpg">
 * 封面是懒加载属性 data-original，直接取即可（tuantu.cc 可直连，无需 Referer）。
 *
 * 实测：/tvb/tcb1/0-1.html → https://v3.ppqrrs.com/.../index.m3u8 主清单 124KB，
 * 首分片 359KB 可播；/movie/mgyb1/0-1.html 同样可用。
 */
export const meta = {
  id: 'hkmovie.source',
  name: '港剧网（粤语）',
  version: '1.0.0',
  protocol: 1,
  kind: 'source',
  description:
    '港剧网（hkmovie.net）：TVB 港剧、香港电影，以粤语版为主，支持分区、类型筛选、搜索、详情与 HLS 播放。',
  author: 'hermes',
  mature: false,
  cantonese: true,
  linkDomains: ['hkmovie.net', 'www.hkmovie.net', 'tuantu.cc'],
  defaultHeaders: {
    'User-Agent':
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    'Accept': '*/*',
    'Accept-Language': 'zh-HK,zh;q=0.9,en;q=0.8',
  },
  timeouts: { read: 30, playback: 30 },
};

const BASE = 'https://hkmovie.net';

// 分區：type 對應站點路徑第一段
const SECTIONS = [
  { type: 'tvb', path: '/tvb/', title: '爱港剧 TVB' },
  { type: 'movie', path: '/movie/', title: '香港电影' },
];

// 站內類型（cid 由站點 data='mcid-N' 給出，實測 2026-12）
const GENRES = {
  tvb: [
    ['10', '动作'], ['1', '爱情'], ['2', '喜剧'], ['14', '犯罪'], ['13', '悬疑'],
    ['61', '古装'], ['79', '武侠'], ['5', '家庭'], ['60', '奇幻'], ['11', '惊悚'],
    ['12', '科幻'], ['59', '恐怖'], ['62', '战争'], ['8', '剧情'],
  ],
  movie: [
    ['17', '动作'], ['18', '喜剧'], ['19', '爱情'], ['22', '恐怖'], ['23', '惊悚'],
    ['30', '悬疑'], ['21', '奇幻'], ['26', '冒险'], ['68', '犯罪'], ['69', '古装'],
    ['25', '剧情'],
  ],
};

const ITEM_RE = /\/(tvb|movie)\/([A-Za-z0-9_]+)\//;
const EP_RE = /\/(tvb|movie)\/([A-Za-z0-9_]+)\/(\d+)-(\d+)\.html/;

export default function (hg) {
  const txt = v => (v == null ? '' : String(v).trim());
  const clean = s => txt(s).replace(/\s+/g, ' ').trim();

  const abs = u => {
    const s = txt(u);
    if (!s) return '';
    return /^https?:\/\//i.test(s) ? s : BASE + (s.startsWith('/') ? s : '/' + s);
  };

  async function fetchText(path, ctx, ttlSec) {
    const res = await hg.http.fetch({
      url: abs(path),
      responseType: 'text',
      cache: { ttlSec: ttlSec || 180, staleIfErrorSec: 600 },
      signal: ctx && ctx.signal,
    });
    if (!res.ok) throw new hg.PluginError('UPSTREAM_ERROR', `站点返回 ${res.status}`);
    return String(res.data);
  }

  function fetchDoc(path, ctx, ttlSec) {
    return fetchText(path, ctx, ttlSec).then(raw => ({ raw, doc: hg.html.parse(raw) }));
  }

  // 卡片：a.tvb-tu（title / href / data-original）
  function cards(doc, limit) {
    const out = [];
    const seen = new Set();
    for (const a of doc.select('a.tvb-tu')) {
      const href = txt(a.attr('href'));
      const m = href.match(ITEM_RE);
      if (!m) continue;
      const key = m[1] + ':' + m[2];
      if (seen.has(key)) continue;
      const title = clean(a.attr('title'));
      if (!title) continue;
      seen.add(key);
      const item = {
        id: key,
        title,
        type: m[1] === 'movie' ? 'movie' : 'series',
      };
      const cover = txt(a.attr('data-original')) || txt(a.attr('src'));
      if (cover) item.cover = abs(cover);
      const tip = a.first && a.first('.tvb-tip');
      const remark = clean(tip && tip.text());
      if (remark) item.remark = remark;
      const gold = a.first && a.first('.tvb-gold');
      const score = clean(gold && gold.text());
      if (score) item.score = score;
      out.push(item);
      if (limit && out.length >= limit) break;
    }
    return out;
  }

  // 搜索結果頁標記唔同：div.tvb-result > a[title][href] > img[data-original]
  function searchCards(doc, limit) {
    const out = [];
    const seen = new Set();
    for (const a of doc.select('.tvb-result a[href]')) {
      const href = txt(a.attr('href'));
      const m = href.match(ITEM_RE);
      if (!m) continue;
      const key = m[1] + ':' + m[2];
      if (seen.has(key)) continue;
      const title = clean(a.attr('title')) || clean(a.text());
      if (!title) continue;
      seen.add(key);
      const item = { id: key, title, type: m[1] === 'movie' ? 'movie' : 'series' };
      const img = a.select('img')[0];
      const cover = txt(img && (img.attr('data-original') || img.attr('src')));
      if (cover && !/loading\.png$/.test(cover)) item.cover = abs(cover);
      out.push(item);
      if (limit && out.length >= limit) break;
    }
    return out;
  }

  // 詳情頁的分集：同一「線路」只取第一組，避免重複
  function episodes(doc, type, slug) {
    const rows = [];
    const seen = new Set();
    let line = null;
    for (const a of doc.select('a')) {
      const href = txt(a.attr('href'));
      const m = href.match(EP_RE);
      if (!m || m[1] !== type || m[2] !== slug) continue;
      if (line === null) line = m[3];
      if (m[3] !== line) continue;
      if (seen.has(m[4])) continue;
      seen.add(m[4]);
      rows.push({ id: m[3] + '-' + m[4], num: Number(m[4]), label: clean(a.text()) || `第${m[4]}集` });
    }
    rows.sort((x, y) => x.num - y.num);
    return rows.map((r, i) => ({ id: r.id, index: i + 1, label: r.label }));
  }

  function listPath(type, genre, page) {
    const p = Number(page) > 0 ? Number(page) : 1;
    if (!genre) return p === 1 ? `/${type}/` : `/${type}/index${p}.html`;
    return p === 1 ? `/${type}/1_${genre}______.html` : `/${type}/${p}_${genre}______.html`;
  }

  return {
    home: {
      async getSections(params, ctx) {
        const out = [];
        for (const sec of SECTIONS) {
          try {
            const { doc } = await fetchDoc(sec.path, ctx, 600);
            const items = cards(doc, 36);
            if (items.length) {
              out.push({ id: sec.type, title: sec.title, layout: 'poster', items });
            }
          } catch (e) {
            if (e && e.code === 'CANCELLED') throw e;
          }
        }
        if (!out.length) throw new hg.PluginError('UPSTREAM_ERROR', '首页分区全部取数失败');
        // 「粤语版」聚合：从已有分区里挑标题含粤语的
        const yue = [];
        const seen = new Set();
        for (const sec of out) {
          for (const it of sec.items) {
            if (!/粤语|粤語/.test(it.title)) continue;
            if (seen.has(it.id)) continue;
            seen.add(it.id);
            yue.push(it);
          }
        }
        if (yue.length) {
          out.unshift({ id: 'yue', title: '粤语版精选', layout: 'poster', items: yue });
        }
        return { items: out, next: null };
      },
    },

    catalog: {
      async getCategories() {
        return [
          { id: 'tvb', label: '爱港剧 TVB', children: GENRES.tvb.map(([cid, label]) => ({ id: `tvb|${cid}`, label })) },
          { id: 'movie', label: '香港电影', children: GENRES.movie.map(([cid, label]) => ({ id: `movie|${cid}`, label })) },
        ];
      },
      async list(params, ctx) {
        const id = txt(params && params.categoryId);
        if (!id) throw new hg.PluginError('INVALID_ARGUMENT', '缺少分类 ID');
        const [type, genre] = id.split('|');
        if (type !== 'tvb' && type !== 'movie') {
          throw new hg.PluginError('INVALID_ARGUMENT', '分类 ID 必须是 tvb 或 movie（可带 |类型）');
        }
        const page = Number((params && (params.page || params.cursor)) || 1) || 1;
        const { doc } = await fetchDoc(listPath(type, genre, page), ctx, 180);
        const items = cards(doc, 60);
        return { items, next: items.length >= 20 ? String(page + 1) : null };
      },
    },

    search: {
      async search(params, ctx) {
        const q = clean(params && params.query);
        if (!q) throw new hg.PluginError('INVALID_ARGUMENT', '缺少搜索词');
        const url = `/search-wd-${encodeURIComponent(q)}-p-1.html`;
        const { doc } = await fetchDoc(url, ctx, 60);
        const items = searchCards(doc, 60);
        return { items: items.length ? items : cards(doc, 60), next: null };
      },
    },

    media: {
      async getDetail(params, ctx) {
        const id = txt(params && params.id);
        const m = id.match(/^(tvb|movie):([A-Za-z0-9_]+)$/);
        if (!m) throw new hg.PluginError('INVALID_ARGUMENT', '作品 ID 格式应为 tvb:slug 或 movie:slug');
        const [type, slug] = [m[1], m[2]];
        const path = `/${type}/${slug}/`;
        const { doc, raw } = await fetchDoc(path, ctx, 300);

        // 頁首仲有一個 <h1>港剧TVB</h1> 的 logo，所以取最後一個 h1（真正片名）
        const h1s = doc.select('h1') || [];
        let title = '';
        for (const h of h1s) {
          const t = clean(h.text());
          if (t && !/^港剧/.test(t)) title = t;
        }
        if (!title) title = clean((raw.match(/<title>([^<]+)/) || [])[1]);
        if (!title) throw new hg.PluginError('UPSTREAM_NOT_FOUND', '作品不存在或已下架');
        title = title.replace(/[（(]\d{4}[)）]$/, '').trim();

        const detail = {
          id,
          title,
          type: type === 'movie' ? 'movie' : 'series',
        };

        const coverEl = doc.select('img[data-original]')[0];
        const cover = txt(coverEl && (coverEl.attr('data-original') || coverEl.attr('src')));
        if (cover) detail.cover = abs(cover);

        const descMeta = doc.first('meta[name="description"]');
        const description = clean(descMeta && descMeta.attr('content'));
        if (description) detail.description = description;

        const eps = episodes(doc, type, slug);
        detail.playlists = [
          {
            id: 'main',
            label: type === 'movie' ? '正片' : '云播',
            episodes: eps.length ? eps : [{ id: '0-1', index: 1, label: '正片' }],
          },
        ];
        return detail;
      },

      async resolvePlayback(params, ctx) {
        const mediaId = txt(params && params.mediaId);
        const episodeId = txt(params && params.episodeId) || '0-1';
        const m = mediaId.match(/^(tvb|movie):([A-Za-z0-9_]+)$/);
        if (!m) throw new hg.PluginError('INVALID_ARGUMENT', '作品 ID 不合法');
        if (!/^\d+-\d+$/.test(episodeId)) throw new hg.PluginError('INVALID_ARGUMENT', '分集 ID 不合法');

        const path = `/${m[1]}/${m[2]}/${episodeId}.html`;
        const raw = await fetchText(path, ctx, 0);
        const hit =
          raw.match(/'url'\s*:\s*"([^"]+\.m3u8[^"]*)"/i) ||
          raw.match(/'url'\s*:\s*'([^']+\.m3u8[^']*)'/i) ||
          raw.match(/"(https?:[^"]+\.m3u8[^"]*)"/i);
        if (!hit) throw new hg.PluginError('CONTENT_LOCKED', '播放页没有给出 m3u8 地址');

        return {
          streams: [
            {
              url: hit[1],
              kind: 'media',
              format: 'hls',
              label: '粤语',
              headers: {
                'User-Agent': meta.defaultHeaders['User-Agent'],
                Referer: BASE + '/',
              },
            },
          ],
        };
      },
    },
  };
}

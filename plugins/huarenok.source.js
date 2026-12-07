export const meta = {
  id: 'huarenok.source',
  name: '华人OK影院',
  version: '1.0.0',
  mature: false,
  protocol: 1,
  kind: 'source',
  description:
    '华人OK影院（huarenok.com / huavod.com）单文件数据源：服务端渲染的 maccms10 站，港台剧 732 条、粤语筛选 36 条/页，播放页 /Player/ec 内嵌 m3u8。注意：站点片源走 cdnhr2.b-cdn.net（BunnyCDN），该 pull zone 已被停用（Domain suspended），全网都播不到。',
  timeouts: { read: 25, playback: 30 },
};

// 列表 / 详情 / 搜索 走 huarenok.com（筛选、分页齐全）；
// 播放器 /Player/ec 只有主站域名有，huarenok.com 会 404，必须换 huavod.com / huaren.live。
const LIST_BASES = ['https://huarenok.com'];
const PLAYER_BASES = ['https://huavod.com', 'https://huaren.live'];
const YUE_LANG = encodeURIComponent('粤语');
const PAGE_SIZE_HINT = 36;

const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

// 分类树直接写死：站点导航稳定（数字 id 就是 maccms type_id），不必每次抓首页。
const TREE = [
  { id: '1', label: '电影', children: [
    { id: '6', label: '奇幻科幻' }, { id: '7', label: '动作冒险灾难' }, { id: '8', label: '悬疑恐怖惊悚' },
    { id: '9', label: '爱情喜剧剧情' }, { id: '10', label: '战争犯罪' }, { id: '11', label: '动画电影' },
  ] },
  { id: '2', label: '连续剧', children: [
    { id: '14', label: '大陆剧' }, { id: '15', label: '港台剧' }, { id: '16', label: '日韩剧' },
    { id: '17', label: '欧美剧' }, { id: '18', label: '其他剧' },
  ] },
  { id: '3', label: '综艺', children: [
    { id: '19', label: '大陆综艺' }, { id: '20', label: '港台综艺' }, { id: '21', label: '日韩综艺' },
    { id: '22', label: '其他综艺' },
  ] },
  { id: '4', label: '动漫' },
  { id: '5', label: '短剧' },
  // 站点的「语言=粤语」筛选：/vodshow/15/lang/粤语--------N.html，36 条一页。
  { id: 'yue', label: '港台剧 · 粤语' },
];

const HOME_SECTIONS = [
  { id: '15', title: '港台剧' },
  { id: 'yue', title: '粤语港剧' },
  { id: '14', title: '大陆剧' },
  { id: '6', title: '奇幻科幻' },
  { id: '19', title: '大陆综艺' },
  { id: '4', title: '动漫' },
];

const norm = s => (typeof s === 'string' ? s : '');

function decodeEntities(s) {
  return norm(s)
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .trim();
}

// 卡片：<div class="public-list-box ..."> … <a class="public-list-exp" href="/voddetail/ID.html" title="名称"><img src="封面"> …
// 封面的 src 在 img 标签靠后位置，属性顺序不稳定，所以按区块切再逐个字段抠，不用整块正则。
function parseCards(html) {
  const chunks = norm(html).split('public-list-box');
  const seen = {};
  const items = [];
  for (const chunk of chunks) {
    const idm = chunk.match(/\/voddetail\/(\d+)\.html/);
    if (!idm) continue;
    const id = idm[1];
    if (seen[id]) continue;
    const title = chunk.match(/title="([^"]+)"/);
    const img = chunk.match(/<img[^>]+src="([^"]+)"/);
    if (!title) continue;
    seen[id] = true;
    const item = { id, title: decodeEntities(title[1]).slice(0, 200) };
    const cover = norm(img && img[1]).trim();
    if (cover && /^https?:\/\//i.test(cover)) item.cover = cover;
    const score = chunk.match(/<i class="ft4">([\d.]+)<\/i>/);
    if (score) {
      const n = Number(score[1]);
      if (Number.isFinite(n) && n > 0 && n <= 10) item.score = n;
    }
    const remark = chunk.match(/public-list-remarks[^>]*>([^<]{1,16})</);
    if (remark) item.badge = decodeEntities(remark[1]);
    items.push(item);
  }
  return items;
}

export default hg => {
  function encode(s) {
    return encodeURIComponent(norm(s));
  }

  async function fetchText(url, ctx, timeoutMs) {
    const res = await hg.http.fetch({
      url,
      responseType: 'text',
      headers: {
        'User-Agent': UA,
        Accept: 'text/html,application/xhtml+xml,*/*;q=0.8',
        Referer: url.split('/').slice(0, 3).join('/') + '/',
      },
      timeoutMs: timeoutMs || 15000,
      retry: 1,
      signal: ctx.signal,
      cache: { ttlSec: 240, staleIfErrorSec: 900 },
    });
    if (!res.ok) throw new hg.PluginError('UPSTREAM_ERROR', `站点返回 ${res.status}`);
    return typeof res.data === 'string' ? res.data : norm(res.data && res.data.body);
  }

  async function fetchFirst(paths, ctx, timeoutMs) {
    let lastError = null;
    for (const base of LIST_BASES) {
      try {
        return await fetchText(base + paths, ctx, timeoutMs);
      } catch (error) {
        if (error && error.code === 'CANCELLED') throw error;
        lastError = error;
      }
    }
    throw lastError || new hg.PluginError('UPSTREAM_ERROR', '列表站点不可用');
  }

  // 分类/筛选页地址：普通栏目 /vodshow/{id}/page/{p}.html；粤语筛选 /vodshow/15/lang/粤语--------{p}.html
  function listPath(categoryId, page) {
    const p = page || 1;
    if (categoryId === 'yue') return `/vodshow/15/lang/${YUE_LANG}--------${p}.html`;
    if (!/^\d+$/.test(categoryId)) throw new hg.PluginError('INVALID_ARGUMENT', '分类 ID 不合法');
    return `/vodshow/${categoryId}/page/${p}.html`;
  }

  const pageOfCursor = cursor => {
    const n = Number(cursor);
    return Number.isInteger(n) && n > 0 ? n : 1;
  };

  async function listPage(categoryId, cursor, ctx) {
    const page = pageOfCursor(cursor);
    const html = await fetchFirst(listPath(categoryId, page), ctx);
    const items = parseCards(html);
    const out = { items };
    // 满页就还有下一页；不足一页即到底（站点不返回总页数）。
    if (items.length >= Math.min(PAGE_SIZE_HINT, 10)) out.next = String(page + 1);
    return out;
  }

  async function detailPage(id, ctx) {
    const html = await fetchFirst(`/voddetail/${id}.html`, ctx);
    const h1 = html.match(/<h1[^>]*>([^<]+)<\/h1>/);
    const ogImg = html.match(/property="og:image"\s+content="([^"]+)"/);
    const ogDesc = html.match(/property="og:description"\s+content="([^"]{0,1200})"/);
    const title = decodeEntities((h1 && h1[1]) || '').slice(0, 200);
    if (!title) throw new hg.PluginError('NOT_FOUND', '作品不存在');

    const detail = { id, title };
    if (ogImg && /^https?:\/\//i.test(ogImg[1])) detail.cover = ogImg[1];
    if (ogDesc) detail.description = decodeEntities(ogDesc[1]).slice(0, 400);

    // 分集链接：/vodplay/{id}-{sid}-{nid}.html，锚文本是集号。
    const re = /href="\/vodplay\/(\d+)-(\d+)-(\d+)\.html"[^>]*>([^<]{0,20})</g;
    const bySid = {};
    let m;
    while ((m = re.exec(html))) {
      const vid = m[1];
      if (vid !== String(id)) continue;
      const sid = m[2];
      const nid = Number(m[3]);
      const label = decodeEntities(m[4]) || String(nid);
      (bySid[sid] = bySid[sid] || []).push({ nid, label });
    }
    const playlists = [];
    for (const sid of Object.keys(bySid)) {
      const eps = bySid[sid].sort((a, b) => a.nid - b.nid);
      playlists.push({
        id: `s${sid}`,
        label: `线路 ${sid}`,
        episodes: eps.map((e, i) => ({
          id: `s${sid}e${e.nid}`,
          index: i + 1,
          label: e.label,
          url: `Player/ec?episode=${id}-${sid}-${e.nid}`,
        })),
      });
    }
    if (!playlists.length) throw new hg.PluginError('CONTENT_LOCKED', '该作品暂无可用播放地址');
    detail.playlists = playlists;
    if (playlists[0].episodes.length > 1) {
      detail.type = 'series';
      detail.episodeCount = playlists[0].episodes.length;
      detail.totalEpisodes = playlists[0].episodes.length;
    }
    const year = html.match(/<h1[^>]*>[^<]*<\/h1>[\s\S]{0,400}?(19\d\d|20\d\d)/);
    if (year) detail.year = Number(year[1]);
    return detail;
  }

  async function resolveFromPlayer(episodePath, ctx) {
    let lastError = null;
    for (const base of PLAYER_BASES) {
      try {
        const html = await fetchText(base + '/' + episodePath, ctx, 20000);
        const m = html.match(/https?:\/\/[^"'\s\\]+\.m3u8[^"'\s\\]*/);
        if (m) return m[0];
        lastError = new hg.PluginError('CONTENT_LOCKED', '播放器页未找到 m3u8');
      } catch (error) {
        if (error && error.code === 'CANCELLED') throw error;
        lastError = error;
      }
    }
    throw lastError || new hg.PluginError('UPSTREAM_ERROR', '播放器不可用');
  }

  return {
    home: {
      async getSections(params, ctx) {
        const sections = [];
        for (const sec of HOME_SECTIONS) {
          try {
            const page = await listPage(sec.id, 1, ctx);
            const items = (page.items || []).slice(0, 20);
            if (items.length) sections.push({ id: sec.id, title: sec.title, layout: 'row', items, more: true });
          } catch (error) {
            if (error && error.code === 'CANCELLED') throw error;
          }
        }
        return { items: sections, next: null };
      },

      async listSection(params, ctx) {
        const id = norm(params.sectionId);
        if (!id) throw new hg.PluginError('INVALID_ARGUMENT', '缺少分区');
        return listPage(id, params.cursor, ctx);
      },
    },

    catalog: {
      async getCategories() {
        return TREE.map(node => {
          const out = { id: node.id, label: node.label };
          if (node.children) out.children = node.children.map(c => ({ id: c.id, label: c.label }));
          return out;
        });
      },

      async list(params, ctx) {
        const id = norm(params.categoryId) || '15';
        return listPage(id, params.cursor, ctx);
      },
    },

    search: {
      async search(params, ctx) {
        const q = norm(params.query).trim();
        if (!q) return { items: [], next: null };
        const html = await fetchFirst(`/vodsearch/${encode(q)}-------------.html`, ctx);
        const items = parseCards(html).filter(it => it.title.includes(q.slice(0, 4)) || q.length < 3);
        return { items: items.length ? items : parseCards(html), next: null };
      },
    },

    media: {
      async getDetail(params, ctx) {
        const id = norm(params.id || params.mediaId).trim();
        if (!/^\d+$/.test(id)) throw new hg.PluginError('INVALID_ARGUMENT', '作品 ID 不合法');
        return detailPage(id, ctx);
      },

      async resolvePlayback(params, ctx) {
        const id = norm(params.mediaId || params.id).trim();
        if (!/^\d+$/.test(id)) throw new hg.PluginError('INVALID_ARGUMENT', '作品 ID 不合法');
        const detail = await detailPage(id, ctx);
        const playlist = detail.playlists.find(p => p.id === params.playlistId) || detail.playlists[0];
        const wanted = norm(params.episodeId);
        let ep = playlist.episodes.find(e => e.id === wanted);
        if (!ep) {
          const tail = wanted.match(/(\d+)$/);
          const n = tail ? Number(tail[1]) : NaN;
          if (Number.isInteger(n) && n >= 1) {
            ep = playlist.episodes.find(e => e.id.endsWith('e' + n)) || playlist.episodes[n - 1];
          }
        }
        if (!ep) ep = playlist.episodes[0];
        const url = await resolveFromPlayer(ep.url, ctx);
        return {
          streams: [
            {
              url,
              kind: 'media',
              format: 'hls',
              label: ep.label,
            },
          ],
        };
      },
    },
  };
};

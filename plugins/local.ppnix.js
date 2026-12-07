const origin = "https://www.ppnix.com";
const mediaPath = /^\/(movie|tv)\/(\d+)\.html$/;
const categories = [{ id: "movie", label: "Movie" }, { id: "tv", label: "TV Show" }];
const subtitleInfo = {
  en: { language: "en", label: "English" },
  cn: { language: "zh-Hans", label: "简体中文" },
  tw: { language: "zh-Hant", label: "繁體中文" },
};

export const meta = {
  id: "local.ppnix", name: "PPnix", version: "0.1.1", protocol: 1,
  homepage: "https://www.ppnix.com/", linkDomains: ["www.ppnix.com"],
  requires: [{ type: "api", name: "html.parse" }],
};

export default function (hg) {
  async function document(path, ctx) {
    const res = await hg.http.fetch({ url: new URL(path, origin).href, signal: ctx.signal, responseType: "text" });
    if (!res.ok) throw new hg.PluginError(res.status === 404 ? "NOT_FOUND" : "UPSTREAM_ERROR", `PPnix HTTP ${res.status}`);
    const html = typeof res.data === "string" ? res.data : "";
    // 宿主 html 解析器的 script 節點拿不到內文，所以原字串一併帶出，詳情頁用 regex 讀 infoid / m3u8。
    return { doc: hg.html.parse(html), html };
  }

  function type(path) { return path.startsWith("/tv/") ? "series" : "movie"; }

  function cards(doc) {
    const items = [];
    const seen = new Set();
    const thumbs = doc.select("a.thumbnail");
    for (const a of thumbs.length ? thumbs : doc.select("h2 a")) {
      const id = a.attr("href");
      const img = a.first("img");
      const title = img?.attr("alt") || a.text().trim();
      const cover = img?.attr("src");
      if (!mediaPath.test(id) || !title || seen.has(id)) continue;
      seen.add(id);
      items.push({ id, title, type: type(id), cover: cover ? new URL(cover, origin).href : undefined });
    }
    return items;
  }

  async function page(path, ctx) {
    const { doc } = await document(path, ctx);
    const items = cards(doc);
    const next = doc.first(".pagination .next-page a")?.attr("href");
    return { items, next: /^\/(?:movie|tv|search)\//.test(next) ? next : null };
  }

  async function detail(id, ctx) {
    const match = mediaPath.exec(id);
    if (!match) throw new hg.PluginError("NOT_FOUND", "PPnix 作品地址无效");
    const { doc, html } = await document(id, ctx);
    const title = doc.first(".product-title");
    const script = html;
    const rawEpisodes = /\bm3u8=\[([\s\S]*?)\]/.exec(html)?.[1];
    if (!title || !rawEpisodes) throw new hg.PluginError("UPSTREAM_CHANGED", "PPnix 页面缺少标题或分集");
    const episodes = [...rawEpisodes.matchAll(/'([\w-]+)'/g)].map((m, i) => ({
      id: m[1], index: i + 1, label: m[1], episodeNumber: /^\d+$/.test(m[1]) ? Number(m[1]) : undefined,
    }));
    if (!episodes.length) throw new hg.PluginError("NOT_FOUND", "PPnix 暂无分集");
    const cover = doc.first(".product-header img.thumb")?.attr("src");
    return {
      item: { id, title: title.ownText(), type: type(id), cover: cover ? new URL(cover, origin).href : undefined,
        year: Number(/\((\d{4})\)/.exec(title.text())?.[1]) || undefined,
        description: doc.first(".product-excerpt span")?.text(),
        playlists: [{ id: "main", episodes }] },
      videoId: match[2],
      languages: (/\bsub='([^']*)'/.exec(html)?.[1] || "").split("|").filter(code => Object.hasOwn(subtitleInfo, code)),
    };
  }

  return {
    home: {
      listSection({ sectionId, cursor }, ctx) {
        const target = cursor || (sectionId.startsWith('p:') ? sectionId.slice(2) : '');
        if (!/^\/(?:movie|tv)\//.test(target)) throw new hg.PluginError('INVALID_ARGUMENT', '首页分区无效');
        return page(target, ctx);
      },
      async getSections(_, ctx) {
        const { doc } = await document('/', ctx);
        const items = [];
        for (const block of doc.select('.lists')) {
          const head = block.first('header');
          const heading = head && head.first('h3');
          if (!heading) continue;
          const rows = cards(block);
          if (!rows.length) continue;
          const href = head.first('a[href]')?.attr('href');
          const more = /^\/(?:movie|tv)\//.test(href || '');
          items.push({ id: items.length === 0 ? 'featured' : more ? 'p:' + href : 's' + items.length, title: heading.text().trim(), layout: 'grid', items: rows, more });
        }
        return { items, next: null };
      },
    },
    catalog: {
      getCategories() { return categories; },
      list({ categoryId, cursor }, ctx) { return page(cursor || `/${categoryId}/`, ctx); },
    },
    search: {
      search({ query, cursor }, ctx) {
        return page(cursor || `/search/${encodeURIComponent(query.replaceAll("-", " "))}--.html`, ctx);
      },
    },
    media: {
      matchUrl({ url }) {
        const input = new URL(url);
        return input.origin === origin && mediaPath.test(input.pathname) ? { mediaId: input.pathname } : null;
      },
      async getDetail({ id }, ctx) { return (await detail(id, ctx)).item; },
      async resolvePlayback({ mediaId, episodeId }, ctx) {
        const { item, videoId, languages } = await detail(mediaId, ctx);
        if (!item.playlists[0].episodes.some(e => e.id === episodeId)) throw new hg.PluginError("NOT_FOUND", "分集已不存在");
        return {
          streams: [{ format: "hls", url: `${origin}/info/m3u8/${videoId}/${episodeId}.m3u8` }],
          subtitles: languages.map(code => ({
            ...subtitleInfo[code], format: "srt", url: `${origin}/info/subtitle/${videoId}/${episodeId}/${code}.srt`,
          })),
        };
      },
    },
  };
}

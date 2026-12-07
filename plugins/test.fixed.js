export const meta = {
  id: 'test.fixed',
  name: '測試固定流',
  version: '1.0.1',
  protocol: 1,
  kind: 'source',
  description: 'HPP 驗收用虛構源：不連任何站點，只回傳一段公共 HLS 測試流。',
};

const DEMO = { id: 'demo1', title: '公共 HLS 測試流', type: 'movie', year: 2020 };

export default hg => ({
  home: {
    async getSections(params, ctx) {
      return { items: [{ id: 'demo', title: '測試分區', layout: 'row', items: [DEMO], more: false }], next: null };
    },
    async listSection(params, ctx) {
      return { items: [DEMO], next: null };
    },
  },
  catalog: {
    async getCategories(params, ctx) {
      return [{ id: 'demo', label: '測試' }];
    },
    async list(params, ctx) {
      return { items: [DEMO], next: null };
    },
  },
  search: {
    async search(params, ctx) {
      return { items: [DEMO], next: null };
    },
  },
  media: {
    async getDetail(params, ctx) {
      return {
        ...DEMO,
        description: '用嚟驗證網關的播放會話、HLS 改寫與分片代理。',
        playlists: [{ id: 'p0', label: '默認', episodes: [{ id: 'p0e0', label: '第1集', index: 1, episodeNumber: 1 }] }],
      };
    },
    async resolvePlayback(params, ctx) {
      return {
        streams: [
          {
            url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
            kind: 'media',
            format: 'hls',
            label: '第1集',
          },
        ],
      };
    },
  },
});

# hg-hub-sources

HGhub Web **HPP 1.0 單檔播放源** 的可用性快照（manifest 訂閱）。

訂閱位址：

```
https://raw.githubusercontent.com/lengthjimmy2-commits/hg-hub-sources/main/manifest/manifest.json
```

HGhub Web → 插件中心 →「列表訂閱」貼上；或 `POST /api/v1/subscriptions {"url": "<上面網址>"}`。

## 51 個源，全部實測拿得到分片

驗收方式：對每個源隨機挑作品 → 解析播放 → 取 m3u8（master 會追入子清單）→ **實取第一個分片，>5KB 才算可播**。
只回 m3u8 200 不計。下表「實測」欄係今次拿到的第一個分片大小或方式。

| 源 id | 名稱 | 實測 | 標記 |
|---|---|---|---|
| `101movies` | 101Movies | 分片 950716B |  |
| `ai2048` | 麻豆传媒AI | 分片 1797664B | 成人 |
| `apple` | 小苹果 | 分片 1092468B | 粵語 |
| `av591.source` | 591AV | 分片 931920B | 成人 |
| `bl911` | 911爆料网 | 分片 1300032B | 成人 |
| `cg91.source` | 91吃瓜 | 分片 1617936B | 成人 |
| `chengguo.source` | 橙果短剧 | 分片 6712928B | 成人 |
| `ck69.source` | 黄色仓库 | 分片 2162000B | 成人 |
| `dbku.source` | 独播库 | 分片 667024B |  |
| `dhvideo.source` | 豆花电影网 | 分片 4111184B |  |
| `djdq` | 短剧大全 | 分片 2358848B |  |
| `duoduo` | 多多追剧 | 分片 1037008B |  |
| `ffzy.source` | 非凡资源网 | 分片 687140B | 粵語 |
| `girigiri.source` | GiriGiri | 分片 1776036B |  |
| `gscenes` | 基色短剧 | 分片 448576B | 成人 |
| `haose` | 好色TV | 分片 2305824B | 成人 |
| `heiliao.source` | 黑料网 | 分片 1665696B | 成人 |
| `hhkan.source` | 好好看 | 分片 372240B |  |
| `hkmovie.source` | 港剧网（粤语） | 分片 1980032B | 粵語 |
| `hl365.source` | 黑料不打烊 | 分片 1417344B | 成人 |
| `hlws.source` | 51黑料 | 分片 1518112B | 成人 |
| `hongniu.source` | 红牛资源 | 分片 880224B | 粵語 |
| `huangdou.source` | 黄桃短剧 | 分片 4261408B | 成人 |
| `huangguo` | 黄果短剧 | 分片 1680544B | 成人 |
| `huangguo.source` | 黄果短剧 | 分片 5122256B | 成人 |
| `huangguoac` | 黄果漫剧 | 分片 4391872B | 成人 |
| `huangpp` | 黄泡泡 | 分片 3031504B | 成人 |
| `ikunzy.source` | ikun资源站 | 分片 316028B | 粵語 |
| `iqiyizy.source` | 爱奇艺资源站 | 分片 1108711B | 粵語 |
| `j18` | 18J.TV | 分片 629440B | 成人 |
| `jable.tv` | Jable | 分片 1593120B | 成人 |
| `jisu.source` | 极速追剧 | 分片 652360B |  |
| `jpyy` | 金牌影视 | 分片 1008432B | 粵語 |
| `local.cxkjg` | 创享影视 | 分片 526776B |  |
| `manko.source` | Manko | 分片 135924B | 成人 |
| `modu.source` | 魔都资源网 | 分片 451576B | 粵語 |
| `mrds` | 每日大赛 | 分片 1574512B | 成人 |
| `netflixgc.source` | 奈飞工厂 | 分片 89488B |  |
| `ningguo` | 柠果 | 分片 431280B | 成人 |
| `pianku.source` | 片库 | 分片 974780B | 粵語 |
| `porna91` | 91Porna | 分片 1370912B | 成人 |
| `porny` | 91Porny（九色） | 分片 146828B | 成人 |
| `ppp.source` | PPP.Porn | 分片 931920B | 成人 |
| `tangxin` | 糖心Vlog | 分片 1503632B | 成人 |
| `tangxin.vlog` | 糖心Vlog | 分片 1503632B | 成人 |
| `taoguo` | 桃果 | 分片 1203776B | 成人 |
| `test.fixed` | 測試固定流 | 分片 1915156B |  |
| `vsmov.source` | VSMov | 分片 1947241B |  |
| `xx9` | 主播视频 | 分片 1950320B | 成人 |
| `yhzy.source` | 樱花资源 | 分片 242896B | 粵語 |
| `youguo` | 柚果 | 分片 601984B | 成人 |

## 說明

- 只收錄今次實測拿得到分片的源；驗不到（站方死、Cloudflare 封、m3u8 502/404、分片 0B）一律不入 manifest。
- 成人源已標記，HGhub Web 要開 `showAdult` 才會顯示內容。
- 部分源的分片是絕對上游位址（瀏覽器直連 CDN），檢查時係直接抓上游；其餘經網關 `/media/<session>/` 代理。
- GitHub raw 有 2–5 分鐘 CDN 快取，剛推完在網關按「檢查更新」可能仍見舊版本。
- 上游隨時改版／封 IP，可播狀態會變；定期重跑體檢重建 manifest。

## 重新體檢

```bash
# 119 上執行（5 並行）
python3 /tmp/source_health.py            # 全部啟用源
python3 /tmp/source_health.py --failed --seq   # 只重驗失敗源、序列執行
# 之後重建 manifest
python3 /tmp/pack_plugins.py && python3 build_repo_manifest.py
```

## 授權與來源

- 插件檔多數改寫自 **poisonhs/HGhub-Plugin** 的採集源模板（蘋果CMS／maccms10／服務端渲染爬蟲）；
  `yhzy`、`ffzy`、`hongniu`、`hkmovie`、`modu`、`huarenok`、`bdzy`、`test.fixed` 為本倉庫自行編寫。
- 本倉庫只提供接口適配代碼，不托管任何影片；內容版權屬原站。

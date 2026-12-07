# hg-hub-sources

HGhub Web **HPP 1.0 單檔播放源**（manifest 訂閱）。

訂閱位址：

```
https://raw.githubusercontent.com/lengthjimmy2-commits/hg-hub-sources/main/manifest/manifest.json
```

## 63 個源，每個都實取過首分片

驗收標準：抽作品 → 解析播放 → 取 m3u8（master／子清單會一直追）→ **實取第一個分片 >5KB** 才算可播；只回 m3u8 200 不算。
上游會變，個別源今日可播、聽日可能死；跑一次體檢腳本就可以重建清單。

| 源 id | 名稱 | 標記 |
|---|---|---|
| `101movies` | 101Movies |  |
| `4kav` | 4k-av |  |
| `ai2048` | 麻豆传媒AI | 成人 |
| `apple` | 小苹果 | 粵語 |
| `auete.source` | Auete影视 |  |
| `av591.source` | 591AV | 成人 |
| `avjb` | AVJB | 成人 |
| `bl911` | 911爆料网 | 成人 |
| `cg91.source` | 91吃瓜 | 成人 |
| `chengguo.source` | 橙果短剧 | 成人 |
| `ck69.source` | 黄色仓库 | 成人 |
| `dbku.source` | 独播库 |  |
| `dhvideo.source` | 豆花电影网 |  |
| `djdq` | 短剧大全 |  |
| `duoduo` | 多多追剧 |  |
| `ffzy.source` | 非凡资源网 | 粵語 |
| `girigiri.source` | GiriGiri |  |
| `gscenes` | 基色短剧 | 成人 |
| `haose` | 好色TV | 成人 |
| `heiliao.source` | 黑料网 | 成人 |
| `hhkan.source` | 好好看 |  |
| `hkdoll` | 玩偶姐姐 | 成人 |
| `hkmovie.source` | 港剧网（粤语） | 粵語 |
| `hl365.source` | 黑料不打烊 | 成人 |
| `hlws.source` | 51黑料 | 成人 |
| `hongniu.source` | 红牛资源 | 粵語 |
| `huangdou.source` | 黄桃短剧 | 成人 |
| `huangguo` | 黄果短剧 | 成人 |
| `huangguo.source` | 黄果短剧 | 成人 |
| `huangguoac` | 黄果漫剧 | 成人 |
| `huangpp` | 黄泡泡 | 成人 |
| `ikunzy.source` | ikun资源站 | 粵語 |
| `iqiyizy.source` | 爱奇艺资源站 | 粵語 |
| `j18` | 18J.TV | 成人 |
| `jable.tv` | Jable | 成人 |
| `jisu.source` | 极速追剧 |  |
| `jpyy` | 金牌影视 | 粵語 |
| `local.cxkjg` | 创享影视 |  |
| `local.ppnix` | PPnix |  |
| `madou` | 麻豆社 | 成人 |
| `manko.source` | Manko | 成人 |
| `meiguo` | 美果 | 成人 |
| `modu.source` | 魔都资源网 | 粵語 |
| `mrds` | 每日大赛 | 成人 |
| `netflixgc.source` | 奈飞工厂 |  |
| `ningguo` | 柠果 | 成人 |
| `pianku.source` | 片库 | 粵語 |
| `porna91` | 91Porna | 成人 |
| `pornhub` | Pornhub | 成人 |
| `pornlulu` | 撸撸视频 Pornlulu | 成人 |
| `porny` | 91Porny（九色） | 成人 |
| `ppp.source` | PPP.Porn | 成人 |
| `tangxin` | 糖心Vlog | 成人 |
| `tangxin.vlog` | 糖心Vlog | 成人 |
| `taoguo` | 桃果 | 成人 |
| `test.fixed` | 測試固定流 |  |
| `vsmov.source` | VSMov |  |
| `xx9` | 主播视频 | 成人 |
| `yhzy.source` | 樱花资源 | 粵語 |
| `yingxi.source` | 影夕视频 | 粵語 |
| `youguo` | 柚果 | 成人 |
| `zy155.source` | 155资源站 | 成人 |
| `zy360.source` | 360资源站 |  |

## 已修的源（今次）

- `local.ppnix`、`4kav`、`auete.source`、`avjb`、`madou`、`pornhub`：之前驗收腳本把含 `/` 的 media id 編碼錯，誤報「冇分集」，其實一直可播。
- `yingxi.source`：網關 HLS 重寫 bug — 站內 `m3u8proxy.php?u=<base64 真址>` 的子清單用錯 base，相對片段漏成 `/20261007/xxx.ts`（404）；另加 body `#EXTM3U` 嗅探（CDN 常回 octet-stream）。
- `local.pianku`、`local.dapian`：maccms 的 `player_aaa={...}` 在 `<script>` 內，宿主 HTML 解析器拿不到 script 內文 → 改成直接對原始 HTML 做 regex。
- `hdmoli`：`hdmoli.pro` 已 301 去 `hdmoli.com`（轉做下載站），按發布頁 `hdmo.li` 改去 `www.hdmoli.me`，詳情已正常。

## 未修（附原因）

- `local.dapian`、`local.kanmovie`：播放 CDN（`vv.jisuzyv.com`／`v.gsuus.com`／`play.xluuss.com`）對本機 IP 一律回 **444**（http/https 都係），屬地區封鎖，改插件無用。
- `local.pianku`：多數分集解到嘅線路係 403 `smart.m3u` 或大站頁；已加「逐線路揀乾淨 .m3u8」，但個別作品仍失敗。
- `hdmoli` 播放：新模板 `player_aaaa` 用 `encrypt:3`（hex→base64→加密），舊 `/api/webvideo*.php` 已 404，要逆向 JS 解碼邏輯。

## 授權與來源

- 插件檔多數改寫自 **poisonhs/HGhub-Plugin** 的採集源模板（蘋果CMS／maccms10／SSR 爬蟲）；`yhzy`、`ffzy`、`hongniu`、`hkmovie`、`modu`、`huarenok`、`bdzy`、`test.fixed` 為本倉庫自行編寫。
- 本倉庫只提供接口適配代碼，不托管任何影片；內容版權屬原站。

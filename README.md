# hg-hub-sources

HGhub Web 自製 **HPP 1.0 單檔播放源**（manifest 訂閱）。

訂閱位址（manifest）：

```
https://raw.githubusercontent.com/lengthjimmy2-commits/hg-hub-sources/main/manifest/manifest.json
```

在 HGhub Web → 插件中心 →「列表訂閱」貼上上面網址即可看到清單與更新狀態；
或用 `POST /api/v1/admin/plugins/import` 傳 `{"url": "<manifest 網址>"}`。

## 插件清單

| id | 名稱 | 說明 |
|---|---|---|
| `yhzy.source` | 樱花资源（粤语） | 蘋果CMS `yhzy.cc`：香港劇 1655 部，搜索／分類／詳情／m3u8 直連 |
| `ffzy.source` | 非凡资源网（粤语） | 非凡 `cj.ffzyapi.com`：香港劇 2340 部；多線路按 m3u8 集數排序，真線路排第一（`playlists[0]` 常是 `/share/` HTML 頁） |
| `hongniu.source` | 红牛资源（粤语） | 紅牛 `hongniuzy2.com`：港澳劇 523 部；`type_pid` 全 null 已自建父級分類 |
| `hkmovie.source` | 港剧网（粤语） | `hkmovie.net` 服務端渲染爬蟲：TVB 劇集／電影，分頁用 `cursor`，搜索走 `div.tvb-result` |
| `modu.source` | 魔都资源网（粤语） | 魔都 `mdzyapi.com`：香港劇 694 部；`wd=粤语` 回 0 → 用香港／港劇分類 fallback |
| `huarenok.source` | 华人OK影院 | `huarenok.com` maccms10 SSR：6 分區、港台劇、粵語篩選（36/頁）⚠️ |
| `bdzy.source` | 百度资源 | `bdzy7.com`：港澳劇 `t=17`，父級自建 ⚠️ |
| `test.fixed` | 測試固定流 | 虛構驗收源：不連任何站點，只回公共 HLS 測試流，用於驗證播放會話／m3u8 改寫／分片代理 |

### ⚠️ 已知狀況（請勿當成 bug 亂改）

- `huarenok.source`：上游 CDN `cdnhr2.b-cdn.net` 被 BunnyCDN 停用（403 `Domain suspended or not configured`，Node LA1-994），
  **任何人任何 IP 都播不到**，要等站方修。插件本身瀏覽全通（首頁 6 區、港台劇 64、粵語 36、詳情 25 集）。
- `bdzy.source`：`bdzy7.com` 的 m3u8 主機對伺服器端請求回 403（7 組 header 變體 + 4 個第三方代理全試過），瀏覽正常但播不到。
- 其餘 6 個源都實測可取分片（>5KB）。

## 粵語源標記

`yhzy`、`ffzy`、`hongniu`、`hkmovie`、`modu` 在 HGhub Web 標記為粵語源
（`POST /api/v1/admin/plugins/:id/cantonese` body `{"cantonese":true}`），會出現在「粵語專區」。
本倉庫的 manifest 不帶這個標記（屬於網關側設定），導入後自行標記。

## 技術要點（HPP 1.0）

- 單檔 ESM：`export const meta = {...}` + `export default hg => ({ home, catalog, search, media })`
- 沙箱限制：script 2 MiB、memory 64 MiB、result 8 MiB、depth 32、執行預算 15 秒（結構類 22 秒）
- 蘋果CMS 源只需改 `APIS` / `HOME_TYPES` / `HIDDEN_TYPES` / `PARENT_OF`
- `type_pid` 全 null 的站要自建 `PARENT_OF`，並同時改「頂層過濾」與「kid 分組」兩處
- 同一採集商有多個 API 域名、播放主機各異：m3u8 403 時先試同家其他接口域名（`ffzy3.tv` → `cj.ffzyapi.com` 就係咁救回）
- 粵語過濾一定要驗片名：部分站 search 會無視關鍵字回一堆無關片

## 更新方式

改完插件 → 同步改 `manifest/manifest.json` 的 `version`（網關以版本號判斷有沒有更新）→
```bash
cd ~/hghub-plugin-repo
git add -A && git commit -m 'xxx.source 1.0.2' && git push origin HEAD:main
```
GitHub raw 有約 2–5 分鐘 CDN 快取，剛推完在 HGhub 按「檢查更新」可能仍見舊版本，等一會再按。
網關側：插件中心 → 列表訂閱 → 檢查 → 安裝（實測 `test.fixed` 1.0.0→1.0.1 可以正常 update/install）。

## 授權

插件代碼可自由使用、修改、再分发。各源內容版權屬原站，本倉庫只提供接口適配，不托管任何影片。

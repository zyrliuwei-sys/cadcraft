# Chrome Web Store 上架素材 — CADCraft Guide (Unofficial) v1.0.0

> 本文件供在开发者后台填写时复制粘贴。商店字段以英文为主；中文说明只是给你看的。
> 上传包：`extension/dist/cadcraft-extension-v1.0.0.zip`（zip 根目录就是 `manifest.json`）。

## 1. 基本信息（Store listing → Product details）

| 字段                                      | 填写内容                                                                                                      |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Name（来自 manifest，自动读取）           | `CADCraft Guide: CAD Shortcuts & Commands (Unofficial)`                                                       |
| Summary（manifest description，自动读取） | `Unofficial cadcraft.org guide: open CADCraft online, get the download, look up CAD shortcuts and tutorials.` |
| Category                                  | **Tools**（备选：Education）                                                                                  |
| Language                                  | English（另含 中文简体 / Italiano / Português (Brasil) / Deutsch 界面翻译，商店会自动识别 `_locales`）        |
| Official URL / Homepage                   | `https://cadcraft.org/`                                                                                       |
| Support URL                               | `https://cadcraft.org/contact`                                                                                |
| Privacy policy URL                        | `https://cadcraft.org/privacy-policy`                                                                         |

### Detailed description（复制下面整段）

```
CADCraft Guide is a small, free toolbar helper from cadcraft.org, an independent community guide to the open-source CAD app CADCraft.

Click the toolbar icon (or press Alt+Shift+K) to:

• Open CADCraft online – jump straight to the browser version to draw and edit DWG/DXF files.
• Download CADCraft – go to the guide's download page for the free Windows, macOS and Linux desktop app.
• Use quick file tools – DWG viewer, DXF viewer and DWG to PDF pages on cadcraft.org.
• Look up CAD shortcuts – 110+ command aliases, object snaps, Ctrl combinations and function keys (L, PL, TR, O, H, DLI, LA, F3, F8…), grouped by Draw, Modify, Layers, Dimensions, Blocks, View, Snaps and Keys. Search by alias, command name or task. Notes show where CADCraft behaves differently from AutoCAD (for example F1 opens the command list).
• Find tutorials and guides – searchable list of step-by-step tutorials (layers, dimensions, blocks, hatch, opening DXF, plotting to PDF) and articles (opening DWG files, DWG to PDF, DXF vs DWG, free AutoCAD alternatives and more).

Privacy first:
• No permissions requested.
• No data collected, no tracking, no account.
• Everything runs locally inside the popup. Links simply open cadcraft.org pages in a new tab.

Interface available in English, Chinese (Simplified), Italian, Portuguese (Brazil) and German. Links open the matching language version of cadcraft.org where one exists.

Disclaimer: This is an unofficial, independent guide. It is not the official CADCraft project and is not affiliated with, endorsed by, or supported by the ArtCraft team or Autodesk, Inc. CADCraft and ArtCraft belong to their respective owners. AutoCAD is a registered trademark of Autodesk, Inc. and is mentioned only to describe compatible keyboard shortcuts.
```

## 2. 图片素材（Store listing → Graphic assets）

| 素材                       | 文件                                               | 规格                                 |
| -------------------------- | -------------------------------------------------- | ------------------------------------ |
| Store icon                 | `store-assets/store-icon-128.png`                  | 128×128 PNG（96×96 图案 + 透明边距） |
| Screenshot 1               | `store-assets/screenshot-1-start-1280x800.png`     | 1280×800                             |
| Screenshot 2               | `store-assets/screenshot-2-shortcuts-1280x800.png` | 1280×800                             |
| Screenshot 3               | `store-assets/screenshot-3-guides-1280x800.png`    | 1280×800                             |
| Small promo tile           | `store-assets/promo-small-440x280.png`             | 440×280                              |
| Marquee promo tile（可选） | `store-assets/promo-marquee-1400x560.png`          | 1400×560                             |

## 3. Privacy practices 标签页

### Single purpose（单一用途说明）

```
The extension has one purpose: a quick-access guide for the open-source CAD app CADCraft. Its toolbar popup links to cadcraft.org pages (open CADCraft online, download, tutorials, file tools) and shows a built-in, searchable reference of CAD keyboard shortcuts and tutorials.
```

### Permission justification（权限说明）

本扩展 **不申请任何权限**（manifest 中没有 `permissions`、`host_permissions`、`optional_permissions`，也没有 content script）。后台若仍显示需要填写的权限栏，可填：

```
No permissions are requested. The popup only contains static HTML, CSS and JavaScript packaged with the extension; links open cadcraft.org in a new tab through normal anchor links.
```

### Remote code（远程代码）

选择 **No, I am not using remote code**。

```
All JavaScript (popup.js, data.js) is included in the package. The extension does not load or evaluate any external scripts, and its content security policy is script-src 'self'.
```

### Data usage（数据使用）

- 所有数据类型都 **不勾选**（不收集个人身份信息、健康、财务、认证、通讯、位置、浏览记录、用户活动、网站内容）。
- 三项声明全部勾选：
  - I do not sell or transfer user data to third parties, outside of the approved use cases
  - I do not use or transfer user data for purposes that are unrelated to my item's single purpose
  - I do not use or transfer user data to determine creditworthiness or for lending purposes

### 隐私声明要点（可补充进 https://cadcraft.org/privacy-policy 的一个小节）

```
CADCraft Guide browser extension
The CADCraft Guide extension does not collect, store, or transmit any personal data. It requests no browser permissions, does not read the pages you visit, and has no analytics or tracking code. The shortcut and tutorial lists are bundled inside the extension. When you click a link, cadcraft.org opens in a new tab; links carry utm_source=chrome-extension so that the site's normal analytics can count visits that came from the extension. Visits to cadcraft.org are covered by the rest of this privacy policy.
```

## 4. 审核注意事项（给你自己看的）

- 名称、描述、截图里都写了 **Unofficial / 非官方** 和与 ArtCraft、Autodesk 无关联的声明，避免被判定为冒充（Impersonation）。不要把名称改成单独的 "CADCraft" 或带 "AutoCAD" 字样。
- 提交前建议把上面的"隐私声明要点"加到网站隐私政策页，审核员会打开 Privacy policy URL 检查。
- 发行者（Publisher）资料里的联系邮箱需要验证，否则无法提交。
- 链接带有 `utm_source=chrome-extension&utm_medium=popup`，上架后可在网站统计里看到扩展带来的流量。
- 以后更新：改 `manifest.json` 的 `version`（例如 1.0.1），重新打包后在后台 "Package → Upload new package" 上传。

## 5. 重新打包命令

```bash
cd extension && rm -f dist/cadcraft-extension-v1.0.0.zip && zip -r -X dist/cadcraft-extension-v1.0.0.zip manifest.json popup.html popup.css popup.js data.js icons _locales
```

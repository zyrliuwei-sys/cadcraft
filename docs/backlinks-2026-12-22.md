# 工具页外链清单（2026-12-22）

目标页：`/dwg-viewer`、`/dxf-viewer`、`/online`。只选主题相关、有人在用的网站，一站一次，提交时说明自己是网站维护者。以下都**还没提交**。

## 建议提交

| 顺序 | 网站                                                                                     | 目标页      | 依据                                                                                            | 需要什么                             |
| ---- | ---------------------------------------------------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------------- | ------------------------------------ |
| 1    | [Awesome-AECO](https://github.com/awesome-aeco/Awesome-AECO)（63 星）                    | /dwg-viewer | 建筑工程工具列表；12-20 当天合并了 4 个 PR；接受没有代码仓库的免费网站；目前没有 DWG 在线查看器 | GitHub 账号，提 PR                   |
| 2    | [awesome-cnc](https://github.com/blackveilprecision/awesome-cnc)（6 星）                 | /dxf-viewer | CAD 分类收了同类的 STEP 在线查看器；填 issue 表单，机器人初审                                   | GitHub 账号，填表单                  |
| 3    | [AlternativeTo](https://alternativeto.net/)                                              | /dwg-viewer | 同类 BlinkCAD 已有条目；现有 CADCraft 条目属于官方，不要改它，单独新建查看器条目                | AlternativeTo 账号                   |
| 4    | [All3DP：The Best Free DWG Viewers](https://all3dp.com/2/best-free-dwg-viewers-autocad/) | /dwg-viewer | 主题完全对应的评测文章，难度最高、价值也最大                                                    | 用 support@cadcraft.org 给编辑发邮件 |

## 暂时不提交

- [awesome-laser-cutting](https://github.com/ad-si/awesome-laser-cutting)（111 星）：要求项目满 4 个月，并有 100 星或第三方报道。域名 2026-10-13 注册，最早 2027-02-13 再看。
- [mlightcad/awesome-cad](https://github.com/mlightcad/awesome-cad)（273 星）：已收录 CADCraft（链接到官方仓库），规则要求避免重复条目；维护者自己也做在线查看器。
- [mhatalski/awesome-cnc](https://github.com/mhatalski/awesome-cnc)（75 星）：最后更新是 2023 年，PR 没人处理。
- thefreecountry.com：证书错误，打不开。
- SelfCAD、Wondershare、ZWSOFT 的榜单：同行自家博客，收录可能性低。

## 文案

### 1. Awesome-AECO

PR 标题：`Add CADCraft.org DWG Viewer to CAD (Computer-Aided Design)`

加在 CAD 分类末尾：

```markdown
- **CADCraft.org DWG Viewer**
  Free browser-based viewer for DWG drawings with layer visibility and length and area measurement. Files are read on the user's device without an upload or account.
  _Website: [cadcraft.org/dwg-viewer](https://cadcraft.org/dwg-viewer)_
```

PR 说明：

> Adds a free DWG viewer to the CAD section. It opens DWG 2000 and later in the browser, lists layers and measures lengths and areas. There is a sample floor plan on the page, so you can try it without a file. It shows 2D model space only; layouts and some object types may differ from AutoCAD.
>
> Disclosure: I maintain cadcraft.org. It is an independent community site, not the official CADCraft project, and is not affiliated with Autodesk.

### 2. awesome-cnc

- Name: `CADCraft.org DXF Viewer`
- Link: `https://cadcraft.org/dxf-viewer`
- Category: `CAD`
- Description: `Free browser-based DXF viewer for checking layers and measuring lengths and areas before cutting; files stay on your device and no account is needed.`
- Pricing: `Free (closed source)`；Affiliation: `I made it or work on it`
- Why does it belong: `Lets a machinist check a DXF's layers and sizes in the browser before CAM. I maintain this site. It is an independent community site, not the official CADCraft project.`

### 3. AlternativeTo

- Name: `CADCraft.org DWG Viewer`
- URL: `https://cadcraft.org/dwg-viewer`
- Short description: `Free online DWG viewer. Open a drawing in the browser, switch layers on and off, and measure lengths and areas without an account or upload.`
- Description:

> Opens DWG files (2000 format and later) in the browser. The drawing is read on your own device and is not uploaded. You can pan, zoom, show or hide layers, and click points to measure lengths and areas. A sample floor plan is included. It is read-only and shows 2D model space; a separate online editor on the same site can change the drawing and save it as DXF.
>
> Run by cadcraft.org, an independent community site. Not the official CADCraft project and not affiliated with Autodesk.

- License: Free / Proprietary。Platform: Online。Tags: dwg-viewer, cad-viewer, 2d-cad-viewer
- Alternative to: Autodesk Viewer, ShareCAD, Free DWG Viewer, BlinkCAD

### 4. All3DP 邮件

Subject: `A no-upload option for your free DWG viewers article`

> Hi All3DP team,
>
> I maintain cadcraft.org, an independent site about the open-source CAD app CADCraft. Your article "The Best Free DWG Viewers" covers the main options, and I'd like to suggest one that works differently: https://cadcraft.org/dwg-viewer
>
> It reads the DWG on the reader's own device, so the drawing isn't uploaded, and there is no account. It can switch layers and measure lengths and areas. The page has a sample floor plan, so you can test it in a few seconds.
>
> The limits: it is read-only, shows 2D model space, and takes files up to 128 MiB on a computer and 20 MiB on a phone.
>
> If it's useful for your next update, I'm happy to answer questions.
>
> Ben
> cadcraft.org

## 效果怎么看

- 记录提交日期和结果；4 周后看 GSC 里 `/dwg-viewer`、`/dxf-viewer` 的非品牌词排名和站内的来源访问。
- 列表和目录链接多半带 nofollow，主要价值是带来真实用户和第三方提及。

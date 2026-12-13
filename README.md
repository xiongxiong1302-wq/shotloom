# 镜拍 · Shotloom

把故事拆成镜头，把镜头剪成一支竖屏短片。只需下载一个 HTML 文件，在电脑上离线使用。

[**下载镜拍**](https://github.com/xiongxiong1302-wq/shotloom/releases/latest/download/Shotloom.html)　·　[观看 18 秒样片《月亮收件处》](https://github.com/xiongxiong1302-wq/shotloom/releases/latest/download/Moonpost.mp4)　·　[查看样片复核包](https://github.com/xiongxiong1302-wq/shotloom/releases/latest/download/Moonpost-review.zip)　·　[全部版本](https://github.com/xiongxiong1302-wq/shotloom/releases)

![镜拍工作台，左侧编排分镜，中央播放竖屏预览，右侧编辑镜头和台词](studio.png)

## 先剪一支片

用新版桌面 Chrome 打开下载的 `Shotloom.html`，按空格播放。小狐狸给忘记开灯的月亮寄去一只萤火虫。信封飞过山谷，月亮给它回了整片星空。三幕动画由路径逐帧绘制，配乐《夜信》由浏览器合成。样片配有中文字幕，无人声。

1. **全片**　新建项目，写下角色的衣着、外貌、声音和画风。它们会出现在每一镜的提示词中。
2. **镜头**　写出动作、表情和台词，选择运镜。每镜 1–10 秒，全片最多 12 镜，按 0.1 秒调整。点击「查看本镜提示词」取得六段文字，其中会带入上一镜的动作。可将提示词复制到常用的创作工具。
3. **剪辑**　导入图片或视频，选择铺满裁切或完整显示。素材入点从源视频开头计时。对白的起止时间从当前镜头开头计时。选择本机配音文件时，请为它留够时间。原声和对白会自动压低配乐。
4. **复核**　处理缺失的素材、台词越界和标记为需返工的镜头。先看首、中、尾三帧，再播放全片听对白、检查人物和转场。重复的表情、动作和运镜会收到提示。确认进度由剪辑者标记。
5. **导出**　可选择 720 × 1280 或 360 × 640，均为 30 fps。程序优先使用 H.264 和 AAC 生成 MP4。如果浏览器不提供相应编码器，会尝试 VP9 和 Opus 生成 WebM。也可单独下载 SRT 字幕。

**保存项目** 会下载 JSON，其中保留了素材文件名、分镜和参数。关闭页面后需要重新选择外部素材和配音，选回同名文件可沿用裁切设置。请自行保留原文件并核对版本。示例动画无需外部素材。

## 审片与交接

复核包可在剪辑未完成时导出。解压后先打开 `review.jpg`，每行是一个镜头。

| 文件 | 用途 |
| --- | --- |
| `project.json` | 在镜拍中重新打开分镜 |
| `manifest.json` | 核对镜头时间、素材、状态和待办事项 |
| `prompts.txt` | 按镜头排列的提示词 |
| `frames/` | 每个可用镜头的无字幕首帧、中间帧、末帧 |
| `captions.srt`、`captions.json` | 毫秒级字幕。台词时间错误时暂不生成 |

页面不发起网络请求，无需账号或 API 密钥。复核包包含文件名、台词和画面，分享前请查看内容。原视频和配音文件不嵌入复核包。

## 适用范围

- 镜拍支持编排提示词和本地剪辑。新故事的画面由创作者提供。内置的三段动画始终描绘《月亮收件处》。没有云端生成、自动配音或对口型服务。
- 每镜支持一段字幕、一条配音和可选原声。运镜可应用到内置动画和铺满的图片。视频使用原运镜。镜头之间采用直接切换。
- 建议使用 MP4、WebM、JPEG、PNG、WebP 和 WAV。单个画面文件上限 100 MB，视频 1–180 秒，单个配音上限 12 MB 和 10 秒。实际解码由浏览器决定。原声无法读取时可单独导入音频。
- 合成在内存中完成。较长视频和高分辨率文件需要更多内存，导出时请保持页面在前台。视频定位受源文件编码影响，音频编码可能在首尾增加少量静音。字体因系统而异。

## 给创作者和开发者

[SKILL.md](SKILL.md) 提供可复用的分镜工作流。也可以直接从 [example.json](example.json) 开始写新项目。命令行只使用 Node.js 内置模块。外部媒体须在编辑器里选择，命令行会把这些镜头标为待关联。

```sh
node plan.mjs example.json report
node plan.mjs example.json prompts
node plan.mjs example.json srt
node plan.mjs example.json captions
```

构建需要 Node.js 20 或更新版本和 npm。浏览器测试使用已安装的桌面 Chrome，可设置 `CHROME_PATH` 指定程序路径。

```sh
npm ci --ignore-scripts
npm run check
npm run test:browser
```

构建产物为 `dist/Shotloom.html`。在支持 MP4 编码的电脑上，`SAVE=./dist npm run test:browser` 还会导出样片、复核包、截图和短测试片。可通过 [Issues](https://github.com/xiongxiong1302-wq/shotloom/issues) 反馈问题，请附系统、浏览器版本和使用虚构素材的复现步骤。

## English

Shotloom is an offline, Chinese-language editor for vertical shorts. Download [Shotloom.html](https://github.com/xiongxiong1302-wq/shotloom/releases/latest/download/Shotloom.html) and open it in recent desktop Chrome. Play the original animated example or import your own footage, stills and voice clips. Export a film, timed subtitles or a review ZIP with three frames per shot. The editor writes prompts for use elsewhere. It has no hosted generation service. Saved projects reference local media by filename and require manual relinking.

[MIT license](LICENSE) · [Third-party notices](THIRD_PARTY_NOTICES.txt)

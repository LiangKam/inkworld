# INKWORLD · 字里山河

**[Play in your browser](https://liangkam.github.io/inkworld/)** · [中文说明](#中文) · [Concept gallery](https://liangkam.github.io/inkworld/gallery.html)

Draw a few strokes on paper. Each becomes a waterway through a small town in Jiangnan. Watch the roofs and bridges rise, ride a covered boat along your lines, then step ashore under a red umbrella. Return to the overhead view to see the original drawing.

Try [山 at water level](https://liangkam.github.io/inkworld/#mountain). Enter the town and drag upward to skim the reflections. Cruise beneath a stone arch to watch the traveler lower the umbrella. On shore, follow the lantern carriers across the bridge. The same gust moves the willow branches, shop banners and the traveler's ribbons.

### First visit

- Choose **Explore** to start with 水, the Chinese character for water. The boat rests for a moment, then follows the ink on its own. Select **Pause** to stay put, even before departure. Choose **Resume** to set off again. **Next stroke** switches waterways when the drawing has several strokes.
- Choose **Draw a world** to sketch with a mouse, pen or finger. The slider sets the brush width. Select **Bring to life** to follow your ink into the town.
- Drag to look around. On desktop, use W/S to row, Space to toggle cruising, E to go ashore or board, WASD to walk and Shift to run. H hides the controls, L releases a lantern and Escape returns to the overview. On touchscreens use the joystick and the on-screen buttons.
- The moon changes the light, the camera saves a clean PNG, and the music button toggles the synthesized score. Switch seasons beside the camera to see blossoms, summer rain, autumn maples or snow.

### Make it yours

You can draw your name in any writing system, a symbol or a freehand sketch. The site follows your browser language and offers 12 language choices under the globe icon.

1. Open [a snowy mountain town](https://liangkam.github.io/inkworld/#mountain&art=1&s=3). Choose **Remix** to keep the original strokes. Tap a stroke with the eraser to remove it, or use undo and redo. Choose **Bring to life** when you are ready to explore.
2. Open **Share** to name the piece and optionally credit the artist. Saving locally adds a copy to **My works** in this browser. Clearing site data will remove the collection. Export the editable `.inkworld.json` file as a backup or import it from **My works** on another device.
3. Copy the link or use the device share sheet. The URL fragment contains the strokes, season, day or night setting, title and credit. Anyone with the link can open and remix it. No account or drawing upload is needed. For detailed drawings, send the project file if a messaging app truncates the link.
4. Save a PNG with your title and credit, or record a 15 or 30 second film in landscape, portrait or square format. Keep the tab visible. The film follows the town from ink to water and includes only the in-game score when enabled. Preview it before downloading or sharing. The browser chooses MP4 or WebM based on encoder support. Still images and editable files remain available without video capture.

### Run locally

Serve the repository root over HTTP, for example with `python -m http.server 8000 --bind 127.0.0.1`. Open [localhost](http://127.0.0.1:8000/). Use a modern browser with WebGL 2. The ES modules and [Three.js](vendor/LICENSE) are included. There is no build step.

The terrain generator in [map.js](src/map.js) samples variable-width curves and calculates the distance to the banks. The same field guides bridge and house placement, the water shader and walking. [town.js](src/town.js) places the procedural models, [river.js](src/river.js) renders reflections and [audio.js](src/audio.js) turns the drawing into a musical theme.

[inkwash.js](src/inkwash.js) uses depth and color gradients to draw ink outlines and paper grain. [life.js](src/life.js) animates the townspeople, swallows and falling blossoms. The camera checks the waterline, banks, bridge arches and buildings as it follows the traveler.

[![A river town unfolds from the torn edge of a brushstroke. A small boat heads toward a moon bridge.](art/02-unfolding.png)](art/02-unfolding.png)

## Four views of 水

| Plate | Scene | Visual idea |
| --- | --- | --- |
| 01 | [First Stroke · 落笔](art/01-first-stroke.png) | A boat finds a path through fresh ink. |
| 02 | [Paper Town · 生城](art/02-unfolding.png) | Fibers curl into ridges and rooflines. |
| 03 | [Lantern Hour · 入城](art/03-lantern-hour.png) | A red umbrella, a moon bridge, and the glow of the canal at dusk. |
| 04 | [Water · 回望](art/04-water.png) | From above, the waterways spell a single character. |

These four AI-generated illustrations are the original concept studies. The playable town uses real-time 3D geometry and procedural textures. The standalone [gallery](gallery.html) also works offline.

## 中文

如果能走进自己写的字，沿着一笔墨迹，你会走到哪里？

[打开试玩](https://liangkam.github.io/inkworld/)，点「入城漫游」进入「水」字。镜头落稳后，乌篷船会静候片刻，再自动顺流穿过石拱桥。随时点「暂停」停船赏景，点「继续」重新启程，也可以直接划船或上岸散步。点「提笔造境」，写一个字或随手画几笔，再点「墨化山河」。笔画会变成河道，桥和民居沿两岸生成。点「回望全城」可以再看整幅字。

在[「山」字地图](https://liangkam.github.io/inkworld/#mountain)入城后向上拖动画面，可以贴近水面看灯影。船到拱桥下，旅人会俯身拢伞。上岸后可以跟着提灯人过桥，看风拂过柳梢、店幌和衣带。

电脑用鼠标拖动环顾、滚轮缩放，W/S 划船，空格暂停或继续漫游，E 上下船，WASD 行走，Shift 奔跑，L 放天灯，H 隐藏或显示界面，Esc 返回。手机用手指写画、拖动看景，左侧摇杆控制移动。右上角可以切换语言、开关音乐、查看画卷或分享作品。

### 画自己的江南

试试[冬雪里的「山」](https://liangkam.github.io/inkworld/#mountain&art=1&s=3)。点「接着画」可以续画，橡皮能点选整笔擦除，误删可以撤销。你也可以写下任何语言的名字、画一个符号，或在画纸上自由勾勒。游戏和画册跟随浏览器语言，点地球图标可手动选择 12 种语言。

- **保存**　点「分享」填写作品名和可选署名，选择春樱、夏雨、秋枫或冬雪。「保存到本机」会在当前浏览器的「我的画卷」里增加一份副本。清除站点数据会一并清空画卷，建议下载 `.inkworld.json` 源文件备份，换设备后从「我的画卷」导入。
- **分享与再创作**　链接中含笔迹、季节、昼夜、标题和署名。收到链接的人可以游览或在副本上创作，无需账号，也无需上传笔迹。复杂作品的链接较长，若聊天软件截断链接，可直接传源文件。
- **图片与短片**　相机保存干净的画面，分享面板可下载带题名、署名的 PNG。自动运镜短片可选横版、竖版或方形，时长 15 秒或 30 秒。录制时保持页面可见，音乐可选，只取游戏内声音。生成后能预览、下载，也可在支持的设备上调用系统分享。浏览器会按编码能力选择 MP4 或 WebM，不支持录制的浏览器仍可导出图片和源文件。

本地运行需要支持 WebGL 2 的浏览器。在仓库根目录执行 `python -m http.server 8000 --bind 127.0.0.1`，访问 [本地试玩页](http://127.0.0.1:8000/)。无需安装前端依赖或编译。另有[原始概念画册](https://liangkam.github.io/inkworld/gallery.html)可查看四幅创作参考。

# INKWORLD · 字里山河

**[Play in your browser](https://liangkam.github.io/inkworld/)** · [中文说明](#中文) · [Concept gallery](https://liangkam.github.io/inkworld/gallery.html)

Draw a few strokes on paper. Each becomes a waterway through a small town in Jiangnan. Watch the roofs and bridges rise, ride a covered boat along your lines, then step ashore under a red umbrella. Return to the overhead view to see the original drawing.

Try [山 at water level](https://liangkam.github.io/inkworld/#mountain). Enter the town and drag upward to skim the reflections. Cruise beneath a stone arch to watch the traveler lower the umbrella. On shore, follow the lantern carriers across the bridge. The same gust moves the willow branches, shop banners and the traveler's ribbons.

### First visit

- Choose **Explore** to start with 水, the Chinese character for water. Select **Cruise** to drift down the canal. **Next stroke** switches waterways when the drawing has several strokes.
- Choose **Draw a world** to sketch with a mouse, pen or finger. The slider sets the brush width. Select **Bring to life** to follow your ink into the town.
- Drag to look around. On desktop, use W/S to row, Space to toggle cruising, E to go ashore or board, WASD to walk and Shift to run. H hides the controls, L releases a lantern and Escape returns to the overview. On touchscreens use the joystick and the on-screen buttons.
- The moon changes the light, the camera saves a PNG, and the music button toggles the synthesized score. The link button copies the drawing in the URL fragment. Anyone with that link can reconstruct the town. No account or drawing upload is needed.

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

[打开试玩](https://liangkam.github.io/inkworld/)，点「入城漫游」进入「水」字。点「顺流」穿过石拱桥，点「上岸」沿河散步。也可以点「提笔造境」，写一个字或随手画几笔，再点「墨化山河」。笔画会变成河道，桥和民居沿两岸生成。点「回望全城」可以再看整幅字。

在[「山」字地图](https://liangkam.github.io/inkworld/#mountain)入城后向上拖动画面，可以贴近水面看灯影。船到拱桥下，旅人会俯身拢伞。上岸后可以跟着提灯人过桥，看风拂过柳梢、店幌和衣带。

电脑用鼠标拖动环顾、滚轮缩放，W/S 划船，空格切换顺流，E 上下船，WASD 行走，Shift 奔跑，L 放天灯，H 隐藏或显示界面，Esc 返回。手机用手指写画、拖动看景，左侧摇杆控制移动。右上角可以切换中英文、开关音乐或复制作品链接。分享链接包含笔迹，收到链接的人可以重建这座城。

本地运行需要支持 WebGL 2 的浏览器。在仓库根目录执行 `python -m http.server 8000 --bind 127.0.0.1`，访问 [本地试玩页](http://127.0.0.1:8000/)。无需安装前端依赖或编译。另有[原始概念画册](https://liangkam.github.io/inkworld/gallery.html)可查看四幅创作参考。

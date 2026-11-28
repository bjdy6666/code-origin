# CODE: ORIGIN

**交互式编程学习游戏 · Offline coding-practice RPG**

把指针、函数、控制流和异步等概念放进四个可探索的世界。40 个关卡和 12 个守卫阶段提供逐步反馈，浏览器保存学习进度，支持存档导入与导出。

Explore four worlds of programming exercises, with 40 levels, 12 guardian stages, guided execution traces, and portable local saves.

[在线试玩 · Play in browser](https://medeng-v2-3.pages.dev/demos/code-origin/) · [作品集详情 · Project write-up](https://medeng-v2-3.pages.dev/projects/code-origin/)

![原版四个世界的运行画面](docs/real-game-worlds.webp)

## 运行 / Run

需要现代浏览器。源码为 HTML、CSS 与原生 JavaScript，无构建或运行依赖。建议通过本地静态服务器打开，以便浏览器在同一来源保存进度。

```sh
python -m http.server 8000 --bind 127.0.0.1
```

打开 <http://127.0.0.1:8000/>，选择「开始」并进入首个世界。浏览器也可直接打开 `index.html`。本地文件模式的存档行为取决于浏览器。

- `content.js` 存放关卡、题目和参考程序。
- `engine.js` 实现教学规则、答案检查、状态与存档。
- `game.js` 组织界面与流程，`art.js` 生成场景和合成音效。
- 检查器采用有限规则与教学模拟，适用于作品内练习。

## 本人贡献 / My role

我定义了产品目标与验收范围，将离线试玩、关卡完整性、执行反馈及存档回读列入交付标准。AI 辅助实现游戏交互、题库和自动化验收。

I defined the product and acceptance criteria, including offline play, level coverage, execution feedback, and save recovery. AI assisted with implementation and automated checks.

## 验证 / Verification

见 [本次运行检查](docs/verification.md) 和[首关的真实运行画面](docs/first-mission.webp)。历史测试覆盖例程与开发端通关。本次独立副本验收口径见验证记录。

见 [素材与许可说明](NOTICE.md)。

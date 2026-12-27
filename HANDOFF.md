# 极性深井 · 复核交接

磁靴潜航员翻转重力，穿过五座失压舱取回黑匣子。 Cocos Creator 3.8.8 的 starter 与 reference 均可按 ENVIRONMENT.md 重建。构建路径分别为 starter/build/web-desktop、reference/build/web-desktop。

从解压后的 15443 目录启动本地服务器，浏览器访问 http://127.0.0.1:8020/ 。按 Ctrl+C 停服。

~~~powershell
python -m http.server 8020 --bind 127.0.0.1 --directory reference/build/web-desktop
~~~

按 Enter 开始。A / D 移动，空格起跳，F 翻转。看紫色提示反转到顶轨，倒挂也能跳。出舱按 1 加耐压或 2 加倍率。P 暂停。胜负结算按 R 回标题，刷新清空本局。使用英文输入模式，浏览器保持焦点。

在包的工作副本根目录依次执行。复跑会重写截图和部分 JSON，先在原包核对 SHA256SUMS.txt。

~~~powershell
node --no-warnings --experimental-strip-types tests/logic.mjs
python tests/check_start.py
python tests/smoke.py
node --no-warnings --experimental-strip-types tools/strategies.mjs
~~~

逻辑 24/24，浏览器 14/14，10 张实机 PNG。自动路线完成五舱，98 枚晶体，63 次翻转，38 次起跳，活动 301.37 秒，得分 41050。失败路线得分 0。胜负两端都按 R 返回标题。检查 tests/logic.log、startup.log、browser.log、browser.json 和 simulation.log。比较耐压与倍率两种升级路线，再看输入延迟如何影响损伤和得分。

## 原单五条验收映射

| 原条 | 复核步骤 | 最低通过条件与证据 |
|---|---|---|
| 1 | 核对PROBLEM.md 原文及两个项目，打开各自的 assets/Main.scene | starter 仅有 Boot 提示和 TODO，reference 含完整游戏。两个 package.json 的 creator.version 均为 3.8.8。ENVIRONMENT.md 覆盖构建、运行和重置。 |
| 2 | 按 README 启动 Web 桌面版，执行 tests/check_start.py 和 tests/smoke.py | 正常页开局，胜败各一次，R 均可重置。题面专项条件全过。至少 5 张不同的 1280 × 720 引擎 PNG，含标题、核心玩法、难点与结算。 |
| 3 | 执行 tests/logic.mjs 和 tests/smoke.py，另按 PLAYTEST_RUBRIC.md 试玩 | 逻辑至少 20 项，浏览器至少 8 项，零失败且测试脚本退出 0。另提供六项共 100 分的独立试玩方案，执行评分须达到 80 且无否决项。 |
| 4 | 逐项核对设计数值、专项验收、tests/logic.log 和 tests/browser.json | 通过数等于总数。截图逐张与状态和 SHA-256 对应。自动数据与真人评分分开。 |
| 5 | 审核 RIGHTS.md、licenses/、SHA256SUMS.txt | 原创内容允许训练、评测与改写，第三方运行组件附许可，包内无个人资料与密钥。逐文件校验零差异。 |

## 截图与实际状态

| 文件 | 状态 | HP | 分数 | 字节 |
|---|---|---:|---:|---:|
| [01_title.png](renders/01_title.png) | title | 6 | 0 | 189999 |
| [02_lose.png](renders/02_lose.png) | lose | 0 | 0 | 178177 |
| [03_descent.png](renders/03_descent.png) | play | 6 | 0 | 129402 |
| [04_gravity.png](renders/04_gravity.png) | play | 6 | 0 | 131665 |
| [05_upgrade.png](renders/05_upgrade.png) | dock | 6 | 2250 | 187996 |
| [06_inverted.png](renders/06_inverted.png) | play | 8 | 2580 | 131904 |
| [07_pulse.png](renders/07_pulse.png) | play | 8 | 6950 | 130692 |
| [08_suspension.png](renders/08_suspension.png) | play | 10 | 14350 | 138085 |
| [09_reactor.png](renders/09_reactor.png) | play | 10 | 24350 | 141176 |
| [10_win.png](renders/10_win.png) | win | 10 | 41050 | 188498 |

## 限制

关卡和闸门周期固定，信标只对本局生效。仅验证 Windows 桌面键盘与 Edge。没有真人评分、移动端适配或主机平台验证。原始 Creator 构建日志含调试信息，详见 ENVIRONMENT.md。真人或独立 Agent 请按 rubric 另行记录。

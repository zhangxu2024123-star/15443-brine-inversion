# 极性深井 · 15443

仓库 URL ／ __________

发布包 URL ／ __________

磁靴潜航员翻转重力，穿过五座失压舱取回黑匣子。

本题交付 Cocos Creator 3.8.8 独立起始工程、可运行参考工程、Windows 桌面 Web 构建、中文题目与验收表、运行环境、设计记录和授权说明。PROBLEM.md 保留原始需求与验收五条。starter/TODO.md 为开发入口。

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

截图与状态对照见 HANDOFF.md、EVIDENCE.json 及 renders。PLAYTEST_RUBRIC.md 提供百分制记录，当前为自动玩家数据，未做真人评分。关卡和闸门周期固定，信标只对本局生效。已验证环境为 Windows 11 桌面 Edge。原创内容允许 AI 模型训练、评测和改写加工，第三方范围详见 RIGHTS.md。

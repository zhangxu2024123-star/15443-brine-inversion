# 极性深井

磁靴潜航员翻转重力，穿过五座失压舱取回黑匣子。

**15443  ·  Cocos Creator 3.8.8  ·  Windows 桌面键盘  ·  1280 × 720**

## 直接试玩

从解压后的 15443 目录启动本地服务器，浏览器访问 http://127.0.0.1:8020/ 。按 Ctrl+C 停服。

~~~powershell
python -m http.server 8020 --bind 127.0.0.1 --directory reference/build/web-desktop
~~~

按 Enter 开始。A / D 移动，空格起跳，F 翻转。看紫色提示反转到顶轨，倒挂也能跳。出舱按 1 加耐压或 2 加倍率。P 暂停。胜负结算按 R 回标题，刷新清空本局。使用英文输入模式，浏览器保持焦点。

## 开发与验收

先读 [题面与验收](PROBLEM.md)，从 [起始任务](starter/TODO.md) 开始制作。独立评测可先只提供 starter 和题面，将 reference、策略和回放作为评测侧资料保留。完整答案在 reference/assets/Game.ts，场景挂载和音画适配在 Boot.ts。

逻辑 24/24，浏览器 14/14，10 张实机 PNG。自动路线完成五舱，98 枚晶体，63 次翻转，38 次起跳，活动 301.37 秒，得分 41050。失败路线得分 0。胜负两端都按 R 返回标题。

[构建与复跑](ENVIRONMENT.md) · [验收索引](HANDOFF.md) · [试玩评分](PLAYTEST_RUBRIC.md) · [设计记录](CHANGES.md) · [来源与授权](RIGHTS.md)

![标题](renders/01_title.png)

![玩法](renders/04_gravity.png)

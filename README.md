# Market Universe · 河湾市

## [在线试玩 · Play in your browser](https://werneryang.github.io/mega-game/)

无需安装或登录。点「播放」观察城市，点「交易所」进入次日交易，或点「平行实验」比较车队停运的影响。左上角「试玩与反馈」提供操作提示和 [GitHub 反馈入口](https://github.com/werneryang/mega-game/issues/new)。反馈公开可见，请勿提交个人信息。

No installation or account needed. Choose **EN** in the header. Try trading a share or comparing two worlds during a freight shutdown. Use **Playtest & help** to [report a problem](https://github.com/werneryang/mega-game/issues/new). Issues are public and require a GitHub account.

Each browser profile has its own world. Saves stay in that browser and are lost if you clear site data. The web game uses a JavaScript order book and recorded freight routes. The native version runs ABIDES-NG and OpenTTD.

每个浏览器配置文件独立存档。关闭网页后，下次返回按离开时长补算。清除网站数据会删除存档。网页版使用浏览器撮合与预生成的运输数据。[网页版与本机版的区别和验证方法](phase2/WEB.md)


河湾市是一个可以自主运行的二维经济模拟原型。100 名居民在 5 家企业工作、消费和买卖股票。OpenTTD 模拟粮食运输，ABIDES-NG 事件内核调度交易所和投资者。你可以从同一天分出两个世界，观察车队停运如何影响企业利润、居民收入和股价。

![河湾市运行界面](phase1/data/city.png)

**中文 / English**　点击城市或交易所顶部的「EN」切换到英文，点「中文」切回。浏览器会记住选择。居民支持中文和拼音搜索。

Select **EN** in the city or exchange header to switch to English. Choose **中文** to switch back. The preference stays in your browser. You can search for residents using Chinese characters or pinyin.

## 离线演化 · Offline progress

点网页版顶部的齿轮设置离线速度和个人策略。在同一浏览器返回时，默认每离开 10 分钟模拟一天，最多 1,008 天。回归报告包含个人出勤、收支、股票盈亏、技能和心情变化，以及全市统计和逐日记录。读档或做实验后需手动重新开启。研究视角和未收盘交易暂停补算。可在世界菜单读取「离线前」存档。

Use the gear at the top of the web game to adjust or disable offline progress. On return, the same browser simulates one day per 10 minutes away by default, up to 1,008 days. Check the report or restore the pre-offline save from the world menu. Research and live trading pause catch-up. Re-enable it after loading a save or running experiments.

## 居民生活 · Resident life

首次进入时选择「创建自己的角色」或「扮演已有居民」。先旁观也可以，之后点「入住」。自建角色可设定名字、发型、肤色、衣服、住区、工作单位、自动投资策略和交易意愿。每家企业对应一个预设岗位，确认前可以查看原居民和资金。城市仍有 100 人，接手原有现金、股票及人际关系。想重新选择时，在世界菜单读取「入住前」。

- **我的房间**　点「安排日程」，选择上班或无薪休假、买餐、工坊消费和拜访对象，保存后点「过一天」。买餐需要 25，工坊服务需要 9.50，结算时检查库存和余额。拜访会更换联系人，双方可分享当前供货预警。日程生效一天，房间保留最近 14 天的记录。手动交易单独控制，收盘后可恢复自动交易。
- **上帝视角**　查看全城地图、企业经营、居民流水、新闻和行情。地图可点选居民，房间的「地图定位」高亮当前角色。行走为示意，活动按日结算。
- **研究视角**　查看近 30 天的工资、消费、库存与信息传播情况，运行停运对照实验，或导出世界。切换视角沿用同一进度，平行实验会复制角色和已保存的日程。

Choose **Create a character** or **Play as a resident**. Your character takes over a funded job in the existing population. In **My room**, save a plan and advance a day to work, shop or visit someone. Switch to **City view** to explore, or **Research** to compare freight scenarios. Load **Before move-in** to choose again.

### 自主生活与决策

从第 30 天初始世界开始，点播放或快进即可观察 100 位居民，无需入住。读取旧存档时会补充个性，旧盘中存档在收盘后补充。网页切到后台或关闭时停止实时计算，回来后按离线设置补算。本机服务在播放状态下可以持续运行，重启后暂停。

玩家可设置起始年龄、工作态度、社交性格、消费习惯、学习能力和人生目标。工作累积技能，技能降低体力消耗。休息恢复体力但没有工资。社交缓解孤独，反复拜访同一联系人会增加信任。收支压力和心情影响消费与自动交易。打开居民档案可查看最近 7 天的选择，研究视角显示全市出勤、拜访和心情。每天的手动安排优先，次日恢复自主选择。

采用可复现的规则模型。工作单位和长期目标固定，年龄每 365 天增长一岁，暂未模拟退休、婚育、自由换岗或人口更替。阶段 2 的年度数据保留原模型基线。运行 `.lab/venv/bin/python phase1/test_society.py` 可比对新模型连续 365 天的本机与网页结果，需安装 Node.js 和本机游戏依赖。

Press **Play** or fast-forward without moving in. Each resident balances a long-term goal with energy, finances and social needs. Open a resident profile for seven days of decisions, or **Research** for citywide trends. Custom characters can set their starting age, work ethic, social style, spending habits, learning ability and life goal.

## 阶段 2 · 证券市场

[交易指南、模拟规则与验收结果](phase2/README.md) · [年度数据](phase2/data/year.csv)

点「交易所」查看两只股票的日线、分时、五档盘口和逐笔成交。选择「接管并进入次日交易」可以用居民账户下单、撤单，并比较自己的交易与四类自动策略。

![河湾证券交易所](phase2/data/exchange.png)

## 在本机运行

目前已在 Apple Silicon Mac 上验证。请先安装 Git 和 [uv](https://github.com/astral-sh/uv)，首次启动需要联网下载依赖。

```bash
git clone https://github.com/werneryang/mega-game.git
cd mega-game
bash 启动市场宇宙.command
```

浏览器会打开 [本机游戏](http://127.0.0.1:8765/)。初始世界暂停在第 30 天，点击「平行实验」可以比较正常运输与停运两个世界。再次运行时可直接双击 [启动市场宇宙.command](启动市场宇宙.command)。

[阶段 1 操作说明与模型边界](phase1/README.md) · [实测界面](phase1/data/city.png) · [365 天数据](phase1/data/year.csv) · [验收结果](phase1/data/acceptance.json)

---

# 阶段 0 技术验证记录

2026-12-13 · Apple Silicon Mac mini · OpenTTD 15.3 / OpenGFX 8.0 / ABIDES-NG 1a7218a

**建议有条件采用 OpenTTD。** 用它模拟地理空间、城镇、货物流动和运输企业，用项目自己的程序管理居民、公司产权、总账和实验时间。ABIDES-NG 作为可替换的证券交易引擎。现有接口足以做第一版机制实验，暂时无须维护 OpenTTD 的 C++ 分支。

本次按新优先级验证 OpenTTD 与 ABIDES-NG。MineWorld、Manyworld 暂缓，MicropolisCore 保留为备选。本报告没有对这些项目作实测排名。

## 1. 先看运行结果

[验证摘要](results/verification.json) · [分支逐日数据](results/branches.csv) · [存档敏感性](results/robustness.json) · [未统一初始化的反例](results/continuity.csv) · [上游失败复核](results/diagnostics.json)

在 128×128 的地图上以种子 42 启动。先运行 3,000 次空视频驱动循环，存档并重新载入，再运行 2,300 次，建立同一份实验起点。此时有 9 座城镇、9,460 人、13 处产业。选择可观测到上月产量的产业 9、货物 8。在独立进程中载入该存档，暂停城市后做一次市场决策。随后从各自的落盘存档继续模拟，逐日采样 372 天。每个分支含起点在内共 373 行。

| 指标 | 对照 | 处理 | 重跑处理 |
|---|---:|---:|---:|
| 起点上月产量 | 80 | 80 | 80 |
| 卖方限价，分 | 10,080 | 10,080 | 10,080 |
| 买方限价，分 | 10,076 | 10,081 | 10,081 |
| 实际成交股数 | 0 | 6 | 6 |
| 买卖双方资金转移，分 | 0 | 60,480 | 60,480 |
| 写回生产等级 | 16 | 32 | 32 |
| 第 19 天，上月产量首次分化 | 90 | 150 | 150 |
| 第 372 天，上月产量 | 80 | 160 | 160 |
| 第 372 天，人口 | 9,452 | 9,452 | 9,452 |
| 第 372 天，运输公司 0 余额 | 97,508 | 97,508 | 97,508 |

**如何解读。** 卖方用 10,000 加上月产量报价，先挂 10 股，买方随后报 6 股。两组只改变买价折让。实验规定成交后将生产等级加倍，否则写回原等级。两组都走同一种外部生产控制，以免控制权不同干扰对比。撮合、资金和持仓变化、产业变更以及后续生产由真实引擎执行。买卖双方各有 201,800 分初始现金，卖方持有 10 股。成交后卖方 262,280 分及 4 股，买方 141,320 分及 6 股。两人现金合计和股份总数不变。

**本实验只验证链路。** 上述定价和产能规则是人为设置的测试条件。二级市场成交款进入卖方账户，未给企业增资。两组除生产等级和上月产量外的逐日记录相同。不能由此推断股价导致扩产，也未证明资金与生产之间存在真实经济反馈。这里完成一次闭环，尚未运行多日连续订单簿。

## 2. OpenTTD 适合承担多大范围

| 需求 | 直接利用 | 需要开发或约束 | 证据 |
|---|---|---|---|
| 二维世界 | 地图、地形、城镇、产业位置、道路铁路、车站、视口及现有工具 | 居民图标、私人住宅、人物选择和社交关系层。独立客户端还需要地图和状态导出 | 地图生成实测，图形与交通玩法按源码评估 |
| 物流与供给 | 货物产销、车辆和线路、站点、运输收入 | 把货物数量换算为库存、合同成本、供货延迟和缺货损失 | 产量读写实测，未经营车队 |
| 城镇与人口 | 城镇人口、住宅、增长、货物需求等统计 | 居民身份、通勤、职业、财富、记忆、家庭、认知、消费和社交网络 | 实测人口，核对 [Town](https://github.com/OpenTTD/OpenTTD/blob/15.3/src/town.h#L49-L55) 和[住宅统计](https://github.com/OpenTTD/OpenTTD/blob/15.3/src/saveload/town_sl.cpp#L32-L53) |
| 公司与财务 | 运输公司余额、贷款、季度收入费用、估值 | 普通企业、工厂归属、合并报表、银行信贷、分红、破产与股权 | 余额读写实测，其余见 [Company API](https://github.com/OpenTTD/OpenTTD/blob/15.3/src/script/api/script_company.hpp) |
| 产业与政策 | 读取上月产量、运输量，修改生产等级和控制标记 | 企业按订单、库存、现金和融资约束决策。投产、停产和干预结束时处理标记 | [Industry API](https://github.com/OpenTTD/OpenTTD/blob/15.3/src/script/api/script_industry.hpp#L331-L358) 与运行记录 |
| 玩家与 AI | 运输公司 AI、GameScript、新闻、故事页、目标、多人观察 | 角色信息权限、证券交易、新闻时延、干预记录和研究面板 | [脚本接口目录](https://github.com/OpenTTD/OpenTTD/tree/15.3/src/script/api)，交互未做人工验收 |
| 证券交易 | OpenTTD 提供经营信号，ABIDES-NG 提供订单簿与撮合 | 上市、初始股东、估值、信息隔离、冻结结算、跨日订单和公司行为 | 两交易者实测 |
| 实验 | 固定种子、无画面运行、存档、暂停、加载、脚本状态持久化 | 外部总时钟、市场检查点、日志索引、版本管理、分支对比和冲突恢复 | 已测受控边界，任意时点全世界回滚尚未验证 |

### 三个决定架构的边界

1. **居民粒度。** OpenTTD 将人口缓存在城镇上，能按房屋重新汇总。77,454 人的地图没有运行 77,454 个有记忆和账户的居民。第一版建议只模拟 100 名明确标识的样本居民，其余居民作为背景人口，分别统计，避免重复相加。若小人活动、逐户寻路和个体互动是首要玩法，优先开发独立二维前端，OpenTTD 降为物流模块。
2. **企业身份。** [CompanyID 的上界为 0xF](https://github.com/OpenTTD/OpenTTD/blob/15.3/src/company_type.h#L15-L34)，原生公司槽位最多 15 个。产业设施与运输经营者是不同对象。外部企业可以拥有多处设施，只有真实运输业务才映射到 Company。必须为设施建立跨分支注册表，包含生命周期，设施关闭时终止绑定，防止旧编号复用。探针只适合固定站点。
3. **控制幅度。** [SetProductionLevel](https://github.com/OpenTTD/OpenTTD/blob/15.3/src/industry_cmd.cpp#L2178-L2191) 设置范围为 4 至 128，写入会切换外部控制。使用原始经济模式，不能把 0 当成停产，不能假设所有 NewGRF 产业都会线性响应。若要把市场交易、员工日程、独立建筑产权与原生界面深度融合，才考虑改动 C++ 对象池、绘制、命令、序列化与网络同步。

## 3. 两个引擎如何连接

```text
OpenTTD 15.3 专用服务器
  └─ MarketLab GameScript ⇄ Admin TCP / 小型 JSON ⇄ Python 实验控制器
                                                    ├─ 读取产业信号和公司状态
                                                    ├─ ABIDES-NG 内核 → 交易所 → 成交回报
                                                    └─ 校验持仓和现金 → 生成产业命令 → 回读确认
```

**已验证的路径。** [main.nut](phase0/gs/main.nut) 在服务器完成暂停，记录站点、货物和最后序号。[server.py](phase0/server.py) 订阅 GameScript 消息，使用独立专用服务器加载固定存档。[market.py](phase0/market.py) 创建独立交易所和交易者，直接传入开盘价格，无需默认随机基本价值。写回绝对生产等级后，脚本拒绝越界值 129、跳号及旧序号，重启后同样拒绝旧序号。验证分支使用游戏自身的存档恢复，无需修改两个上游源码。

**通信限制。** [Admin 协议](https://github.com/OpenTTD/OpenTTD/blob/15.3/docs/admin_network.md) 具有服务器控制权限。探针在本机回环地址启用一次性口令的明文登录，只用于独立本机实验，不应对外开放。配置由脚本临时生成并复原。按 [GSAdmin 的接口约定](https://github.com/OpenTTD/OpenTTD/blob/15.3/src/script/api/script_admin.hpp)，出站 JSON 保守限制在 1,450 字节以内。批量订单、逐笔行情、全地图和人物详情留在 Python 端。当前按请求顺序串行应答，尚未支持并发请求。

### 从探针扩展到持续运行

建议第一版按经济日协调，按实际字段频率发布信息。上月产量在月度结算后更新，不能把同一个月度字段每天重复当作新消息。游戏画面帧率、GameScript 计数和纳秒撮合时间须分开管理。

| 阶段 | 数据所有者与动作 | 失败时如何处理 |
|---|---|---|
| 日初 | 控制器锁定经济日与规则版本，采集前一日已知事实，按可见时间向不同人物投递 | 缺失站点、余额差异或旧分支消息均停止当前批次 |
| 盘中 | 账户系统预留资金和股份，市场模块排序、撮合，未成交订单保持冻结 | 成交按唯一编号去重，撤单只释放未成交部分 |
| 收盘 | 总账按成交登记买卖双方，核对股本、现金、费用和冻结额 | 发现差异时禁止写回，保留事件供重放 |
| 次日决策 | 企业根据经营现金流、融资和库存决定工资、招聘、采购与产量 | 保存命令意图后发送，回读状态再确认。超时先核对最后序号 |
| 存档 | 城市存档、脚本状态、企业与居民、账户、消息、种子、输入日志和代码版本写入同一清单 | 只展示完整落盘的检查点。初期只在清算完结且无在途命令时分叉 |

**资金只有一个最终登记来源。** OpenTTD 管运输账务，外部总账接收运输业务的已核对变动。ABIDES-NG 的持仓作为交易会话内镜像，不能再次计入居民财富。正式接入应同时处理贷款、费用与现金变化，单看银行余额差额无法识别利润。分开验证的公司 0 余额为 99,808 → 99,931 → 99,808。采用建图前配置的 `construction.command_pause_level=2`，允许在暂停时执行资金命令，见[命令分类](https://github.com/OpenTTD/OpenTTD/blob/15.3/src/command.cpp#L143-L161)。这笔可逆试款没有进入证券实验，试款接口也不具备生产级去重。

## 4. 研究者模式最关键的测试

### 同种子、同档重跑与连续运行要分别核验

- **同种子**。种子 42 两次从头运行 445 个经济日，全部逐日字段一致。改用 43 后轨迹发生变化。
- **同档重跑**。每份测试存档重复加载，观测一致。真实交易分支的两次处理组也有相同的逐日 SHA-256 和最终持仓。哈希基于经济日及业务字段，不含脚本计数和运行耗时。
- **未经初始化的直接恢复**。连续运行与中途读档对照 372 天，余额字段 372 天不一致，人口 353 天不一致。第 20 天人口分别为 9,383 和 9,478。全程监测产业的上月产量仍一致，只检查价格输入会漏掉问题。
- **统一初始化后**。先让空视频驱动新局完成一次离线存读，再从这个共同起点建对照。连续运行与再次读档续跑的 372 天逐日观测完全一致。种子 42、43、44 各在 3,000 和 5,300 次驱动循环时切分，六组各再对照 135 天，均一致。相同设计下，未经初始化的六组都发生人口分歧。两类实验的切点相对各自起点计时，绝对日期不同。

[新建地图路径](https://github.com/OpenTTD/OpenTTD/blob/15.3/src/openttd.cpp#L860-L875)在没有图形界面时可跳过公司创建。[非联网读档路径](https://github.com/OpenTTD/OpenTTD/blob/15.3/src/saveload/afterload.cpp#L3422-L3432)会在没有玩家公司时补建公司。本机从无可用公司余额的 -1 变为 100,000。[创建公司](https://github.com/OpenTTD/OpenTTD/blob/15.3/src/company_cmd.cpp#L598-L614)会调用随机选色等操作。这解释了公司状态改变，并为后续人口分歧提供了可信机制，尚未逐个随机调用归因。

观察字段为经济日、人口、城镇与产业数量、监测设施及货物编号、上月产量、生产等级、应用序号和公司 0 余额。这些测试没有验证每块地、每辆车、全部随机流、字节级存档或盘中市场状态相同。存档中的公司为初始化产生的运输公司，未让 AI 实际开通运输路线。

### 两个时钟的陷阱

- 城市暂停期间，本次读到的脚本 tick 从 13 增至 19，经济日仍为 712294。读档会重新启动脚本。使用经济日、分支号和持久序号作为事件定位依据，脚本 tick 只用于调试。参见[暂停循环](https://github.com/OpenTTD/OpenTTD/blob/15.3/src/openttd.cpp#L1210-L1230)与[脚本存读](https://github.com/OpenTTD/OpenTTD/blob/15.3/src/script/api/script_controller.hpp)。
- ABIDES-NG 的 [runner](https://github.com/GabrieleDiCorato/abides-ng/blob/1a7218a12189c8bbcc46f49f97da8c448cb4e823/abides-core/abides_core/engine/kernel.py#L445-L457) 检查当前时间后再取下一条消息。实测要求停止于 1,000,500,000 ns，却执行到了 1,001,000,000 ns，卖方已下单。用独立唤醒事件在预留的无冲突时间戳中断，再继续运行，持仓与连续执行一致。此方法只验证单个专用时点，尚未覆盖同时间戳多事件、任意单步和跨进程恢复。若要求严格的任意时点分叉，需在出队前检查下一条消息的时间，并定义同刻事件顺序与完整序列化。
- OpenTTD 已验证暂停、继续、批量运行和加载。空视频驱动的 `ticks` 是游戏循环次数，参见 [null_v.cpp](https://github.com/OpenTTD/OpenTTD/blob/15.3/src/video/null_v.cpp)。未证明联网模式下能对任意物理 tick 做严格单步。第一版只承诺已验收的结算边界。

## 5. 性能和上游质量

本机测量供选型使用。OpenTTD 从进程启动到退出，含建图与脚本每日汇总，峰值为进程 RSS。ABIDES-NG 在独立 Python 进程中测量创建对象及运行时间，排除模块导入，内存包含解释器和导入。每名交易者只发一笔限价单，前半卖后半买。两张表负载不同，不能比较每秒吞吐。

| 地图 | 初始城镇 / 设施 | 汇总人口 | 经济日 | 秒 | 峰值 MiB |
|---|---:|---:|---:|---:|---:|
| 128² | 9 / 13 | 8,704 | 445 | 2.432 | 32.70 |
| 256² | 22 / 47 | 15,431 | 371 | 2.164 | 33.05 |
| 512² | 94 / 218 | 77,454 | 371 | 2.710 | 35.28 |

| 交易者 | 转移股数 | 秒 | 峰值 MiB |
|---:|---:|---:|---:|
| 10 | 5 | 0.077 | 124.12 |
| 100 | 50 | 0.119 | 124.94 |
| 1,000 | 500 | 2.730 | 135.00 |

未包含图形渲染、大规模车队、复杂居民、长时间高频订单流或模型推理。单机样本没有给出容量上限。不能据此预测完整社会一年所需时间。

### ABIDES-NG 测试结果

在 Python 3.12.13 的隔离环境安装 Core、Markets、Gym 及测试依赖。项目默认 pytest 配置覆盖 Core 与 Markets，包含 Gym 适配测试。原始结果为 **1,418 通过、4 失败、1 个预期失败**，另有 216,751 条警告记录，包括弃用警告。没有修改上游代码。本地原始日志位于 `.lab/test3.log`。诊断见 [diagnose.py](phase0/diagnose.py)。

| 风险 | 实测判断 | 本项目处理 |
|---|---|---|
| 成交量、限价交叉、改价穿价三项失败 | [夹具](https://github.com/GabrieleDiCorato/abides-ng/blob/1a7218a12189c8bbcc46f49f97da8c448cb4e823/abides-markets/tests/orderbook/__init__.py)使用同一个交易者编号，[默认防自成交](https://github.com/GabrieleDiCorato/abides-ng/blob/1a7218a12189c8bbcc46f49f97da8c448cb4e823/abides-markets/abides_markets/order_book.py#L424-L443)阻止预期成交。在诊断进程只对夹具关闭该保护，三项通过 | 正常集成保留保护，使用独立买卖方 |
| 权益曲线夏普比率失败 | 收益率标准差约 1.14×10⁻¹¹，低于[数值保护阈值](https://github.com/GabrieleDiCorato/abides-ng/blob/1a7218a12189c8bbcc46f49f97da8c448cb4e823/abides-markets/abides_markets/simulation/metrics.py#L254-L289) 10⁻⁹，函数返回空值，测试期待非空 | 保留空值及理由，研究指标另做核验 |
| 单次下单智能体 | 上述四项之外，真实握手触发缺少 `get_wake_frequency` 的异常 | 本地 ScheduledOrder 子类按预定时间提供偏移 |
| 截止时间越界 | 独立于测试套件的实测缺陷 | 使用预留时间戳中断，禁止直接按 stop_time 充当严格分界 |

### 维护及复用成本

截至纽约时间 2026-12-13，GitHub 仓库数据如下。贡献账户数据公开 contributors 接口非匿名分页估计，包括继承历史，不能代表当前维护人数。仓库创建日期也不等于软件诞生日。

| 仓库 | 创建 | 星 / 派生 | 贡献账户约数 | 维护判断 |
|---|---|---:|---:|---|
| [OpenTTD](https://github.com/OpenTTD/OpenTTD) | 2018-04-06 | 8,587 / 1,391 | 237 | 主线 12 月 13 日有翻译提交，12 月 8 日有[贷款代码修复](https://github.com/OpenTTD/OpenTTD/commit/a7b8908c2e)。实测固定 15.3 稳定版，未用 16 候选版 |
| [ABIDES-NG](https://github.com/GabrieleDiCorato/abides-ng) | 2026-01-10 | 1 / 1 | 8 | 主线 11 月 30 日推送，提交日期 5 月 28 日，[该轮 CI 失败](https://github.com/GabrieleDiCorato/abides-ng/actions/runs/46451809774)。固定源码提交并保留交易适配层 |

[OpenTTD](https://github.com/OpenTTD/OpenTTD/blob/15.3/README.md#L172-L194) 和 [OpenGFX](https://github.com/OpenTTD/OpenGFX/blob/8.0/README.md) 标示 GPL v2，前者还列有第三方例外。[ABIDES-NG](https://github.com/GabrieleDiCorato/abides-ng/blob/main/LICENSE) 标示 BSD 3-Clause。实验脚本从官方源下载，第三方程序、数据文件和依赖放在本机忽略目录。未来如再分发，需按实际打包方式逐项核查许可、版权通知、源码与素材要求。进程分离是技术选择，不能单独证明分发合规。未核实各项目真实活跃用户数。

## 6. 下一阶段的决策

优先验证实体经济能否解释交易。选一条真实货运链，外部注册两家企业，对应生产设施、运输合同和股东。把上一期送达量计入销售和库存，支付工资、计算现金流，再由可见信息不同的交易者报价。反向反馈从股东可支配现金影响消费开始，另设明确的增发或贷款合同后才让资金进入企业。用同一起点比较停运与正常经营，检查订单、库存、工资、价格、家庭消费和总账能否逐笔解释。

若目标转为自由行走、逐户生活和可编辑人物空间，重新比较独立二维客户端与改造 OpenTTD 原生界面的代价。若要求任意纳秒复制市场，先补市场内核检查点与事件边界测试。当前证据支持进入小规模、按结算期分叉的原型。

## 7. 如何复跑

以下命令在仓库根目录执行。只读检查用系统 Python 3.9 以上，完整实验使用 Apple Silicon macOS、uv 和 Python 3.12.13。

```bash
# 只核对随项目保存的 JSON 和 CSV
python3 phase0/check.py

# 新环境首次安装，已有 .lab 时可跳过
bash phase0/setup.sh

# 重跑集成、12 组存档对照和上游失败诊断，更新 results
bash phase0/run.sh

# 可选，另加上游默认测试。保留 pytest 失败退出码
bash phase0/run.sh --upstream
```

[安装脚本](phase0/setup.sh) 验证 OpenTTD、OpenGFX 及 ABIDES-NG 源码压缩包 SHA-256，复制应用包中的语言和基础资源，以便在 `-X` 独立模式运行。二次安装已在独立目录用缓存的三个压缩包核验启动、交易与回环通信。默认实验共享一个临时游戏目录，不要并发启动两份。重跑会覆盖专用测试存档与结果，报告表格保留本轮测量值。第三方文件和存档位于 `.lab/`。仓库不包含第三方程序或本机存档。

[主实验](phase0/verify.py) · [市场负载](phase0/scale.py) · [分支对照](phase0/robustness.py) · [结果复核](phase0/check.py) · [Python 依赖](phase0/requirements.txt)

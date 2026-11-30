# G0 选样与 G2 身份复核清单

选择及复核日期：2026-11-30。研究者已确认 T-0001 范围；论文原文保留原位。G2-01/02 已复核稳定身份、版本与来源，详见[复核报告](../docs/G2文献身份与来源复核_2026-11-30.md)。

| 工作 ID | 论文 | 类型/覆盖 | 来源与状态 |
|---|---|---|---|
| P-0001 | Learning Energy-Efficient Air–Ground Actuation for Hybrid Robots on Stair-Like Terrain | actuation_coordination、learning | S-0001 已有精读；预印本，事实/图表待核验 |
| P-0002 | Autonomous and Adaptive Navigation for Terrestrial-Aerial Bimodal Vehicles | motion_planning、actuation_coordination | S-0002 已有精读；正式版，事实/图表待核验 |
| P-0003 | DoubleBee: A Hybrid Aerial-Ground Robot with Two Active Wheels | platform_design、actuation_coordination | 仅原文；正式版，事实/图表待核验 |
| P-0004 | Model-Based Planning and Control for Terrestrial-Aerial Bimodal Vehicles with Passive Wheels | motion_planning、model_based | 仅原文；正式版，事实/图表待核验 |
| P-0005 | CapsuleBot: A Novel Hybrid Aerial-Ground Bi-Copter Robot With Two Actuated-Wheel-Rotors | platform_design、actuation_coordination | 仅原文；正式版，事实/图表待核验 |
| P-0006 | TrofyBot: A Transformable Rolling and Flying Robot with High Energy Efficiency | platform_design、mode_transition | 仅原文；正式版，事实/图表待核验 |
| P-0007 | AirCrab: A Hybrid Aerial-Ground Manipulator with An Active Wheel | platform_design、manipulation | 仅本地 arXiv v1；已关联 IROS 2024 正式元数据，事实/图表待核验 |
| P-0008 | Multi-Modal Mobility Morphobot (M4) with appendage repurposing for locomotion plasticity enhancement | platform_design、mode_transition | 仅原文；正式版，事实/图表待核验 |
| P-0009 | ATMO: an aerially transforming morphobot for dynamic ground-aerial transition | platform_design、mode_transition | 仅原文；正式版，事实/图表待核验 |
| P-0010 | Duawlfin: A Drone With Unified Actuation for Wheeled Locomotion and Flight Operation | platform_design、actuation_coordination | 仅原文；正式版，事实/图表待核验 |
| P-0011 | AGRNav: Efficient and Energy-Saving Autonomous Navigation for Air-Ground Robots in Occlusion-Prone Environments | motion_planning | 仅本地 arXiv v1；已关联 ICRA 2024 正式元数据，事实/图表待核验 |
| P-0012 | Trajectory Planning and Tracking of Hybrid Flying-Crawling Quadrotors | motion_planning、mode_transition | 仅原文；预印本，事实/图表待核验 |

12 篇不同工作、10 项正式出版记录；本地保存 8 份正式版与 4 份 arXiv PDF。版本合并仍各计一篇，译文不增加论文数。G2 补全 P-0007/P-0011 正式关系及 P-0002/P-0004/P-0009/P-0010 的 arXiv 来源；P-0012 的 v1 旧题名与 v2 由同一 arXiv 历史确认。已有精读 2 篇，其余 10 篇待决定阅读深度。覆盖标签仍仅用于检索。完整作者、路径、DOI/arXiv、版本及核对依据见 [papers.json](papers.json) 与[身份复核记录](g2-identity-audit.json)。

| 其他来源 | 内容 | 用途 |
|---|---|---|
| S-0003 | ZJU-FAST-Lab/Terrestrial-Aerial-Navigation | 软件实现与部署说明 |
| S-0004 | ZJU-FAST-Lab/TABV-Platform | 结构、PCB 和物料清单 |
| S-0005 | larksuite/cli | G1 双端验证工具文档 |

三个 GitHub README 已在 `raw/other-sources/` 原样留存，采集 URL 和版本缺口见各自 `source.json`。仅归档与阅读，未运行其中命令。它们是工程/工具来源，不计入论文数。S-0006 为后来提供的用户研究支撑文档，科学事实与视觉保真待核验，也不计论文数；类型和用途见 [sources.json](sources.json)。

书目核对范围是来源页面和 PDF 首页；所有论文的全文事实和图表状态保持 `not_checked`。原始精读的模型版本与生成日期未知。外部配图与原文图号对应关系待核验；G1 对此单独记录格式降级与图源问题。

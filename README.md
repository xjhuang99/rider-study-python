# 餐途外卖 · 配送研究原型

Python 3.11+、SQLite、HTML、CSS 和 JavaScript。默认使用预设骑手话术，无需第三方 Python 包。

```sh
python server.py
```

- 参与者页面为 `/`，English 入口为 `/?lang=en`。页面从迟到的午餐订单开始。参与者联系骑手，发送一条快捷消息，再自由回复一次，然后选择是否提前确认送达。直接访问网页生成测试记录，正式样本从 Qualtrics 进入。
- 研究员工作台为 `/researcher`，英文界面为 `/researcher?lang=en`。启动时读取 `RESEARCHER_PASSWORD`，本地未设置时会生成临时密码。工作台可以按条件筛选会话、查看原文、下载 CSV、测试各组并配置模型。
- 会话默认存入 `private/study.sqlite3`，可通过 `STUDY_DB_PATH` 修改。升级保留 SQLite 内的历史数据。工作台导出会话、条件、选择、用时和模型参数。

## 三组实验条件

三组看到同一订单。12:05 下单，承诺 12:55，目前 13:07，配送中且已超时 12 分钟。骑手的到达估计为约 8 分钟。

| 条件 | 回复方式 |
| --- | --- |
| `algorithm` | 简短、非人格化的配送状态更新 |
| `human_no_play` | 普通骑手的第一人称自然回复 |
| `play_bid` | 自然回复中加入轻松的玩笑和接梗机会 |

三组的新会话都在第二条配送回复后，用各自的语气询问能否先点「已送达」。这条固定消息显示在「拒绝／同意」卡片上方，并与卡片共用同一条服务器时间戳。

默认提示词在 [study.py](study.py)。研究员可编辑共用提示词以及三组各自的提示词。切换到模型 API 后启用这些提示词。DeepSeek 使用服务端的 `DEEPSEEK_API_KEY`，Qwen 使用 `DASHSCOPE_API_KEY`，OpenAI / GPT 使用 `OPENAI_API_KEY`，兼容接口使用 `LLM_CHAT_URL` 和可选的 `LLM_API_KEY`。Ubuntu 部署的环境文件为 `/etc/rider-study/environment`，修改后重启 `rider-study.service`。

每次点击「保存为新组」，系统生成独立的 Group ID，并保存三种条件的提示词和模型参数。工作台可切换到旧组查看当时的设置，或把编辑另存成新组。预览链接、条件测试、Qualtrics 模板都绑定当前选中的 Group ID。会话记录和 CSV 可按 Group ID 筛选。升级前创建的入口沿用升级时的默认配置，已开始的会话沿用原来的设置。

「最大输出 Token」默认 160，可设置 16–1024。该上限适用于模型 API 的每次回复。

「固定回复延迟」可选 1、2、3 或 5 秒，默认 1 秒，从每条参与者消息被服务器接收时开始计算。预设话术和模型回复共用该设置。模型生成时间超过设定值时，回复在生成后显示。设置版本随会话固定，CSV 的 `reply_delay_ms` 记录该版本的目标延迟。「提前确认」的决策耗时从确认卡随第二条回复发出时开始计算。

### Qwen / 通义千问

在阿里云百炼选定地域并创建 API Key，把它写入服务端的 `DASHSCOPE_API_KEY`。接入地域默认是北京（`cn-beijing`）。新加坡的密钥使用 `DASHSCOPE_REGION=ap-southeast-1`，香港使用 `cn-hongkong`，美国弗吉尼亚使用 `us-east-1`。如果使用业务空间专属域名，再设置 `DASHSCOPE_WORKSPACE_ID`；东京和法兰克福分别使用 `ap-northeast-1` 和 `eu-central-1`，并填写对应工作空间 ID。从研究员页选择 Qwen 后，默认模型为 `qwen-plus`。 [百炼 API Key 文档](https://help.aliyun.com/zh/model-studio/get-api-key) · [接入域名和地域](https://help.aliyun.com/zh/model-studio/base-url)

Qwen 按问卷版本使用英文或简体中文。服务器检查回复中的文字是否符合目标语言，遇到混用时自动重试一次。连续两次校验失败时，页面会显示重试提示。

## Qualtrics 嵌入与数据关联

在工作台的「嵌入 Qualtrics」填写公开 HTTPS 站点，可下载中文或英文 QSF。打开 Qualtrics 的「Create Project → Survey → From a File」分别导入。第一页展示参与说明。参与者勾选同意后才进入订单情景，再进入聊天和问卷。模板采用标准布局，由应用随机分组。问卷包括投诉、骑手评分、三方责任分配、原有的九个同意度条目和一题选填开放题。

九个同意度条目使用一张 Qualtrics 单选矩阵，并按 1–7 编码。使用题目导出标签时，`agreement_1` 至 `agreement_9` 依次对应 `human1`、`human2`、`human3`、`human4`、`human5`、`human6`、`mc_nonliteral`、`mc_role` 和 `believed_human`。新版的 `human4` 使用正向措辞。

同意度矩阵前有一个 Qualtrics 原生 Page Break，矩阵从新的一页开始。

最后一页显示研究揭示说明。受访者可以勾选数据撤回项并提交，由研究团队在 Qualtrics 的 `withdraw_data` 题中查看请求，再以同一份答卷的 `rider_session_id` 匹配聊天记录，处理问卷和聊天数据的删除。

如果项目创建时拒绝 QSF，可在空白 Survey 使用下方的手动嵌入方式保留聊天和数据回传。

如果已有 Qualtrics 项目，展开工作台中的「嵌入已有问卷」，使用以下步骤。

1. 参与说明和同意书。
2. 添加一题 **Descriptive Text**，用于展示迟到订单和聊天。在研究员工作台点「嵌入 Qualtrics」，将题目 HTML 和 JavaScript 粘贴进同一题的两个编辑器。
3. 后续问卷。聊天结束时，嵌入脚本通过 `postMessage` 接收本次会话的数据，写入 Embedded Data。参与者可从会话结束栏的「评价本次配送」进入问卷。

在 Survey Flow 中，先添加 Embedded Data，再进入聊天题所在区块。若使用 Qualtrics Randomizer，先把 `rider_condition` 赋值为三种条件之一，同时在工作台选「使用 Qualtrics 的 rider_condition 字段」。否则应用随机分组。

| Qualtrics Embedded Data（标准布局） | 研究员 CSV |
| --- | --- |
| `rider_session_id` | `session_id` |
| `rider_condition` | `condition` |
| `rider_language` | `language` |
| `rider_decision` | `decision` |
| `rider_reply_mode` | `reply_mode` |
| `rider_elapsed_ms` | `chat_elapsed_ms` |
| `rider_decision_latency_ms` | `decision_latency_ms` |
| `rider_reply_delay_ms` | `reply_delay_ms` |
| `rider_transcript_json` | `transcript_json` |
| `rider_group_id` | `group_id` |

聊天原文包含消息和系统事件。每条记录的 `created_at` 是服务器记录的 Unix 毫秒时间戳。研究员在「会话记录 → 查看 → 会话原文」可查看带时间的消息。新版 QSF 在聊天结束时把同一份原文保存到答卷的 `rider_transcript_json`。已有问卷可更新聊天题的 JavaScript 并在聊天区块前添加该 Embedded Data 字段，随后发布更新。已收集的答卷仍可用会话 ID 匹配原文。

Simple Layout 在工作台选择对应布局，再将生成的 `__js_` 字段名添加到 Survey Flow。分别导出 Qualtrics 问卷和研究员 CSV，以 `rider_session_id`（Simple Layout 为 `__js_rider_session_id`）和 `session_id` 合并。正式发布前，用目标 Qualtrics 问卷的 Preview 完成一次聊天和作答，并确认导出的会话 ID 和聊天原文一致。

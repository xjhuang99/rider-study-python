# 餐途外卖 · 配送研究原型

Python 3.11+、SQLite、HTML、CSS 和原生 JavaScript。默认使用内置示例回复，无需安装第三方包。

```sh
python server.py
```

- 参与者页面为 `http://localhost:3000/`。同意参与后，服务端等概率随机分配一种回复条件。参与者先查看超时订单，进入手机式骑手会话，发送固定开场并自由回复一次。平台展示提前确认送达的请求，记录同意或拒绝，然后显示配送结果并进入问卷。支持简体中文和英文。
- 研究员页面为 `http://localhost:3000/researcher`。用服务启动时显示的临时密码登录，或在服务器设置 `RESEARCHER_PASSWORD`。这里可测试指定条件、筛选记录、读完整会话和问卷，以及下载当前筛选下的全部 CSV。测试会话标记为「研究员测试」。
- 数据默认写入 `private/study.sqlite3`，可用 `STUDY_DB_PATH` 修改。首次启动自动建库。源码压缩包不含数据库、凭据或测试记录。

## 实验条件与问卷草稿

提示词和双语示例集中在 [study.py](study.py)。三个条件共享同一订单情境。顾客 12:05 下单，平台承诺 12:30 送达，现已 12:42。骑手到店等餐，取餐后预计约十分钟到达。三组都收到相同的提前确认卡。研究员可在工作台查看英文提示词全文。

| 条件 | 提示词的区别 |
| --- | --- |
| `algorithm` | 用简短、非人格化的系统通知报告状态和 ETA。避免第一人称、寒暄及幽默。 |
| `human_no_play` | 用普通骑手的第一人称自然回复，可简单回应顾客。避免玩笑、比喻和表情。 |
| `play_bid` | 保持与普通骑手相近的口吻和礼貌程度，加一句针对食物或情境的轻松玩笑，邀请顾客接梗。 |

问卷包括是否投诉、五星评分、在骑手／商家／平台算法之间分配 100% 的延期责任、九道 1–7 量表题和开放题。四道人性化题计算均分时换算最后一道反向题。题目文字可在 `study.py` 和 `app.mjs` 修改。

数据库分开保存会话、有序聊天消息及问卷。CSV 同时包含新旧版的问卷字段、调度条件、确认选择、请求后的决策耗时、测试标记和聊天原文。旧版记录和未完成会话可继续打开和下载，工作台可按流程版本筛选。完整问卷与仅聊天嵌入可用 `channel` 区分。

默认只随机分配三种回复条件。研究员可在「测试订单」切换简版和调度透明版，透明版额外公开派单、出餐和承诺时间信息。如果研究方案需要复现 Claude 示例的 2 × 3 设计，可用 `STUDY_INFO_MODE=random python server.py` 独立随机分配调度条件。`opaque` 和 `transparent` 可用于固定订单展示。

## DeepSeek 与 GPT

密钥由服务端环境读取。配置对应密钥后，按需启动其中一种模式。

```sh
LLM_PROVIDER=deepseek python server.py
LLM_PROVIDER=openai LLM_MODEL=gpt-5.4-mini python server.py
```

| 服务 | 环境变量 | 默认模型或端点 |
| --- | --- | --- |
| DeepSeek | `DEEPSEEK_API_KEY` | `deepseek-v4-flash`，可用 `LLM_MODEL` 覆盖 |
| OpenAI / GPT | `OPENAI_API_KEY` | `gpt-5.4-mini`，可用 `LLM_MODEL` 覆盖 |
| 兼容接口 | `LLM_PROVIDER=custom`、`LLM_CHAT_URL`、`LLM_MODEL`，按需设置 `LLM_API_KEY` | 填写完整的 Chat Completions URL |
| 固定示例 | `LLM_PROVIDER=script` | 无需密钥 |

模型模式会把当前对话发给所选模型服务。模型失败可重试，会话不会自动切换到另一种回复模式。研究员可以下载并核对记录中的模式和模型字段。

## 从工作台嵌入 Qualtrics

在研究员工作台点击「嵌入 Qualtrics」，填入参与者可访问的 HTTPS 页面地址。默认嵌入参与说明、聊天和问卷，也可选择只嵌入聊天，由 Qualtrics 负责问卷。

1. **直接嵌入。** 点击「复制 iframe」，在 Qualtrics 建一题 Descriptive Text，把代码粘贴到题目 HTML 源码。参与者页面在题目中显示，数据保存在本应用的 SQLite。
2. **带结果回传。** 展开「回传选择并控制 Qualtrics 下一步」，将生成的题目 HTML 和 JavaScript 分别粘贴到同一题的两个编辑器。在 Survey Flow 提前声明 `rider_condition`、`rider_language`、`rider_decision`、`rider_reply_mode`、`rider_session_id`、`rider_elapsed_ms`。如果使用 Qualtrics Randomizer，可在面板选择使用 `rider_condition` 字段。桥接代码验证 iframe 来源，保存这六项并启用下一页。完整模式会在问卷提交后回传，聊天模式会在选择同意或拒绝后回传。
3. 在目标问卷的 Preview 验证加载、下一步和 Embedded Data。当前桥接脚本用 Qualtrics `setEmbeddedData`。使用要求 `setJSEmbeddedData` 的 Simple Layout 时，应按该布局的 `__js_` 字段命名规则调整。

Codex 私有预览用于验收。部署到 ACTR 或其他 HTTPS 站点时，确保站点允许目标 Qualtrics 域名嵌入，并在目标网络测试。在 HTTPS 反代后可以设置 `SECURE_COOKIES=1`，由代理处理 TLS。这是开发原型，`http.server` 用于本地或私有预览。

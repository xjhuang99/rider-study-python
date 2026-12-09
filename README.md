# 餐途外卖 · 配送研究原型

Python 3.11+、SQLite、HTML、CSS 和原生 JavaScript。默认使用内置示例回复，无需安装第三方包。

## 研究员工作台

启动 `python server.py` 后，参与者入口为 `/`，研究员工作台为 `/researcher`。登录后可选择预设话术、DeepSeek、OpenAI / GPT 或兼容 API，可设置模型、Temperature、最大输出 Token，以及三组共用和各组独立的提示词。工作台提供条件测试、Qualtrics 嵌入代码、会话和问卷查看，以及按筛选下载 CSV。

保存后的设置应用于新会话。CSV 包含设置版本和所用模型的参数及提示词。DeepSeek 使用服务端的 `DEEPSEEK_API_KEY`，OpenAI 使用 `OPENAI_API_KEY`，兼容 API 使用 `LLM_CHAT_URL` 与可选的 `LLM_API_KEY`。Ubuntu 部署的环境文件为 `/etc/rider-study/environment`。更新环境变量后重启 `rider-study.service`。

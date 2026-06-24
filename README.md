# Earth Online - 轻量营销工作台

基于 Flask + SQLite/PostgreSQL 的轻量级营销管理工具，适合一人公司、小团队和独立创业者。

## 核心功能

- **内容生成**：支持公众号、小红书、抖音、知乎、商务邮件 5 大平台
- **SEO 分析**：关键词意图、难度、长尾词、内容方向一键分析
- **客户管理**：精简 CRM，5 种状态 + 跟进记录
- **发布计划**：提前排期、状态提醒
- **AI 营销建议**：基于数据汇总给出可执行建议
- **中控台监控**：概览页数据可视化仪表盘

## 技术栈

- 后端：Flask + Gunicorn
- 数据库：SQLite（本地）/ PostgreSQL（Render）
- AI：DeepSeek API（可选）
- 前端：原生 HTML/CSS/JS（Apple 风格）

## 部署

### 本地运行

```bash
pip install -r requirements.txt
python app.py
```

访问 http://localhost:5000

### Render 部署

1. Fork 或推送此仓库到 GitHub
2. 登录 [Render](https://render.com) 并连接 GitHub 仓库
3. Render 会自动识别 `render.yaml` 并部署

## 环境变量

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `DATABASE_URL` | 数据库连接字符串 | SQLite |
| `DEEPSEEK_API_KEY` | DeepSeek API 密钥 | 空（使用内置模板） |
| `SECRET_KEY` | Flask 密钥 | 内置值 |

## 作者

👤 **pphy**

import os, json, random, re, requests
from datetime import datetime, timedelta
from flask import Flask, render_template, request, jsonify
from config import DATABASE_PATH, DEEPSEEK_API_KEY, DEEPSEEK_API_URL, SECRET_KEY
from models import get_db_connection, init_db, IS_POSTGRES

PH = "%s" if IS_POSTGRES else "?"

app = Flask(__name__)
app.config["SECRET_KEY"] = SECRET_KEY

# Init DB
init_db()

# ============ AI Helper ============

def call_deepseek(prompt):
    """Try DeepSeek API, fallback to built-in logic."""
    if not DEEPSEEK_API_KEY:
        return None
    try:
        headers = {
            "Authorization": f"Bearer {DEEPSEEK_API_KEY}",
            "Content-Type": "application/json"
        }
        data = {
            "model": "deepseek-chat",
            "messages": [{"role": "user", "content": prompt}],
            "temperature": 0.7
        }
        resp = requests.post(DEEPSEEK_API_URL, headers=headers, json=data, timeout=30)
        if resp.status_code == 200:
            return resp.json()["choices"][0]["message"]["content"]
    except Exception:
        pass
    return None


# ============ Content Generation ============

PLATFORM_TEMPLATES = {
    "公众号": {
        "hook": "你知道吗？{topic}正在悄悄改变行业的游戏规则。",
        "body": "最近，越来越多的从业者开始关注{topic}。从市场趋势来看，这不仅是风口，更是长期价值所在。\n\n首先，{topic}的核心优势在于...\n\n其次，对于中小企业来说，{topic}意味着更低的门槛和更高的效率...\n\n更重要的是，数据显示，采用{topic}的企业平均效率提升了30%以上。",
        "cta": "如果你也在思考如何借势{topic}，不妨在评论区聊聊你的看法。",
        "style_note": "语气偏正式、有深度，适合长文阅读。"
    },
    "小红书": {
        "hook": "姐妹们！{topic}真的太香了！",
        "body": "✨ 今天必须跟你们分享一下{topic}\n\n💡 先说结论：真的很有用！\n\n📌 我整理了几点关键：\n1. 实用性强，小白也能上手\n2. 性价比超高\n3. 效果肉眼可见\n\n🌟 亲测体验：用了之后明显感觉不一样了，推荐给所有想尝试的姐妹！",
        "cta": "你们有试过{topic}吗？评论区交流一下呀~",
        "style_note": "语气活泼、emoji多，种草感强。"
    },
    "抖音": {
        "hook": "【注意】{topic}这个信息差，知道的人已经开始行动了！",
        "body": "今天说一个很多人不知道的{topic}真相。\n\n第一，大多数人理解{topic}的方向完全错了。\n\n第二，真正会用{topic}的人，都在悄悄做这几件事。\n\n第三，未来三个月，{topic}将会爆发，现在布局还来得及。\n\n别等风口过了才后悔。",
        "cta": "觉得有用的点赞收藏，下期讲具体操作方法！",
        "style_note": "语气紧凑、有冲击力，适合短视频文案。"
    },
    "知乎": {
        "hook": "关于{topic}，说几句行业大实话。",
        "body": "在知乎看到不少关于{topic}的讨论，作为从业十年的人，想说点真话。\n\n先回答核心问题：{topic}到底值不值得投入？\n\n我的答案是：取决于你的阶段。\n\n如果你处于初创期，{topic}可以帮助你快速建立认知和市场定位；如果你已经成熟，{topic}更多是优化效率，而不是颠覆。\n\n核心逻辑在于：{topic}的本质不是追风口，而是解决真实问题。\n\n真实案例：我们团队通过{topic}，在三个月内将获客成本降低了40%。",
        "cta": "以上是我的一些思考，欢迎理性讨论。",
        "style_note": "语气理性、专业，适合深度分析。"
    },
    "商务邮件": {
        "hook": "主题：关于{topic}的合作探讨",
        "body": "尊敬的合作伙伴：\n\n您好！\n\n我注意到贵司在{topic}领域有深入布局，我们在这方面也有一些实践经验，希望能探讨合作可能性。\n\n简要说明：\n1. 我们专注于{topic}的解决方案，已服务超过50家企业客户。\n2. 我们的方案在成本控制和效果提升方面有明显优势。\n3. 期待能与贵司形成互补，共同开拓市场。\n\n方便的话，我们可以安排一次线上沟通，进一步交流细节。",
        "cta": "期待您的回复，祝商祺！",
        "style_note": "语气专业、礼貌，结构清晰。"
    }
}

TONE_MAP = {
    "专业": {"adj": "专业、严谨", "modifier": "通过数据和专业分析"},
    "轻松": {"adj": "轻松、接地气", "modifier": "用大白话解释"},
    "犀利": {"adj": "犀利、直接", "modifier": "直击痛点"},
    "温暖": {"adj": "温暖、真诚", "modifier": "用真实故事打动人"}
}


def generate_content(platform, topic, tone):
    """Generate content for a specific platform."""
    # Try AI first
    if DEEPSEEK_API_KEY:
        prompt = f"请为{platform}写一篇关于「{topic}」的内容，语气要求：{tone}。直接输出正文内容，不需要额外说明。"
        ai_result = call_deepseek(prompt)
        if ai_result:
            return ai_result

    # Fallback: built-in template
    tpl = PLATFORM_TEMPLATES.get(platform, PLATFORM_TEMPLATES["公众号"])
    tone_info = TONE_MAP.get(tone, TONE_MAP["专业"])

    hook = tpl["hook"].format(topic=topic)
    body = tpl["body"].format(topic=topic)
    cta = tpl["cta"].format(topic=topic)

    full = f"【{platform}文案 - {tone}风格】\n\n"
    full += f"开头：{hook}\n\n"
    full += f"正文：\n{body}\n\n"
    full += f"结尾：{cta}\n\n"
    full += f"—\n风格提示：{tpl['style_note']} 已采用{tone_info['adj']}风格，{tone_info['modifier']}。"
    return full


# ============ SEO Analysis ============

def analyze_seo(keyword):
    """Analyze SEO for a keyword."""
    # Try AI first
    if DEEPSEEK_API_KEY:
        prompt = f"请分析关键词「{keyword}」的SEO情况，包括：搜索意图、竞争难度、5个长尾词、内容方向建议。用简洁的中文输出。"
        ai_result = call_deepseek(prompt)
        if ai_result:
            return parse_seo_from_ai(ai_result)

    # Fallback: built-in analysis
    difficulty_map = {
        "高": ["AI", "人工智能", "营销", "创业", "赚钱", "股票", "基金", "减肥", "健身"],
        "中": ["工具", "方法", "技巧", "平台", "策略", "运营", "管理", "分析", "方案"],
        "低": ["教程", "入门", "指南", "新手", "小白", "基础", "步骤", "流程"]
    }

    diff = "中"
    for level, words in difficulty_map.items():
        if any(w in keyword for w in words):
            diff = level
            break

    intents = ["信息获取", "购买决策", "问题解决", "技能学习", "行业了解"]
    intent = random.choice(intents)

    long_tail = [
        f"{keyword}怎么做",
        f"{keyword}教程",
        f"{keyword}推荐",
        f"新手如何{keyword}",
        f"{keyword}2026"
    ]

    directions = [
        f"从「{keyword}入门」角度切入，适合新手阅读",
        f"做「{keyword}对比分析」，帮助用户决策",
        f"分享「{keyword}实战经验」，增加可信度",
        f"整理「{keyword}常见问题」，解决痛点"
    ]
    direction = random.choice(directions)

    return {
        "intent": intent,
        "difficulty": diff,
        "long_tail": ", ".join(long_tail),
        "direction": direction
    }


def parse_seo_from_ai(text):
    """Parse AI SEO response into structured data."""
    result = {"intent": "", "difficulty": "中", "long_tail": "", "direction": ""}
    lines = text.split("\n")
    for line in lines:
        if "意图" in line or "intent" in line.lower():
            result["intent"] = line.split("：")[-1].split(":")[-1].strip()
        elif "难度" in line or "difficulty" in line.lower() or "竞争" in line:
            result["difficulty"] = line.split("：")[-1].split(":")[-1].strip()
        elif "长尾" in line or "long" in line.lower():
            result["long_tail"] = line.split("：")[-1].split(":")[-1].strip()
        elif "方向" in line or "direction" in line.lower() or "建议" in line:
            result["direction"] = line.split("：")[-1].split(":")[-1].strip()

    # Ensure no empty
    for key in result:
        if not result[key]:
            if key == "intent":
                result[key] = "信息获取"
            elif key == "difficulty":
                result[key] = "中"
            elif key == "long_tail":
                result[key] = f"{keyword}教程, {keyword}怎么做"
            elif key == "direction":
                result[key] = "从入门角度切入"
    return result


# ============ AI Marketing Advice ============

def generate_marketing_advice():
    """Generate AI marketing advice based on current data."""
    conn = get_db_connection()
    c = conn.cursor()

    # Get stats
    c.execute("SELECT COUNT(*) FROM customers")
    total_customers = c.fetchone()[0]

    c.execute("SELECT COUNT(*) FROM customers WHERE status = '成交'")
    closed = c.fetchone()[0]

    c.execute("SELECT COUNT(*) FROM customers WHERE status = '跟进中'")
    following = c.fetchone()[0]

    c.execute("SELECT COUNT(*) FROM content_history")
    total_content = c.fetchone()[0]

    c.execute("SELECT COUNT(*) FROM schedules WHERE status = '已发布'")
    published = c.fetchone()[0]

    c.execute("SELECT COUNT(*) FROM schedules WHERE status = '待发布'")
    pending = c.fetchone()[0]

    conn.close()

    # Try AI
    if DEEPSEEK_API_KEY:
        stats = f"客户总数：{total_customers}，成交：{closed}，跟进中：{following}。内容产出：{total_content}篇。已发布：{published}，待发布：{pending}。"
        prompt = f"根据以下营销数据，给出3-5条具体可执行的营销建议，每条30字以内：\n{stats}"
        ai_result = call_deepseek(prompt)
        if ai_result:
            return ai_result

    # Fallback
    advice = []
    if total_customers == 0:
        advice.append("📌 客户库为空，建议先录入潜在客户，建立基础数据。")
    else:
        if following > 0:
            advice.append(f"📌 有{following}位客户正在跟进中，建议优先推进高意向客户。")
        if closed > 0 and total_customers > 0:
            rate = closed / total_customers * 100
            if rate < 20:
                advice.append(f"📌 成交转化率仅{rate:.1f}%，建议复盘未成交客户原因。")
            elif rate > 50:
                advice.append(f"📌 成交转化率{rate:.1f}%表现优秀，可总结成功经验复制。")
        if total_content == 0:
            advice.append("📌 尚未产生内容，建议从内容生成模块开始创作。")
        elif total_content < 5:
            advice.append("📌 内容产出较少，建议保持每周2-3篇的更新频率。")
        if pending > 0:
            advice.append(f"📌 有{pending}条内容待发布，建议检查排期表，避免断更。")

    if not advice:
        advice = [
            "📌 保持内容创作的节奏，建议每周至少产出2篇内容。",
            "📌 定期回顾客户状态，将跟进中客户推进到意向阶段。",
            "📌 关注SEO关键词分析，优化内容选题方向。"
        ]

    return "\n".join(advice)


# ============ Routes ============

@app.route("/")
def index():
    return render_template("index.html")


# ---- Content Generation ----

@app.route("/api/content/generate", methods=["POST"])
def api_content_generate():
    data = request.json
    platform = data.get("platform", "公众号")
    topic = data.get("topic", "")
    tone = data.get("tone", "专业")

    if not topic:
        return jsonify({"error": "请输入主题"}), 400

    generated = generate_content(platform, topic, tone)

    conn = get_db_connection()
    c = conn.cursor()
    c.execute(
        "INSERT INTO content_history (platform, topic, tone, generated_text) VALUES ({PH}, {PH}, {PH}, {PH}) RETURNING id",
        (platform, topic, tone, generated)
    )
    conn.commit()
    conn.close()

    return jsonify({"text": generated})


@app.route("/api/content/history")
def api_content_history():
    conn = get_db_connection()
    c = conn.cursor()
    c.execute("SELECT id, platform, topic, tone, created_at FROM content_history ORDER BY created_at DESC LIMIT 20")
    rows = c.fetchall()
    conn.close()
    return jsonify([dict(r) for r in rows])


@app.route("/api/content/history/<int:cid>")
def api_content_detail(cid):
    conn = get_db_connection()
    c = conn.cursor()
    c.execute("SELECT * FROM content_history WHERE id = {PH}", (cid,))
    row = c.fetchone()
    conn.close()
    if row:
        return jsonify(dict(row))
    return jsonify({"error": "Not found"}), 404


# ---- SEO Analysis ----

@app.route("/api/seo/analyze", methods=["POST"])
def api_seo_analyze():
    data = request.json
    keyword = data.get("keyword", "").strip()
    if not keyword:
        return jsonify({"error": "请输入关键词"}), 400

    result = analyze_seo(keyword)

    conn = get_db_connection()
    c = conn.cursor()
    c.execute(
        "INSERT INTO seo_history (keyword, intent, difficulty, long_tail, direction) VALUES ({PH}, {PH}, {PH}, {PH}, {PH}) RETURNING id",
        (keyword, result["intent"], result["difficulty"], result["long_tail"], result["direction"])
    )
    conn.commit()
    conn.close()

    return jsonify(result)


@app.route("/api/seo/history")
def api_seo_history():
    conn = get_db_connection()
    c = conn.cursor()
    c.execute("SELECT id, keyword, intent, difficulty, created_at FROM seo_history ORDER BY created_at DESC LIMIT 20")
    rows = c.fetchall()
    conn.close()
    return jsonify([dict(r) for r in rows])


# ---- Customer Management ----

@app.route("/api/customers", methods=["GET", "POST"])
def api_customers():
    if request.method == "POST":
        data = request.json
        name = data.get("name", "").strip()
        status = data.get("status", "潜在")
        notes = data.get("notes", "")
        if not name:
            return jsonify({"error": "请输入客户姓名"}), 400

        conn = get_db_connection()
        c = conn.cursor()
        c.execute(
            "INSERT INTO customers (name, status, notes) VALUES ({PH}, {PH}, {PH}) RETURNING id",
            (name, status, notes)
        )
        conn.commit()
        cid = c.fetchone()[0]
        conn.close()
        return jsonify({"id": cid, "name": name, "status": status})

    conn = get_db_connection()
    c = conn.cursor()
    c.execute("SELECT * FROM customers ORDER BY created_at DESC")
    rows = c.fetchall()
    conn.close()
    return jsonify([dict(r) for r in rows])


@app.route("/api/customers/<int:cid>", methods=["PUT", "DELETE"])
def api_customer_detail(cid):
    conn = get_db_connection()
    c = conn.cursor()

    if request.method == "DELETE":
        c.execute("DELETE FROM followups WHERE customer_id = {PH}", (cid,))
        c.execute("DELETE FROM customers WHERE id = {PH}", (cid,))
        conn.commit()
        conn.close()
        return jsonify({"ok": True})

    if request.method == "PUT":
        data = request.json
        status = data.get("status")
        notes = data.get("notes")
        if status:
            c.execute("UPDATE customers SET status = {PH} WHERE id = {PH}", (status, cid))
        if notes is not None:
            c.execute("UPDATE customers SET notes = {PH} WHERE id = {PH}", (notes, cid))
        c.execute("UPDATE customers SET last_contact = {PH} WHERE id = {PH}", (datetime.now().strftime("%Y-%m-%d %H:%M"), cid))
        conn.commit()
        conn.close()
        return jsonify({"ok": True})

    c.execute("SELECT * FROM customers WHERE id = {PH}", (cid,))
    row = c.fetchone()
    conn.close()
    if row:
        return jsonify(dict(row))
    return jsonify({"error": "Not found"}), 404


@app.route("/api/customers/<int:cid>/followups", methods=["GET", "POST"])
def api_followups(cid):
    conn = get_db_connection()
    c = conn.cursor()

    if request.method == "POST":
        content = request.json.get("content", "").strip()
        if not content:
            return jsonify({"error": "请输入跟进内容"}), 400
        c.execute("INSERT INTO followups (customer_id, content) VALUES ({PH}, {PH})", (cid, content))
        c.execute("UPDATE customers SET last_contact = {PH} WHERE id = {PH}", (datetime.now().strftime("%Y-%m-%d %H:%M"), cid))
        conn.commit()
        conn.close()
        return jsonify({"ok": True})

    c.execute("SELECT * FROM followups WHERE customer_id = {PH} ORDER BY created_at DESC", (cid,))
    rows = c.fetchall()
    conn.close()
    return jsonify([dict(r) for r in rows])


# ---- Publish Schedule ----

@app.route("/api/schedules", methods=["GET", "POST"])
def api_schedules():
    if request.method == "POST":
        data = request.json
        platform = data.get("platform", "")
        topic = data.get("topic", "").strip()
        planned_date = data.get("planned_date", "")
        if not topic or not planned_date:
            return jsonify({"error": "请输入主题和计划日期"}), 400

        conn = get_db_connection()
        c = conn.cursor()
        c.execute(
            "INSERT INTO schedules (platform, topic, planned_date) VALUES ({PH}, {PH}, {PH}) RETURNING id",
            (platform, topic, planned_date)
        )
        conn.commit()
        sid = c.fetchone()[0]
        conn.close()
        return jsonify({"id": sid})

    conn = get_db_connection()
    c = conn.cursor()
    c.execute("SELECT * FROM schedules ORDER BY planned_date DESC")
    rows = c.fetchall()
    conn.close()
    return jsonify([dict(r) for r in rows])


@app.route("/api/schedules/<int:sid>", methods=["PUT", "DELETE"])
def api_schedule_detail(sid):
    conn = get_db_connection()
    c = conn.cursor()

    if request.method == "DELETE":
        c.execute("DELETE FROM schedules WHERE id = {PH}", (sid,))
        conn.commit()
        conn.close()
        return jsonify({"ok": True})

    if request.method == "PUT":
        data = request.json
        status = data.get("status")
        if status:
            c.execute("UPDATE schedules SET status = {PH} WHERE id = {PH}", (status, sid))
        conn.commit()
        conn.close()
        return jsonify({"ok": True})

    c.execute("SELECT * FROM schedules WHERE id = {PH}", (sid,))
    row = c.fetchone()
    conn.close()
    if row:
        return jsonify(dict(row))
    return jsonify({"error": "Not found"}), 404


# ---- AI Marketing Advice ----

@app.route("/api/advice")
def api_advice():
    advice = generate_marketing_advice()
    return jsonify({"advice": advice})


# ---- Dashboard Stats ----

@app.route("/api/stats")
def api_stats():
    conn = get_db_connection()
    c = conn.cursor()

    stats = {}
    c.execute("SELECT COUNT(*) FROM content_history")
    stats["content_count"] = c.fetchone()[0]

    c.execute("SELECT COUNT(*) FROM customers")
    stats["customer_count"] = c.fetchone()[0]

    c.execute("SELECT COUNT(*) FROM schedules WHERE status = '待发布'")
    stats["pending_count"] = c.fetchone()[0]

    c.execute("SELECT COUNT(*) FROM schedules WHERE status = '已发布'")
    stats["published_count"] = c.fetchone()[0]

    c.execute("SELECT COUNT(*) FROM customers WHERE status = '成交'")
    stats["closed_count"] = c.fetchone()[0]

    # Recent 7 days content
    week_ago = (datetime.now() - timedelta(days=7)).strftime("%Y-%m-%d")
    c.execute("SELECT COUNT(*) FROM content_history WHERE created_at >= {PH}", (week_ago,))
    stats["weekly_content"] = c.fetchone()[0]

    conn.close()
    return jsonify(stats)


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)

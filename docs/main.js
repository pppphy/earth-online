// Earth Online - Static Frontend Logic (GitHub Pages Version)
// Uses localStorage instead of SQLite backend

let currentCustomerId = null;

// ============ Data Storage ============
const DB = {
    get: (key) => {
        try {
            return JSON.parse(localStorage.getItem(key) || '[]');
        } catch (e) {
            return [];
        }
    },
    set: (key, value) => localStorage.setItem(key, JSON.stringify(value))
};

const generateId = () => Date.now().toString(36) + Math.random().toString(36).substr(2, 9);

const now = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

const todayStr = () => {
    return new Date().toISOString().split('T')[0];
};

const formatDate = (iso) => {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// ============ Content Generation Constants ============
const PLATFORM_TEMPLATES = {
    "公众号": {
        hook: "你知道吗？{topic}正在悄悄改变行业的游戏规则。",
        body: "最近，越来越多的从业者开始关注{topic}。从市场趋势来看，这不仅是风口，更是长期价值所在。\n\n首先，{topic}的核心优势在于能够帮助企业在竞争中建立差异化。\n\n其次，对于中小企业来说，{topic}意味着更低的门槛和更高的效率。\n\n更重要的是，数据显示，采用{topic}的企业平均效率提升了30%以上。",
        cta: "如果你也在思考如何借势{topic}，不妨在评论区聊聊你的看法。",
        style_note: "语气偏正式、有深度，适合长文阅读。"
    },
    "小红书": {
        hook: "姐妹们！{topic}真的太香了！",
        body: "✨ 今天必须跟你们分享一下{topic}\n\n💡 先说结论：真的很有用！\n\n📌 我整理了几点关键：\n1. 实用性强，小白也能上手\n2. 性价比超高\n3. 效果肉眼可见\n\n🌟 亲测体验：用了之后明显感觉不一样了，推荐给所有想尝试的姐妹！",
        cta: "你们有试过{topic}吗？评论区交流一下呀~",
        style_note: "语气活泼、emoji多，种草感强。"
    },
    "抖音": {
        hook: "【注意】{topic}这个信息差，知道的人已经开始行动了！",
        body: "今天说一个很多人不知道的{topic}真相。\n\n第一，大多数人理解{topic}的方向完全错了。\n\n第二，真正会用{topic}的人，都在悄悄做这几件事。\n\n第三，未来三个月，{topic}将会爆发，现在布局还来得及。\n\n别等风口过了才后悔。",
        cta: "觉得有用的点赞收藏，下期讲具体操作方法！",
        style_note: "语气紧凑、有冲击力，适合短视频文案。"
    },
    "知乎": {
        hook: "关于{topic}，说几句行业大实话。",
        body: "在知乎看到不少关于{topic}的讨论，作为从业十年的人，想说点真话。\n\n先回答核心问题：{topic}到底值不值得投入？\n\n我的答案是：取决于你的阶段。\n\n如果你处于初创期，{topic}可以帮助你快速建立认知和市场定位；如果你已经成熟，{topic}更多是优化效率，而不是颠覆。\n\n核心逻辑在于：{topic}的本质不是追风口，而是解决真实问题。\n\n真实案例：我们团队通过{topic}，在三个月内将获客成本降低了40%。",
        cta: "以上是我的一些思考，欢迎理性讨论。",
        style_note: "语气理性、专业，适合深度分析。"
    },
    "商务邮件": {
        hook: "主题：关于{topic}的合作探讨",
        body: "尊敬的合作伙伴：\n\n您好！\n\n我注意到贵司在{topic}领域有深入布局，我们在这方面也有一些实践经验，希望能探讨合作可能性。\n\n简要说明：\n1. 我们专注于{topic}的解决方案，已服务超过50家企业客户。\n2. 我们的方案在成本控制和效果提升方面有明显优势。\n3. 期待能与贵司形成互补，共同开拓市场。\n\n方便的话，我们可以安排一次线上沟通，进一步交流细节。",
        cta: "期待您的回复，祝商祺！",
        style_note: "语气专业、礼貌，结构清晰。"
    }
};

const TONE_MAP = {
    "专业": { adj: "专业、严谨", modifier: "通过数据和专业分析" },
    "轻松": { adj: "轻松、接地气", modifier: "用大白话解释" },
    "犀利": { adj: "犀利、直接", modifier: "直击痛点" },
    "温暖": { adj: "温暖、真诚", modifier: "用真实故事打动人" }
};

function generateContentInternal(platform, topic, tone) {
    const tpl = PLATFORM_TEMPLATES[platform] || PLATFORM_TEMPLATES["公众号"];
    const toneInfo = TONE_MAP[tone] || TONE_MAP["专业"];

    const hook = tpl.hook.replace(/{topic}/g, topic);
    const body = tpl.body.replace(/{topic}/g, topic);
    const cta = tpl.cta.replace(/{topic}/g, topic);

    let full = `【${platform}文案 - ${tone}风格】\n\n`;
    full += `开头：${hook}\n\n`;
    full += `正文：\n${body}\n\n`;
    full += `结尾：${cta}\n\n`;
    full += `—\n风格提示：${tpl.style_note} 已采用${toneInfo.adj}风格，${toneInfo.modifier}。`;
    return full;
}

// ============ SEO Analysis Constants ============
function analyzeSeoInternal(keyword) {
    const difficultyMap = {
        "高": ["AI", "人工智能", "营销", "创业", "赚钱", "股票", "基金", "减肥", "健身"],
        "中": ["工具", "方法", "技巧", "平台", "策略", "运营", "管理", "分析", "方案"],
        "低": ["教程", "入门", "指南", "新手", "小白", "基础", "步骤", "流程"]
    };

    let diff = "中";
    for (const [level, words] of Object.entries(difficultyMap)) {
        if (words.some(w => keyword.includes(w))) {
            diff = level;
            break;
        }
    }

    const intents = ["信息获取", "购买决策", "问题解决", "技能学习", "行业了解"];
    const intent = intents[Math.floor(Math.random() * intents.length)];

    const longTail = [
        `${keyword}怎么做`,
        `${keyword}教程`,
        `${keyword}推荐`,
        `新手如何${keyword}`,
        `${keyword}2026`
    ];

    const directions = [
        `从「${keyword}入门」角度切入，适合新手阅读`,
        `做「${keyword}对比分析」，帮助用户决策`,
        `分享「${keyword}实战经验」，增加可信度`,
        `整理「${keyword}常见问题」，解决痛点`
    ];
    const direction = directions[Math.floor(Math.random() * directions.length)];

    return {
        intent: intent,
        difficulty: diff,
        long_tail: longTail.join(", "),
        direction: direction
    };
}

// ============ AI Marketing Advice ============
function generateAdviceInternal() {
    const customers = DB.get('customers');
    const schedules = DB.get('schedules');
    const contentHistory = DB.get('contentHistory');

    const totalCustomers = customers.length;
    const closed = customers.filter(c => c.status === '成交').length;
    const following = customers.filter(c => c.status === '跟进中').length;
    const totalContent = contentHistory.length;
    const published = schedules.filter(s => s.status === '已发布').length;
    const pending = schedules.filter(s => s.status === '待发布').length;

    const advice = [];
    if (totalCustomers === 0) {
        advice.push("📌 客户库为空，建议先录入潜在客户，建立基础数据。");
    } else {
        if (following > 0) advice.push(`📌 有${following}位客户正在跟进中，建议优先推进高意向客户。`);
        if (closed > 0 && totalCustomers > 0) {
            const rate = closed / totalCustomers * 100;
            if (rate < 20) advice.push(`📌 成交转化率仅${rate.toFixed(1)}%，建议复盘未成交客户原因。`);
            else if (rate > 50) advice.push(`📌 成交转化率${rate.toFixed(1)}%表现优秀，可总结成功经验复制。`);
        }
        if (totalContent === 0) advice.push("📌 尚未产生内容，建议从内容生成模块开始创作。");
        else if (totalContent < 5) advice.push("📌 内容产出较少，建议保持每周2-3篇的更新频率。");
        if (pending > 0) advice.push(`📌 有${pending}条内容待发布，建议检查排期表，避免断更。`);
    }

    if (!advice.length) {
        advice.push(
            "📌 保持内容创作的节奏，建议每周至少产出2篇内容。",
            "📌 定期回顾客户状态，将跟进中客户推进到意向阶段。",
            "📌 关注SEO关键词分析，优化内容选题方向。"
        );
    }

    return advice.join("\n");
}

// ============ Navigation ============
function switchPage(pageName) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    document.getElementById(pageName).classList.add('active');
    document.querySelector(`[data-page="${pageName}"]`).classList.add('active');

    // Refresh data when switching
    if (pageName === 'dashboard') loadStats();
    if (pageName === 'content') loadContentHistory();
    if (pageName === 'seo') loadSeoHistory();
    if (pageName === 'customers') loadCustomers();
    if (pageName === 'schedule') loadSchedules();
}

document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', () => switchPage(item.dataset.page));
});

// ============ Toast ============
function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

// ============ Dashboard - Monitor ============
function loadStats() {
    const customers = DB.get('customers');
    const schedules = DB.get('schedules');
    const contentHistory = DB.get('contentHistory');

    const contentCount = contentHistory.length;
    const customerCount = customers.length;
    const pendingCount = schedules.filter(s => s.status === '待发布').length;
    const closedCount = customers.filter(c => c.status === '成交').length;

    // Core numbers
    animateNumber('statContent', contentCount);
    animateNumber('statCustomer', customerCount);
    animateNumber('statPending', pendingCount);
    animateNumber('statClosed', closedCount);

    // Progress bars
    setTimeout(() => {
        document.getElementById('contentBar').style.width = Math.min(contentCount * 10, 100) + '%';
        document.getElementById('customerBar').style.width = Math.min(customerCount * 20, 100) + '%';
        document.getElementById('pendingBar').style.width = Math.min(pendingCount * 25, 100) + '%';
        document.getElementById('closedBar').style.width = Math.min(closedCount * 33, 100) + '%';
    }, 200);

    // Trends (simulated based on current data)
    setTrend('contentTrend', contentCount > 0 ? Math.floor(Math.random() * 30 + 10) : 0);
    setTrend('customerTrend', customerCount > 0 ? Math.floor(Math.random() * 20 + 5) : 0);
    setTrend('closedTrend', closedCount > 0 ? Math.floor(Math.random() * 15 + 5) : 0);

    // Monitor status bar
    document.getElementById('monitorToday').textContent = new Date().toLocaleDateString('zh-CN');
    document.getElementById('monitorUpdate').textContent = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });

    // Platform distribution
    renderPlatformBars(contentHistory);

    // Customer funnel
    renderFunnel(customers);

    // Schedule ring
    renderScheduleRing(schedules);

    // Weekly trend
    renderTrendChart(contentHistory);

    // Alerts
    renderAlerts(customers, schedules, contentCount);
}

function animateNumber(id, target) {
    const el = document.getElementById(id);
    let current = 0;
    const duration = 800;
    const step = Math.max(1, Math.ceil(target / (duration / 20)));
    const timer = setInterval(() => {
        current += step;
        if (current >= target) {
            current = target;
            clearInterval(timer);
        }
        el.textContent = current;
    }, 20);
}

function setTrend(id, pct) {
    const el = document.getElementById(id);
    if (pct === 0) {
        el.textContent = '--';
        el.className = 'stat-trend';
        return;
    }
    el.textContent = `↑ ${pct}%`;
    el.className = 'stat-trend up';
}

function renderPlatformBars(contentHistory) {
    const platforms = ['公众号', '小红书', '抖音', '知乎', '商务邮件'];
    const counts = {};
    platforms.forEach(p => counts[p] = 0);
    contentHistory.forEach(item => {
        if (counts[item.platform] !== undefined) counts[item.platform]++;
    });

    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    document.getElementById('contentTotalBadge').textContent = `共 ${total} 篇`;

    const container = document.getElementById('platformBars');
    if (total === 0) {
        container.innerHTML = `
            <div class="empty-state" style="padding:30px 0;">
                <div class="empty-state-icon" style="font-size:32px;">📊</div>
                <p>暂无数据</p>
            </div>`;
        return;
    }

    const maxCount = Math.max(...Object.values(counts), 1);
    const classMap = { '公众号': 'wechat', '小红书': 'xiaohongshu', '抖音': 'douyin', '知乎': 'zhihu', '商务邮件': 'email' };

    container.innerHTML = platforms.map(p => {
        const count = counts[p] || 0;
        const width = (count / maxCount) * 100;
        return `
            <div class="platform-bar-item">
                <div class="platform-bar-label">${p}</div>
                <div class="platform-bar-track">
                    <div class="platform-bar-fill ${classMap[p]}" style="width: ${width}%">
                        ${width > 20 ? `<span>${count}</span>` : ''}
                    </div>
                </div>
                <div class="platform-bar-count">${count}</div>
            </div>
        `;
    }).join('');
}

function renderFunnel(customers) {
    const counts = { '潜在': 0, '跟进中': 0, '意向': 0, '成交': 0 };
    customers.forEach(c => {
        if (counts[c.status] !== undefined) counts[c.status]++;
    });

    const total = customers.length || 1;
    const maxVal = Math.max(...Object.values(counts), 1);

    document.getElementById('countPotential').textContent = counts['潜在'];
    document.getElementById('countFollowing').textContent = counts['跟进中'];
    document.getElementById('countIntention').textContent = counts['意向'];
    document.getElementById('countClosedFunnel').textContent = counts['成交'];

    document.getElementById('funnelPotential').style.width = Math.max((counts['潜在'] / maxVal) * 100, 15) + '%';
    document.getElementById('funnelFollowing').style.width = Math.max((counts['跟进中'] / maxVal) * 100, 15) + '%';
    document.getElementById('funnelIntention').style.width = Math.max((counts['意向'] / maxVal) * 100, 15) + '%';
    document.getElementById('funnelClosed').style.width = Math.max((counts['成交'] / maxVal) * 100, 15) + '%';

    const rate = total > 0 ? Math.round((counts['成交'] / total) * 100) : 0;
    document.getElementById('funnelBadge').textContent = `转化率 ${rate}%`;
}

function renderScheduleRing(schedules) {
    const total = schedules.length;
    const published = schedules.filter(s => s.status === '已发布').length;
    const pending = total - published;
    const rate = total > 0 ? Math.round((published / total) * 100) : 0;

    document.getElementById('legendPending').textContent = pending;
    document.getElementById('legendPublished').textContent = published;
    document.getElementById('scheduleBadge').textContent = `${rate}%`;
    document.getElementById('ringText').textContent = `${rate}%`;

    // SVG circumference = 2 * PI * 50 ≈ 314
    const offset = 314 - (314 * rate / 100);
    document.getElementById('scheduleProgress').style.strokeDashoffset = offset;
}

function renderTrendChart(contentHistory) {
    const days = [];
    for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        days.push(d.toISOString().split('T')[0]);
    }

    const dayCounts = days.map(day => {
        return contentHistory.filter(item => item.created_at && item.created_at.startsWith(day)).length;
    });

    const maxCount = Math.max(...dayCounts, 1);
    const avg = Math.round(dayCounts.reduce((a, b) => a + b, 0) / 7);
    document.getElementById('weeklyTrendBadge').textContent = `周均 ${avg}`;

    const labels = days.map(d => d.slice(5).replace('-', '/'));
    const container = document.getElementById('trendBars');
    const labelContainer = document.getElementById('trendLabels');

    container.innerHTML = dayCounts.map((count, i) => {
        const height = (count / maxCount) * 100;
        return `
            <div class="trend-bar" style="height: ${Math.max(height, 4)}%">
                ${count > 0 ? `<div class="trend-bar-value">${count}</div>` : ''}
            </div>
        `;
    }).join('');

    labelContainer.innerHTML = labels.map(d => `<span>${d}</span>`).join('');
}

function renderAlerts(customers, schedules, contentCount) {
    const alerts = [];

    // Check for customers with no followup
    const staleCustomers = customers.filter(c => {
        if (!c.last_contact || c.last_contact === '未跟进') return true;
        const days = (new Date() - new Date(c.last_contact)) / (1000 * 60 * 60 * 24);
        return days > 7;
    });
    if (staleCustomers.length > 0) {
        alerts.push({ icon: '👥', text: `${staleCustomers.length} 位客户超过7天未跟进`, action: '去跟进' });
    }

    // Check for pending schedules that are overdue
    const overdue = schedules.filter(s => {
        if (s.status !== '待发布') return false;
        return new Date(s.planned_date) < new Date(todayStr());
    });
    if (overdue.length > 0) {
        alerts.push({ icon: '⏰', text: `${overdue.length} 个发布计划已逾期`, action: '去排期' });
    }

    // Check for low content
    if (contentCount === 0 && customers.length > 0) {
        alerts.push({ icon: '✍️', text: '本周暂无内容产出，建议生成内容', action: '去写作' });
    }

    const card = document.getElementById('alertCard');
    const list = document.getElementById('alertList');
    if (alerts.length > 0) {
        card.style.display = 'block';
        list.innerHTML = alerts.map(a => `
            <div class="alert-item">
                <span class="alert-icon">${a.icon}</span>
                <span class="alert-text">${a.text}</span>
                <span class="alert-action">${a.action}</span>
            </div>
        `).join('');
    } else {
        card.style.display = 'none';
    }
}

// Auto-refresh dashboard every 30 seconds when visible
setInterval(() => {
    if (document.getElementById('dashboard').classList.contains('active')) {
        loadStats();
    }
}, 30000);

// ============ Content Generation ============
function generateContent() {
    const platform = document.getElementById('contentPlatform').value;
    const topic = document.getElementById('contentTopic').value.trim();
    const tone = document.getElementById('contentTone').value;

    if (!topic) {
        showToast('请输入主题', 'error');
        return;
    }

    const btn = document.querySelector('#content .btn-primary');
    const originalText = btn.innerHTML;
    btn.innerHTML = '<span class="loading"></span> 生成中...';
    btn.disabled = true;

    // Simulate a brief delay for UX
    setTimeout(() => {
        const generated = generateContentInternal(platform, topic, tone);

        // Save to history
        const history = DB.get('contentHistory');
        history.unshift({
            id: generateId(),
            platform: platform,
            topic: topic,
            tone: tone,
            generated_text: generated,
            created_at: now()
        });
        DB.set('contentHistory', history);

        document.getElementById('contentResultText').textContent = generated;
        document.getElementById('contentResult').style.display = 'block';
        loadContentHistory();
        showToast('内容生成成功！');

        btn.innerHTML = originalText;
        btn.disabled = false;
    }, 600);
}

function copyContent() {
    const text = document.getElementById('contentResultText').textContent;
    navigator.clipboard.writeText(text).then(() => showToast('已复制到剪贴板'));
}

function loadContentHistory() {
    const list = DB.get('contentHistory');
    const container = document.getElementById('contentHistory');
    if (list.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">📝</div>
                <h3>暂无记录</h3>
                <p>生成内容后会自动保存到这里</p>
            </div>`;
        return;
    }
    container.innerHTML = `
        <table class="data-table">
            <thead><tr><th>平台</th><th>主题</th><th>语气</th><th>时间</th></tr></thead>
            <tbody>
                ${list.map(item => `
                    <tr>
                        <td><span class="tag tag-blue">${item.platform}</span></td>
                        <td>${item.topic}</td>
                        <td>${item.tone}</td>
                        <td style="color:#86868b;font-size:13px;">${item.created_at}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>`;
}

// ============ SEO Analysis ============
function analyzeSeo() {
    const keyword = document.getElementById('seoKeyword').value.trim();
    if (!keyword) {
        showToast('请输入关键词', 'error');
        return;
    }

    const btn = document.querySelector('#seo .btn-primary');
    const originalText = btn.innerHTML;
    btn.innerHTML = '<span class="loading"></span> 分析中...';
    btn.disabled = true;

    setTimeout(() => {
        const result = analyzeSeoInternal(keyword);

        // Save to history
        const history = DB.get('seoHistory');
        history.unshift({
            id: generateId(),
            keyword: keyword,
            intent: result.intent,
            difficulty: result.difficulty,
            long_tail: result.long_tail,
            direction: result.direction,
            created_at: now()
        });
        DB.set('seoHistory', history);

        document.getElementById('seoIntent').textContent = result.intent || '-';
        document.getElementById('seoDifficulty').textContent = result.difficulty || '-';
        document.getElementById('seoLongtail').textContent = result.long_tail || '-';
        document.getElementById('seoDirection').textContent = result.direction || '-';
        document.getElementById('seoResult').style.display = 'block';
        loadSeoHistory();
        showToast('SEO分析完成！');

        btn.innerHTML = originalText;
        btn.disabled = false;
    }, 500);
}

function loadSeoHistory() {
    const list = DB.get('seoHistory');
    const container = document.getElementById('seoHistory');
    if (list.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">🔍</div>
                <h3>暂无分析记录</h3>
            </div>`;
        return;
    }
    container.innerHTML = `
        <table class="data-table">
            <thead><tr><th>关键词</th><th>意图</th><th>难度</th><th>时间</th></tr></thead>
            <tbody>
                ${list.map(item => `
                    <tr>
                        <td><strong>${item.keyword}</strong></td>
                        <td>${item.intent}</td>
                        <td><span class="tag ${item.difficulty === '高' ? 'tag-red' : item.difficulty === '中' ? 'tag-orange' : 'tag-green'}">${item.difficulty}</span></td>
                        <td style="color:#86868b;font-size:13px;">${item.created_at}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>`;
}

// ============ Customer Management ============
function addCustomer() {
    const name = document.getElementById('customerName').value.trim();
    const status = document.getElementById('customerStatus').value;
    const notes = document.getElementById('customerNotes').value.trim();

    if (!name) {
        showToast('请输入客户姓名', 'error');
        return;
    }

    const customers = DB.get('customers');
    customers.unshift({
        id: generateId(),
        name: name,
        status: status,
        notes: notes,
        last_contact: '未跟进',
        created_at: now()
    });
    DB.set('customers', customers);

    document.getElementById('customerName').value = '';
    document.getElementById('customerNotes').value = '';
    loadCustomers();
    showToast('客户添加成功！');
}

function loadCustomers() {
    const list = DB.get('customers');
    const container = document.getElementById('customerList');
    if (list.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">👥</div>
                <h3>暂无客户</h3>
                <p>添加客户后在这里管理</p>
            </div>`;
        return;
    }

    const statusColors = {
        '潜在': 'tag-gray',
        '跟进中': 'tag-orange',
        '意向': 'tag-blue',
        '成交': 'tag-green',
        '无效': 'tag-red'
    };

    container.innerHTML = `
        <table class="data-table">
            <thead><tr><th>姓名</th><th>状态</th><th>备注</th><th>最近跟进</th><th>操作</th></tr></thead>
            <tbody>
                ${list.map(item => `
                    <tr>
                        <td><strong>${item.name}</strong></td>
                        <td><span class="tag ${statusColors[item.status] || 'tag-gray'}">${item.status}</span></td>
                        <td>${item.notes || '-'}</td>
                        <td style="color:#86868b;font-size:13px;">${item.last_contact || '未跟进'}</td>
                        <td>
                            <button class="btn btn-sm btn-secondary" onclick="openFollowup('${item.id}', '${item.name}')">📝</button>
                            <button class="btn btn-sm btn-secondary" onclick="updateCustomerStatus('${item.id}', '${item.status}')">🔄</button>
                            <button class="btn btn-sm btn-danger" onclick="deleteCustomer('${item.id}')">🗑️</button>
                        </td>
                    </tr>
                `).join('')}
            </tbody>
        </table>`;
}

function deleteCustomer(id) {
    if (!confirm('确定删除这个客户？')) return;
    let customers = DB.get('customers');
    customers = customers.filter(c => c.id !== id);
    DB.set('customers', customers);

    let followups = DB.get('followups');
    followups = followups.filter(f => f.customer_id !== id);
    DB.set('followups', followups);

    loadCustomers();
    showToast('已删除');
}

function updateCustomerStatus(id, currentStatus) {
    const statuses = ['潜在', '跟进中', '意向', '成交', '无效'];
    const idx = statuses.indexOf(currentStatus);
    const nextStatus = statuses[(idx + 1) % statuses.length];

    let customers = DB.get('customers');
    const customer = customers.find(c => c.id === id);
    if (customer) {
        customer.status = nextStatus;
        customer.last_contact = now();
        DB.set('customers', customers);
        loadCustomers();
        showToast(`状态更新为：${nextStatus}`);
    }
}

// ============ Followup Modal ============
function openFollowup(id, name) {
    currentCustomerId = id;
    document.querySelector('#followupModal h3').textContent = `跟进记录 - ${name}`;
    document.getElementById('followupModal').classList.add('active');
    document.getElementById('followupInput').value = '';
    loadFollowups(id);
}

function loadFollowups(id) {
    const followups = DB.get('followups').filter(f => f.customer_id === id);
    const container = document.getElementById('followupList');
    if (followups.length === 0) {
        container.innerHTML = '<div style="color:#86868b;text-align:center;padding:20px;">暂无跟进记录</div>';
    } else {
        container.innerHTML = followups.map(f => `
            <div class="followup-item">
                <div>${f.content}</div>
                <div class="time">${f.created_at}</div>
            </div>
        `).join('');
    }
}

function addFollowup() {
    const content = document.getElementById('followupInput').value.trim();
    if (!content) {
        showToast('请输入跟进内容', 'error');
        return;
    }

    const followups = DB.get('followups');
    followups.unshift({
        id: generateId(),
        customer_id: currentCustomerId,
        content: content,
        created_at: now()
    });
    DB.set('followups', followups);

    // Update customer last contact
    let customers = DB.get('customers');
    const customer = customers.find(c => c.id === currentCustomerId);
    if (customer) {
        customer.last_contact = now();
        DB.set('customers', customers);
    }

    document.getElementById('followupInput').value = '';
    loadFollowups(currentCustomerId);
    loadCustomers();
    showToast('跟进记录已保存');
}

function closeModal() {
    document.getElementById('followupModal').classList.remove('active');
    currentCustomerId = null;
}

// ============ Publish Schedule ============
function addSchedule() {
    const platform = document.getElementById('schedulePlatform').value;
    const topic = document.getElementById('scheduleTopic').value.trim();
    const plannedDate = document.getElementById('scheduleDate').value;

    if (!topic || !plannedDate) {
        showToast('请填写主题和日期', 'error');
        return;
    }

    const schedules = DB.get('schedules');
    schedules.unshift({
        id: generateId(),
        platform: platform,
        topic: topic,
        planned_date: plannedDate,
        status: '待发布',
        created_at: now()
    });
    DB.set('schedules', schedules);

    document.getElementById('scheduleTopic').value = '';
    document.getElementById('scheduleDate').value = todayStr();
    loadSchedules();
    showToast('计划已添加！');
}

function loadSchedules() {
    const list = DB.get('schedules');
    const container = document.getElementById('scheduleList');
    if (list.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">📅</div>
                <h3>暂无计划</h3>
                <p>添加发布计划后会显示在这里</p>
            </div>`;
        return;
    }

    container.innerHTML = `
        <table class="data-table">
            <thead><tr><th>平台</th><th>主题</th><th>计划日期</th><th>状态</th><th>操作</th></tr></thead>
            <tbody>
                ${list.map(item => `
                    <tr>
                        <td><span class="tag tag-blue">${item.platform}</span></td>
                        <td>${item.topic}</td>
                        <td>${item.planned_date}</td>
                        <td>
                            <select class="status-select" onchange="updateScheduleStatus('${item.id}', this.value)">
                                <option value="待发布" ${item.status === '待发布' ? 'selected' : ''}>待发布</option>
                                <option value="已发布" ${item.status === '已发布' ? 'selected' : ''}>已发布</option>
                            </select>
                        </td>
                        <td>
                            <button class="btn btn-sm btn-danger" onclick="deleteSchedule('${item.id}')">🗑️</button>
                        </td>
                    </tr>
                `).join('')}
            </tbody>
        </table>`;
}

function updateScheduleStatus(id, status) {
    let schedules = DB.get('schedules');
    const schedule = schedules.find(s => s.id === id);
    if (schedule) {
        schedule.status = status;
        DB.set('schedules', schedules);
        loadSchedules();
        showToast('状态已更新');
    }
}

function deleteSchedule(id) {
    if (!confirm('确定删除这个计划？')) return;
    let schedules = DB.get('schedules');
    schedules = schedules.filter(s => s.id !== id);
    DB.set('schedules', schedules);
    loadSchedules();
    showToast('已删除');
}

// ============ AI Marketing Advice ============
function loadAdvice() {
    const btnText = document.getElementById('adviceBtnText');
    const loading = document.getElementById('adviceLoading');
    btnText.style.display = 'none';
    loading.style.display = 'inline-block';

    setTimeout(() => {
        const advice = generateAdviceInternal();
        document.getElementById('adviceResult').textContent = advice;
        document.getElementById('adviceResult').style.display = 'block';
        showToast('AI建议已生成！');

        btnText.style.display = 'inline';
        loading.style.display = 'none';
    }, 700);
}

// ============ Init ============
document.addEventListener('DOMContentLoaded', () => {
    // Set default date to today
    document.getElementById('scheduleDate').value = todayStr();

    // Initialize localStorage keys if not exist
    ['contentHistory', 'seoHistory', 'customers', 'schedules', 'followups'].forEach(key => {
        if (!localStorage.getItem(key)) {
            DB.set(key, []);
        }
    });

    loadStats();
});

// Close modal on backdrop click
document.getElementById('followupModal').addEventListener('click', (e) => {
    if (e.target === document.getElementById('followupModal')) {
        closeModal();
    }
});

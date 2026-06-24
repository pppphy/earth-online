// Earth Online - Main Frontend Logic

let currentCustomerId = null;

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
async function loadStats() {
    try {
        // Fetch all data in parallel
        const [statsRes, customersRes, schedulesRes, contentRes] = await Promise.all([
            fetch('/api/stats'),
            fetch('/api/customers'),
            fetch('/api/schedules'),
            fetch('/api/content/history')
        ]);
        const stats = await statsRes.json();
        const customers = await customersRes.json();
        const schedules = await schedulesRes.json();
        const contentHistory = await contentRes.json();

        // Core numbers
        const contentCount = stats.content_count || 0;
        const customerCount = stats.customer_count || 0;
        const pendingCount = stats.pending_count || 0;
        const closedCount = stats.closed_count || 0;

        // Update stat cards with animation
        animateNumber('statContent', contentCount);
        animateNumber('statCustomer', customerCount);
        animateNumber('statPending', pendingCount);
        animateNumber('statClosed', closedCount);

        // Progress bars (relative to a target)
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
        renderAlerts(customers, schedules, pendingCount);

    } catch (e) {
        console.error('Load stats failed', e);
    }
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

function renderAlerts(customers, schedules, pendingCount) {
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
        return new Date(s.planned_date) < new Date();
    });
    if (overdue.length > 0) {
        alerts.push({ icon: '⏰', text: `${overdue.length} 个发布计划已逾期`, action: '去排期' });
    }

    // Check for low content
    if (pendingCount === 0 && customers.length > 0) {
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
async function generateContent() {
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

    try {
        const res = await fetch('/api/content/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ platform, topic, tone })
        });
        const data = await res.json();
        if (data.error) throw new Error(data.error);

        document.getElementById('contentResultText').textContent = data.text;
        document.getElementById('contentResult').style.display = 'block';
        loadContentHistory();
        showToast('内容生成成功！');
    } catch (e) {
        showToast('生成失败：' + e.message, 'error');
    } finally {
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
}

function copyContent() {
    const text = document.getElementById('contentResultText').textContent;
    navigator.clipboard.writeText(text).then(() => showToast('已复制到剪贴板'));
}

async function loadContentHistory() {
    try {
        const res = await fetch('/api/content/history');
        const list = await res.json();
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
    } catch (e) {
        console.error('Load content history failed', e);
    }
}

// ============ SEO Analysis ============
async function analyzeSeo() {
    const keyword = document.getElementById('seoKeyword').value.trim();
    if (!keyword) {
        showToast('请输入关键词', 'error');
        return;
    }

    const btn = document.querySelector('#seo .btn-primary');
    const originalText = btn.innerHTML;
    btn.innerHTML = '<span class="loading"></span> 分析中...';
    btn.disabled = true;

    try {
        const res = await fetch('/api/seo/analyze', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ keyword })
        });
        const data = await res.json();
        if (data.error) throw new Error(data.error);

        document.getElementById('seoIntent').textContent = data.intent || '-';
        document.getElementById('seoDifficulty').textContent = data.difficulty || '-';
        document.getElementById('seoLongtail').textContent = data.long_tail || '-';
        document.getElementById('seoDirection').textContent = data.direction || '-';
        document.getElementById('seoResult').style.display = 'block';
        loadSeoHistory();
        showToast('SEO分析完成！');
    } catch (e) {
        showToast('分析失败：' + e.message, 'error');
    } finally {
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
}

async function loadSeoHistory() {
    try {
        const res = await fetch('/api/seo/history');
        const list = await res.json();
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
    } catch (e) {
        console.error('Load SEO history failed', e);
    }
}

// ============ Customer Management ============
async function addCustomer() {
    const name = document.getElementById('customerName').value.trim();
    const status = document.getElementById('customerStatus').value;
    const notes = document.getElementById('customerNotes').value.trim();

    if (!name) {
        showToast('请输入客户姓名', 'error');
        return;
    }

    try {
        const res = await fetch('/api/customers', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, status, notes })
        });
        const data = await res.json();
        if (data.error) throw new Error(data.error);

        document.getElementById('customerName').value = '';
        document.getElementById('customerNotes').value = '';
        loadCustomers();
        showToast('客户添加成功！');
    } catch (e) {
        showToast('添加失败：' + e.message, 'error');
    }
}

async function loadCustomers() {
    try {
        const res = await fetch('/api/customers');
        const list = await res.json();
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
                                <button class="btn btn-sm btn-secondary" onclick="openFollowup(${item.id}, '${item.name}')">📝</button>
                                <button class="btn btn-sm btn-secondary" onclick="updateCustomerStatus(${item.id}, '${item.status}')">🔄</button>
                                <button class="btn btn-sm btn-danger" onclick="deleteCustomer(${item.id})">🗑️</button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>`;
    } catch (e) {
        console.error('Load customers failed', e);
    }
}

async function deleteCustomer(id) {
    if (!confirm('确定删除这个客户？')) return;
    try {
        const res = await fetch(`/api/customers/${id}`, { method: 'DELETE' });
        if (res.ok) {
            loadCustomers();
            showToast('已删除');
        }
    } catch (e) {
        showToast('删除失败', 'error');
    }
}

async function updateCustomerStatus(id, currentStatus) {
    const statuses = ['潜在', '跟进中', '意向', '成交', '无效'];
    const idx = statuses.indexOf(currentStatus);
    const nextStatus = statuses[(idx + 1) % statuses.length];
    try {
        const res = await fetch(`/api/customers/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: nextStatus })
        });
        if (res.ok) {
            loadCustomers();
            showToast(`状态更新为：${nextStatus}`);
        }
    } catch (e) {
        showToast('更新失败', 'error');
    }
}

// ============ Followup Modal ============
async function openFollowup(id, name) {
    currentCustomerId = id;
    document.querySelector('#followupModal h3').textContent = `跟进记录 - ${name}`;
    document.getElementById('followupModal').classList.add('active');
    document.getElementById('followupInput').value = '';
    await loadFollowups(id);
}

async function loadFollowups(id) {
    try {
        const res = await fetch(`/api/customers/${id}/followups`);
        const list = await res.json();
        const container = document.getElementById('followupList');
        if (list.length === 0) {
            container.innerHTML = '<div style="color:#86868b;text-align:center;padding:20px;">暂无跟进记录</div>';
        } else {
            container.innerHTML = list.map(f => `
                <div class="followup-item">
                    <div>${f.content}</div>
                    <div class="time">${f.created_at}</div>
                </div>
            `).join('');
        }
    } catch (e) {
        console.error('Load followups failed', e);
    }
}

async function addFollowup() {
    const content = document.getElementById('followupInput').value.trim();
    if (!content) {
        showToast('请输入跟进内容', 'error');
        return;
    }
    try {
        const res = await fetch(`/api/customers/${currentCustomerId}/followups`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ content })
        });
        if (res.ok) {
            document.getElementById('followupInput').value = '';
            loadFollowups(currentCustomerId);
            loadCustomers();
            showToast('跟进记录已保存');
        }
    } catch (e) {
        showToast('保存失败', 'error');
    }
}

function closeModal() {
    document.getElementById('followupModal').classList.remove('active');
    currentCustomerId = null;
}

// ============ Publish Schedule ============
async function addSchedule() {
    const platform = document.getElementById('schedulePlatform').value;
    const topic = document.getElementById('scheduleTopic').value.trim();
    const plannedDate = document.getElementById('scheduleDate').value;

    if (!topic || !plannedDate) {
        showToast('请填写主题和日期', 'error');
        return;
    }

    try {
        const res = await fetch('/api/schedules', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ platform, topic, planned_date: plannedDate })
        });
        const data = await res.json();
        if (data.error) throw new Error(data.error);

        document.getElementById('scheduleTopic').value = '';
        document.getElementById('scheduleDate').value = '';
        loadSchedules();
        showToast('计划已添加！');
    } catch (e) {
        showToast('添加失败：' + e.message, 'error');
    }
}

async function loadSchedules() {
    try {
        const res = await fetch('/api/schedules');
        const list = await res.json();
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

        const statusColors = {
            '待发布': 'tag-orange',
            '已发布': 'tag-green'
        };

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
                                <select class="status-select" onchange="updateScheduleStatus(${item.id}, this.value)">
                                    <option value="待发布" ${item.status === '待发布' ? 'selected' : ''}>待发布</option>
                                    <option value="已发布" ${item.status === '已发布' ? 'selected' : ''}>已发布</option>
                                </select>
                            </td>
                            <td>
                                <button class="btn btn-sm btn-danger" onclick="deleteSchedule(${item.id})">🗑️</button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>`;
    } catch (e) {
        console.error('Load schedules failed', e);
    }
}

async function updateScheduleStatus(id, status) {
    try {
        const res = await fetch(`/api/schedules/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status })
        });
        if (res.ok) {
            loadSchedules();
            showToast('状态已更新');
        }
    } catch (e) {
        showToast('更新失败', 'error');
    }
}

async function deleteSchedule(id) {
    if (!confirm('确定删除这个计划？')) return;
    try {
        const res = await fetch(`/api/schedules/${id}`, { method: 'DELETE' });
        if (res.ok) {
            loadSchedules();
            showToast('已删除');
        }
    } catch (e) {
        showToast('删除失败', 'error');
    }
}

// ============ AI Marketing Advice ============
async function loadAdvice() {
    const btnText = document.getElementById('adviceBtnText');
    const loading = document.getElementById('adviceLoading');
    btnText.style.display = 'none';
    loading.style.display = 'inline-block';

    try {
        const res = await fetch('/api/advice');
        const data = await res.json();
        document.getElementById('adviceResult').textContent = data.advice;
        document.getElementById('adviceResult').style.display = 'block';
        showToast('AI建议已生成！');
    } catch (e) {
        showToast('获取建议失败', 'error');
    } finally {
        btnText.style.display = 'inline';
        loading.style.display = 'none';
    }
}

// ============ Init ============
document.addEventListener('DOMContentLoaded', () => {
    loadStats();
    // Set default date to today
    document.getElementById('scheduleDate').value = new Date().toISOString().split('T')[0];
});

// Close modal on backdrop click
document.getElementById('followupModal').addEventListener('click', (e) => {
    if (e.target === document.getElementById('followupModal')) {
        closeModal();
    }
});

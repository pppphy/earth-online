# Earth Online - PythonAnywhere Deployment

## 部署步骤（无需信用卡，完全免费）

### 1. 注册 PythonAnywhere 免费账号
- 打开 https://www.pythonanywhere.com
- 点击 **Sign up for a free Beginner account**
- 填写用户名/邮箱/密码完成注册

### 2. 打开 Bash Console 克隆代码
- 点击顶部的 **Consoles** → **Start a new console** → **Bash**
- 在控制台中执行：

```bash
# 克隆你的仓库（替换 pppphy 为你的用户名）
git clone https://github.com/pppphy/earth-online.git
cd earth-online

# 创建虚拟环境（Python 3.10）
python3.10 -m venv venv
source venv/bin/activate

# 安装依赖
pip install --upgrade pip
pip install flask requests python-dotenv

# 初始化数据库
python -c "from app import init_db; init_db()"
```

### 3. 创建 Web App
- 点击顶部的 **Web** 标签
- 点击 **Add a new web app**
- 选择 **Manual configuration**（不要选 Flask 自动配置，因为我们用虚拟环境）
- 选择 **Python 3.10**
- 点击 **Next** 完成创建

### 4. 配置 WSGI 文件
- 在 Web 页面，找到 **WSGI configuration file**（类似 `/var/www/pppphy_pythonanywhere_com_wsgi.py`）
- 点击打开编辑
- **删除文件里的所有内容**，替换成下面代码（注意替换你的用户名）：

```python
import sys

# 替换 'pppphy' 为你的 PythonAnywhere 用户名
path = '/home/pppphy/earth-online'
if path not in sys.path:
    sys.path.append(path)

# 激活虚拟环境
activate_this = '/home/pppphy/earth-online/venv/bin/activate_this.py'
exec(open(activate_this).read(), {'__file__': activate_this})

from app import app as application
```

- 点击 **Save** 保存

### 5. 配置虚拟环境路径
- 在 Web 页面，找到 **Virtualenv** 部分
- 点击 **Enter path to a virtualenv, if desired**
- 输入：`/home/pppphy/earth-online/venv`
- 点击 **OK**

### 6. 配置源码目录
- 在 Web 页面，找到 **Code** 部分
- 在 **Source code** 输入：`/home/pppphy/earth-online`
- 在 **Working directory** 输入：`/home/pppphy/earth-online`
- 点击 **OK**

### 7. 重启 Web App
- 在 Web 页面最上方，点击 **Reload** 绿色大按钮
- 等待 10-30 秒
- 访问你的免费域名：`https://pppphy.pythonanywhere.com`（替换你的用户名）

---

## 常见问题

**Q: 数据库会丢吗？**
A: 不会。SQLite 数据库在项目目录里，除非手动删除不会丢失。但免费账户有文件存储限制。

**Q: 可以绑定自己的域名吗？**
A: 可以，但需要 PythonAnywhere 付费账户（$5/月）。免费账户只能用 `xxx.pythonanywhere.com` 域名。

**Q: 网站会休眠吗？**
A: PythonAnywhere 免费账户会休眠，但只在 **连续 3 个月无人访问** 时才会删除。每次访问后自动重新唤醒，首屏加载可能慢 5-10 秒。

**Q: 如何更新代码？**
A: 在 Bash Console 中：
```bash
cd ~/earth-online
git pull origin main
# 然后点击 Web 页面的 Reload 按钮
```

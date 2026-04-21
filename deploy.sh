#!/bin/bash

# ============================================
# 智能复习计划定制系统 - 一键部署脚本
# 适用于阿里云轻量应用服务器 (CentOS 7+)
# ============================================

set -e

echo "╔═══════════════════════════════════════════════════════════╗"
echo "║   智能复习计划定制系统 - 一键部署脚本                    ║"
echo "║   OpenClaw 养虾挑战赛参赛作品                            ║"
echo "╚═══════════════════════════════════════════════════════════╝"
echo ""

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 检查是否以 root 运行
if [ "$EUID" -ne 0 ]; then 
    echo -e "${RED}请使用 sudo 运行此脚本${NC}"
    echo "sudo ./deploy.sh"
    exit 1
fi

# 1. 系统更新
echo -e "${YELLOW}[1/8] 更新系统包...${NC}"
yum update -y || apt update -y

# 2. 安装 Node.js
echo -e "${YELLOW}[2/8] 安装 Node.js...${NC}"
if command -v node &> /dev/null; then
    echo "Node.js 已安装，跳过"
else
    curl -fsSL https://rpm.nodesource.com/setup_18.x | bash -
    yum install -y nodejs || apt install -y nodejs
fi

# 3. 安装 Nginx
echo -e "${YELLOW}[3/8] 安装 Nginx...${NC}"
if command -v nginx &> /dev/null; then
    echo "Nginx 已安装，跳过"
else
    yum install -y nginx || apt install -y nginx
fi

# 4. 安装 Git
echo -e "${YELLOW}[4/8] 安装 Git...${NC}"
if command -v git &> /dev/null; then
    echo "Git 已安装，跳过"
else
    yum install -y git || apt install -y git
fi

# 5. 克隆项目
echo -e "${YELLOW}[5/8] 克隆项目代码...${NC}"
PROJECT_DIR="/opt/review-planner"
if [ -d "$PROJECT_DIR" ]; then
    echo "项目目录已存在，拉取最新代码"
    cd $PROJECT_DIR
    git pull
else
    echo "克隆项目到 $PROJECT_DIR"
    git clone https://github.com/YOUR_USERNAME/review-planner.git $PROJECT_DIR
    cd $PROJECT_DIR
fi

# 6. 安装依赖
echo -e "${YELLOW}[6/8] 安装 npm 依赖...${NC}"
cd $PROJECT_DIR
npm install --production

# 7. 配置环境变量
echo -e "${YELLOW}[7/8] 配置环境变量...${NC}"
if [ ! -f "$PROJECT_DIR/.env" ]; then
    cp $PROJECT_DIR/.env.example $PROJECT_DIR/.env
    echo ""
    echo -e "${YELLOW}请编辑 .env 文件配置阿里云 API Key:${NC}"
    echo "vi $PROJECT_DIR/.env"
    echo ""
    read -p "按回车继续，或 Ctrl+C 退出配置 .env"
fi

# 8. 初始化数据库
echo -e "${YELLOW}[8/8] 初始化数据库...${NC}"
cd $PROJECT_DIR
npm run init-db

# 配置 Nginx
echo ""
echo -e "${YELLOW}配置 Nginx 反向代理...${NC}"
cat > /etc/nginx/conf.d/review-planner.conf << 'EOF'
server {
    listen 80;
    server_name _;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # 静态资源缓存
    location ~* \.(jpg|jpeg|png|gif|ico|css|js|svg|woff|woff2)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
EOF

# 启动服务
echo ""
echo -e "${YELLOW}启动服务...${NC}"

# 安装 PM2
npm install -g pm2

# 启动应用
cd $PROJECT_DIR
pm2 start npm --name "review-planner" -- start
pm2 save
pm2 startup

# 启动 Nginx
systemctl enable nginx
systemctl restart nginx

# 配置防火墙
echo ""
echo -e "${YELLOW}配置防火墙...${NC}"
if command -v firewall-cmd &> /dev/null; then
    firewall-cmd --permanent --add-service=http
    firewall-cmd --permanent --add-service=https
    firewall-cmd --reload
elif command -v ufw &> /dev/null; then
    ufw allow 'Nginx Full'
    ufw reload
fi

# 完成
echo ""
echo -e "${GREEN}╔═══════════════════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║                    部署完成！                             ║${NC}"
echo -e "${GREEN}╚═══════════════════════════════════════════════════════════╝${NC}"
echo ""
echo "🌐 访问地址：http://$(hostname -I | awk '{print $1}')"
echo "📡 API 地址：http://$(hostname -I | awk '{print $1}')/api/v1"
echo ""
echo "📋 管理命令:"
echo "  查看日志：pm2 logs review-planner"
echo "  重启服务：pm2 restart review-planner"
echo "  停止服务：pm2 stop review-planner"
echo "  查看状态：pm2 status"
echo ""
echo "🔒 安全提示:"
echo "  1. 请修改 .env 中的 JWT_SECRET"
echo "  2. 配置阿里云 API Key 启用 AI 功能"
echo "  3. 建议配置 HTTPS (Let's Encrypt)"
echo ""

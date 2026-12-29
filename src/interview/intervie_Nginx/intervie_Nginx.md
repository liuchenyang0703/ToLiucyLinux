---
title: Nginx常见面试题
icon: circle-info
order: 1
category:
  - 面试题
tag:
  - Nginx常见面试题
  - 运维
date: 2026-02-07
isOriginal: true
pageview: true
article: false
breadcrumb: false
comment: true
---

## 1、什么是 Nginx？有哪些特点和应用场景？

Nginx 是轻量级、高性能的 Web 服务器、反向代理和负载均衡器，也可提供邮件代理能力。

主要特点：

- 跨平台，配置相对简单。
- 基于事件驱动、异步非阻塞，适合高并发。
- 内存占用低，资源利用率高。
- 稳定性好，支持平滑重载和热升级。
- 支持虚拟主机、反向代理、负载均衡、缓存和安全防护。

常见应用场景：

- 静态 Web 服务。
- 虚拟主机。
- API 网关。
- 反向代理。
- 负载均衡。
- HTTPS 终结。
- 缓存和限流。

## 2、Nginx 是如何处理请求的？

Nginx 启动后由 Master 进程读取配置并监听端口，创建并管理多个 Worker 进程：

1. Master 读取配置并初始化监听 Socket。
2. Worker 竞争处理新的连接。
3. 建立连接后，Nginx 创建连接结构并注册读写事件。
4. 使用异步非阻塞方式处理网络 IO。
5. 根据配置执行静态访问、重写、代理或限流。
6. Nginx 或客户端主动关闭连接后释放资源。

## 3、Nginx 为什么能实现高并发？

Nginx 基于 epoll 等事件驱动机制和异步非阻塞 IO，不会为每个请求单独阻塞等待：

- 一个 Worker 使用少量线程或单线程事件循环处理大量连接。
- 网络 IO 发生阻塞时，Worker 注册事件并处理其他请求。
- 上游响应到达后，再由事件机制唤醒 Worker。
- 多个 Worker 相互独立，充分利用多核 CPU。
- 避免传统每请求一进程或每请求一线程带来的资源浪费。

## 4、解释 Nginx 的 Master-Worker 模型

| 进程 | 职责 |
| --- | --- |
| Master | 读取配置、管理 Worker、处理信号、平滑重载和热升级 |
| Worker | 处理客户端连接、执行请求匹配、代理和静态资源访问 |
| Cache Loader | 启动时加载磁盘缓存到内存 |
| Cache Manager | 管理缓存过期和缓存容量 |

查看进程：

```bash
ps -ef | grep nginx
```

Nginx 默认采用多进程、单线程或少量线程的工作方式。这样可以避免大量线程切换和锁竞争；单个 Worker 异常不会立即影响整个 Nginx 实例。

## 5、正向代理和反向代理有什么区别？

正向代理代理客户端：

- 客户端主动配置代理。
- 隐藏真实客户端身份。
- 常用于访问外网、内网统一出口和爬虫代理。
- 服务端看到的是代理地址。

反向代理代理服务端：

- 部署在服务端入口。
- 客户端无感知地访问代理。
- 隐藏真实后端地址。
- 可提供负载均衡、缓存、限流、SSL 终结和安全防护。

典型场景是 Nginx 接收请求后通过 `proxy_pass` 转发到后端应用。

## 6、如何使用 Nginx 实现反向代理？

```nginx
upstream backend {
    server 192.168.1.10:8080 weight=5;
    server 192.168.1.11:8080 weight=5;
    server 192.168.1.12:8080 backup;
    keepalive 32;
}

server {
    listen 80;
    server_name api.example.com;

    location / {
        proxy_pass http://backend;
        proxy_http_version 1.1;

        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        proxy_connect_timeout 5s;
        proxy_send_timeout 10s;
        proxy_read_timeout 10s;
    }
}
```

关键指令：

- `proxy_pass`：指定后端地址或 upstream。
- `proxy_set_header`：向后端传递 Host 和真实客户端信息。
- `proxy_connect_timeout`：连接后端超时时间。
- `proxy_send_timeout`：向后端发送数据超时时间。
- `proxy_read_timeout`：等待后端响应超时时间。

## 7、Nginx 负载均衡是基于什么模块实现的？有哪些策略？

负载均衡基于 `ngx_http_upstream_module` 的 `upstream` 功能实现。

```nginx
upstream backend {
    server 192.168.1.10:8080;
    server 192.168.1.11:8080;
}

server {
    listen 80;

    location / {
        proxy_pass http://backend;
    }
}
```

常见策略：

| 策略 | 说明 |
| --- | --- |
| `轮询` | 默认策略，按顺序分配；后端故障会被剔除 |
| `加权轮询` | 按权重分配请求：`weight` |
| `ip_hash` | 按客户端 IP 哈希分配，保持会话亲和 |
| `least_conn` | 优先分配给连接数较少的服务器 |
| `hash` | 根据指定 key 做哈希分配 |
| 一致性哈希、fair、url_hash | 通常需要第三方模块 |

加权轮询示例：

```nginx
upstream backend {
    server 192.168.1.10:8080 weight=2;
    server 192.168.1.11:8080 weight=8;
}
```

`ip_hash` 示例：

```nginx
upstream backend {
    ip_hash;
    server 192.168.1.10:8080;
    server 192.168.1.11:8080;
}
```

`weight`、`backup`、`max_fails`、`fail_timeout` 的作用：

- `weight`：设置服务器权重。
- `backup`：仅在其他节点不可用时启用。
- `max_fails`：失败统计窗口内允许的失败次数。
- `fail_timeout`：失败统计时间窗口及节点临时不可用时间。

这些参数属于被动健康检查，不等同于完整的主动健康检查。

## 8、Nginx 的 `location` 有哪些匹配规则？

`location` 用于匹配请求 URI，并决定是转发、拒绝、重写或直接返回文件。

| 优先级 | 写法 | 说明 |
| --- | --- | --- |
| 1 | `location = /api` | 精确匹配 |
| 2 | `location ^~ /static/` | 最长前缀匹配，匹配后停止正则匹配 |
| 3 | `location ~ /regex/` | 区分大小写的正则匹配 |
| 4 | `location ~* /regex/` | 不区分大小写的正则匹配 |
| 5 | `location /api/` | 普通前缀匹配 |

匹配顺序基本为：

1. 精确匹配。
2. 最长普通前缀匹配。
3. 如果使用 `^~`，停止正则匹配。
4. 按配置顺序匹配正则。
5. 未匹配正则时使用最长前缀。

示例：

```nginx
server {
    listen 80;
    server_name example.com;

    location = / {
        root /var/www/html;
        index index.html;
    }

    location ^~ /static/ {
        root /var/www/static;
        expires 30d;
    }

    location ~* \.(jpg|jpeg|png|gif|css|js)$ {
        expires 30d;
    }

    location / {
        proxy_pass http://backend;
    }
}
```

## 9、Cookie 和 Session 有什么区别？

| 对比项 | Cookie | Session |
| --- | --- | --- |
| 存储位置 | 客户端浏览器 | 服务端 |
| 存储内容 | 小文本，通常 4 KB 左右 | 用户数据、权限等对象 |
| 安全性 | 易被篡改或窃取 | 通常只在客户端保存 Session ID |
| 生命周期 | 可设置过期时间或会话级 | 可设置过期时间或无活动过期 |
| 性能影响 | 每次请求携带，可增加请求数据量 | 需要服务端存储和查询 |
| 分布式 | 可配合 Domain、Path 使用 | 可使用 Redis 等共享存储 |

常见做法是在 Cookie 中保存 Session ID，在服务端保存会话数据。

## 10、Nginx 为什么不使用传统的多线程模型？

Nginx 使用多进程、事件驱动和异步非阻塞 IO：

- Worker 数量通常等于 CPU 核数，进程切换较少。
- 单个 Worker 内通过事件循环处理大量连接。
- 不需要频繁加锁，降低锁竞争和竞态风险。
- Worker 相互隔离，一个异常不一定影响其他 Worker。
- Master 可以独立管理配置加载、平滑重载和热升级。

与 Apache 相比：

| 特性 | Nginx | Apache |
| --- | --- | --- |
| 模型 | 事件驱动、异步非阻塞 | 进程或线程模型 |
| 静态资源 | 高效 | 相对一般 |
| 动态内容 | 通常配合后端服务 | 可使用 mod_php 等模块 |
| 内存占用 | 较低 | 一般较高 |
| `.htaccess` | 不支持 | 支持 |

## 11、什么是动静分离？如何实现？

动静分离是将静态资源和动态请求分开处理：

- 静态资源：HTML、CSS、JS、图片、字体、视频。
- 动态资源：需要查询数据库或执行业务逻辑生成的页面和接口。
- 上传流程属于动态处理。
- 已上传文件的下载访问属于静态访问。

目录分离示例：

```nginx
server {
    listen 80;
    server_name www.example.com;

    location ~* \.(jpg|jpeg|png|gif|ico|css|js|woff|woff2)$ {
        root /usr/share/nginx/static;
        expires 30d;
        access_log off;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:8080;
        proxy_no_cache 1;
    }

    location / {
        proxy_pass http://127.0.0.1:8080;
    }
}
```

域名分离示例：

- `www.example.com`：代理到应用服务。
- `static.example.com`：由 Nginx、对象存储或 CDN 提供静态资源。

动静分离可以降低应用服务器压力，并便于 CDN、浏览器缓存和静态资源压缩。

## 12、什么是 CDN？静态资源更新后如何让用户获取最新版本？

CDN 是内容分发网络，通过遍布多个区域的边缘节点缓存内容，使用户就近访问，降低延迟并减轻源站压力。

推荐处理方式：

1. 文件名包含版本或内容哈希，如 `app.abc123.js`。
2. HTML 不缓存，其他静态资源使用强缓存。
3. CDN 源站更新后刷新或预热对应路径。
4. 紧急变更时使用 CDN 刷新。

不建议主要依赖 `style.css?v=20240220`，因为部分 CDN 和缓存系统对带参数 URL 的处理存在差异。

动态页面中的静态资源可以由模板引擎生成静态域名和哈希文件名。

## 13、如何配置 Nginx HTTPS？证书过期如何处理？

HTTP 重定向到 HTTPS：

```nginx
server {
    listen 80;
    server_name example.com www.example.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name example.com www.example.com;

    ssl_certificate /etc/nginx/ssl/fullchain.pem;
    ssl_certificate_key /etc/nginx/ssl/private.key;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_session_cache shared:SSL:10m;
    ssl_session_timeout 5m;

    add_header Strict-Transport-Security "max-age=31536000" always;

    location / {
        proxy_pass http://127.0.0.1:8080;
    }
}
```

配置完成后：

```bash
nginx -t
nginx -s reload
```

证书过期或域名不匹配时，浏览器可能拒绝访问或发出安全警告。检查和续期步骤：

```bash
openssl x509 -in fullchain.pem -noout -dates
openssl s_client -connect example.com:443 -servername example.com
```

确认域名和证书匹配，申请或续签证书，替换文件并平滑重载。

## 14、如何配置 WebSocket 和 HTTPS 代理？

```nginx
location /ws/ {
    proxy_pass http://127.0.0.1:8080;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
    proxy_read_timeout 3600s;
}
```

WebSocket 需要代理支持 HTTP `Upgrade` 和长连接，通常还需要在代理层合理设置读取超时。

## 15、Nginx 的 rewrite 规则有哪些作用？

`rewrite` 基于正则表达式重写 URI：

```nginx
rewrite regex replacement [flag];
```

常用 flag：

| flag | 含义 |
| --- | --- |
| `last` | 重写后重新匹配 location |
| `break` | 停止匹配并直接处理 |
| `redirect` | 302 临时重定向 |
| `permanent` | 301 永久重定向 |

常见用途：

- HTTP 到 HTTPS。
- 域名统一。
- 页面跳转。
- 伪静态。
- SEO 和旧地址兼容。

## 16、Nginx 常见 Rewrite 全局变量有哪些？

请求参数：

| 变量 | 含义 |
| --- | --- |
| `$args`、`$arg_xxx` | 完整参数和指定参数 |
| `$uri` | 解码后的当前 URI |
| `$request_uri` | 原始完整 URI |
| `$request_method` | 请求方法 |
| `$request_filename` | 请求映射的文件路径 |

网络和头部：

| 变量 | 含义 |
| --- | --- |
| `$remote_addr`、`$remote_port` | 客户端地址和端口 |
| `$server_addr`、`$server_port` | 服务端地址和端口 |
| `$scheme` | 协议方案 |
| `$host` | 主机名 |
| `$http_host`、`$http_user_agent` | Host 和 User-Agent |
| `$http_referer`、`$http_cookie` | Referer 和 Cookie |
| `$http_x_forwarded_for` | 代理链中的地址 |

时间和状态：

| 变量 | 含义 |
| --- | --- |
| `$status` | 响应状态码 |
| `$body_bytes_sent` | 响应体字节数 |
| `$request_time` | 请求处理时间 |
| `$upstream_response_time` | 上游响应时间 |
| `$time_local` | 本地时间 |
| `$msec` | 毫秒级时间戳 |

Rewrite 还可使用 `$1` 到 `$9` 获取正则捕获组。

## 17、如何实现限流和上传限制？

请求频率限制使用漏桶模型：

```nginx
http {
    limit_req_zone $binary_remote_addr zone=req_zone:10m rate=10r/s;

    server {
        location /api/ {
            limit_req zone=req_zone burst=20 nodelay;
            proxy_pass http://backend;
        }
    }
}
```

并发连接限制：

```nginx
http {
    limit_conn_zone $binary_remote_addr zone=conn_zone:10m;

    server {
        location /download/ {
            limit_conn conn_zone 5;
            limit_rate 500k;
        }
    }
}
```

限制上传大小：

```nginx
server {
    client_max_body_size 100m;
}
```

也可以只在指定 `location` 中配置。

## 18、Nginx 有哪些访问限制方式？

可以按以下方式限制：

- IP 或 IP 段限制。
- 地理区域限制。
- 浏览器或 User-Agent 限制。
- Referer 限制。
- Cookie 限制。
- 请求方法限制。
- 请求频率和并发连接限制。
- 上传和请求头大小限制。
- URI 长度限制。
- 资源带宽限制。

浏览器限制示例：

```nginx
server {
    location / {
        if ($http_user_agent ~* "MSIE|Trident") {
            return 403;
        }
        proxy_pass http://backend;
    }
}
```

地区限制通常需要 GeoIP 模块和数据库：

```nginx
http {
    geoip_country /usr/share/GeoIP/GeoIP.dat;
    map $geoip_country_code $allowed_country {
        default 0;
        CN 1;
    }

    server {
        location / {
            if ($allowed_country = 0) {
                return 403;
            }
            proxy_pass http://backend;
        }
    }
}
```

## 19、如何实现灰度发布和跨域？

灰度发布可以按权重分流：

```nginx
upstream backend {
    server 192.168.1.10:8080 weight=95;
    server 192.168.1.20:8080 weight=5;
}

server {
    location / {
        proxy_pass http://backend;
    }
}
```

也可以按 IP、Cookie、Header 或 Lua/OpenResty 做更精细的灰度。

CORS 示例：

```nginx
location /api/ {
    if ($request_method = OPTIONS) {
        add_header Access-Control-Allow-Origin "*" always;
        add_header Access-Control-Allow-Methods "GET,POST,PUT,DELETE,OPTIONS" always;
        add_header Access-Control-Allow-Headers "Authorization,Content-Type" always;
        add_header Content-Length 0;
        return 204;
    }

    add_header Access-Control-Allow-Origin "*" always;
    proxy_pass http://backend;
}
```

生产环境应根据业务白名单设置具体域名，不建议对高权限接口直接使用 `*`。

## 20、Nginx 后端健康检查如何实现？

常见方式：

- Nginx upstream 的被动健康检查：使用 `max_fails`、`fail_timeout`。
- 第三方 `nginx_upstream_check_module`：主动探测后端接口。
- 在业务应用中提供健康检查接口，由负载均衡器主动探测。
- 商业或云负载均衡使用独立健康检查。

```nginx
upstream backend {
    server 192.168.1.10:8080 max_fails=3 fail_timeout=30s;
    server 192.168.1.11:8080 max_fails=3 fail_timeout=30s;
}
```

被动检查只在请求失败后统计状态，主动检查可以在故障发生后更快发现节点异常。

## 21、502 和 504 错误如何排查？

| 状态码 | 含义 | 常见原因 |
| --- | --- | --- |
| 502 | 后端无有效响应 | 后端进程崩溃、拒绝连接、网络不通、防火墙拦截 |
| 504 | 等待上端响应超时 | 后端处理慢、数据库慢、连接池耗尽、代理超时配置不合理 |

排查命令：

```bash
tail -f /var/log/nginx/error.log
ss -lntp
curl -v http://127.0.0.1:8080/health
ss -ant | grep 8080
top
free -h
df -h
```

排查顺序：

1. 查看 Nginx 错误日志。
2. 确认后端进程、端口和监听地址。
3. 测试 Nginx 到后端的网络连通性。
4. 检查后端日志、资源使用率和数据库。
5. 检查代理超时和重试配置。
6. 恢复后端或调整流量，确认 502/504 是否消失。

504 的代理超时可以按需设置：

```nginx
proxy_connect_timeout 10s;
proxy_send_timeout 60s;
proxy_read_timeout 60s;
```

只增加超时不能解决后端性能问题，还应排查慢查询和线程池。

## 22、Nginx 如何实现零停机热升级？

以编译安装为例：

```bash
# 备份旧二进制
cp /usr/local/nginx/sbin/nginx /usr/local/nginx/sbin/nginx.old

# 编译新版本，但不要直接 make install
cd /usr/src/nginx-1.25.0
./configure --prefix=/usr/local/nginx --with-http_ssl_module
make

# 验证新二进制
cp objs/nginx /usr/local/nginx/sbin/nginx
/usr/local/nginx/sbin/nginx -t

# 启动新 Master
kill -USR2 $(cat /usr/local/nginx/logs/nginx.pid)

# 优雅关闭旧 Worker
kill -WINCH $(cat /usr/local/nginx/logs/nginx.pid.oldbin)

# 确认正常后关闭旧 Master
kill -QUIT $(cat /usr/local/nginx/logs/nginx.pid.oldbin)
```

回滚时可以重启旧 Master/Worker，并关闭新 Master：

```bash
kill -HUP $(cat /usr/local/nginx/logs/nginx.pid.oldbin)
kill -QUIT $(cat /usr/local/nginx/logs/nginx.pid)
```

热升级前应备份配置和证书，并先验证新版本。

## 23、Nginx、LVS 和 HAProxy 有什么区别？

| 特性 | LVS | Nginx | HAProxy |
| --- | --- | --- | --- |
| 工作层级 | 四层 | 四层或七层 | 四层或七层 |
| 性能 | 内核态，适合超大流量入口 | 高性能，具备 Web 能力 | 高性能，专业负载均衡 |
| 主要功能 | 纯负载均衡 | 代理、静态服务、缓存、负载均衡 | TCP/HTTP 负载均衡和健康检查 |
| 健康检查 | 简单 | 被动为主，主动需扩展 | 非常完善 |
| SSL | 不负责 SSL 终结 | 支持 | 支持 |
| 典型场景 | 大规模流量入口 | Web、API 网关、静态站点 | TCP/HTTP 数据平面 |

## 24、Nginx 如何实现性能优化？

配置示例：

```nginx
worker_processes auto;
worker_rlimit_nofile 65535;

events {
    use epoll;
    worker_connections 65535;
    multi_accept on;
}

http {
    sendfile on;
    tcp_nopush on;
    tcp_nodelay on;

    keepalive_timeout 65;

    gzip on;
    gzip_comp_level 2;
    gzip_min_length 1k;
    gzip_types text/plain text/css application/javascript application/json;
    gzip_vary on;

    open_file_cache max=1000 inactive=20s;
    open_file_cache_valid 30s;
    open_file_cache_min_uses 2;
}
```

系统层可调整：

```bash
fs.file-max = 65535
net.core.somaxconn = 65535
net.ipv4.tcp_fin_timeout = 30
net.ipv4.tcp_tw_reuse = 1
```

优化方向包括文件句柄、全连接队列、TCP 参数、零拷贝、长连接、压缩、静态缓存、CDN 和后端缓存。

## 25、什么是惊群效应？Nginx 如何缓解？

惊群效应是多个进程或线程同时等待同一事件，事件发生时全部被唤醒，但只有少数能成功处理，其余重新等待，造成资源浪费。

传统多 Worker 同时监听端口时可能产生此问题。可以使用 `SO_REUSEPORT`：

```nginx
server {
    listen 80 reuseport;
}
```

现代 Linux 内核也提供更好的 epoll 和连接分发机制。高并发场景应结合实际内核版本和负载进行验证。

## 26、Nginx 如何配置日志切割和压缩？

通常使用 `logrotate`：

```text
/var/log/nginx/*.log {
    daily
    rotate 30
    missingok
    compress
    delaycompress
    notifempty
    sharedscripts
    postrotate
        [ -s /run/nginx.pid ] && kill -USR1 $(cat /run/nginx.pid)
    endscript
}
```

`USR1` 会通知 Nginx 重新打开日志文件。

开启 gzip 压缩：

```nginx
http {
    gzip on;
    gzip_min_length 1k;
    gzip_comp_level 2;
    gzip_types text/plain text/css application/javascript application/json;
    gzip_vary on;
}
```

压缩可节省带宽，但会增加 CPU 开销，应根据文件类型和业务流量决定压缩级别。

## 27、Nginx 常见状态码有哪些？

常用状态码：

| 分类 | 状态码 | 含义 |
| --- | --- | --- |
| 2xx | 200、201、204、206 | 成功、已创建、无内容、部分内容 |
| 3xx | 301、302、304、307、308 | 永久或临时重定向、缓存未修改 |
| 4xx | 400、401、403、404、405、413、429 | 请求错误、未授权、禁止、不存在、方法不允许、请求过大、限流 |
| 5xx | 500、502、503、504 | 服务端错误、网关错误、服务不可用、网关超时 |

Nginx 特有状态码包括：

- `444`：关闭连接且不返回响应。
- `494`：请求头过大。
- `497`：HTTP 请求发送到 HTTPS 端口。
- `499`：客户端主动关闭请求。

排查状态码时应结合 `error_log`、access log、上游日志和超时参数。

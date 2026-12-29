---
title: 网络常见面试题
icon: circle-info
order: 1
category:
  - 面试题
tag:
  - 网络常见面试题
  - 运维
date: 2026-02-07
isOriginal: true
pageview: true
article: false
breadcrumb: false
comment: true
---

## 1、TCP 的三次握手和四次挥手过程是什么？

三次握手用于建立连接：

1. 客户端发送 `SYN`，进入 `SYN_SENT`。
2. 服务端返回 `SYN + ACK`，进入 `SYN_RECEIVED`。
3. 客户端发送 `ACK`，双方进入 `ESTABLISHED`。

四次挥手用于断开连接，因为 TCP 是全双工协议：

1. 主动关闭方发送 `FIN`，进入 `FIN_WAIT_1`。
2. 被动关闭方返回 `ACK`，进入 `CLOSE_WAIT`。
3. 被动关闭方发送 `FIN`，进入 `LAST_ACK`。
4. 主动关闭方返回 `ACK`，进入 `TIME_WAIT`，对端进入 `CLOSED`。



![TCP连接建立与断开流程图](https://gcore.jsdelivr.net/gh/liuchenyang0703/blog-images@main/images/20261229165127080.png)



常见状态还包括：

- `LISTEN`：等待连接请求。
- `SYN_SENT`：已发送连接请求，等待确认。
- `SYN_RECEIVED`：已收到连接请求并发送确认。
- `ESTABLISHED`：连接正常传输数据。
- `FIN_WAIT_1`、`FIN_WAIT_2`：主动关闭中的等待状态。
- `CLOSE_WAIT`：等待本地应用关闭连接。
- `CLOSING`：双方同时关闭时的状态。
- `LAST_ACK`：等待最后一个确认。
- `TIME_WAIT`：等待足够时间，确保最后 ACK 被接收并避免旧报文干扰新连接。
- `CLOSED`：连接不存在或已关闭。

## 2、为什么 TCP 使用三次握手而不是两次？

三次握手可以：

- 同步双方的初始序列号。
- 确认客户端和服务端的发送、接收能力。
- 防止历史重复连接初始化造成混乱。

两次握手无法可靠确认客户端是否收到服务端的初始序列号确认，旧的延迟连接请求可能被误认为新连接。

## 3、TCP 和 UDP 有什么区别？

| 特性 | TCP | UDP |
| --- | --- | --- |
| 连接性 | 面向连接 | 无连接 |
| 可靠性 | 确认、重传、排序 | 不保证可靠性，不保证顺序 |
| 效率 | 相对较低，头部至少 20 字节 | 相对较高，头部 8 字节 |
| 适用场景 | HTTP、HTTPS、SSH、FTP | DNS、音视频、游戏、VoIP |
| 服务状态 | 使用序号维护连接状态 | 无连接状态 |

应用层也可以在 UDP 上实现可靠传输。

## 4、OSI 七层模型和 TCP/IP 模型分别有哪些？

| OSI 七层 | TCP/IP 四层 | 常见协议或设备 |
| --- | --- | --- |
| 应用层 | 应用层 | HTTP、FTP、SSH、DNS |
| 表示层 | 应用层 | SSL/TLS、编码转换 |
| 会话层 | 应用层 | 会话管理、RPC |
| 传输层 | 传输层 | TCP、UDP |
| 网络层 | 网络层 | IP、ICMP、ARP、路由器 |
| 数据链路层 | 网络接口层 | Ethernet、MAC、交换机 |
| 物理层 | 网络接口层 | 网线、光纤、网卡 |

## 5、简述路由器转发数据包的过程？

路由器收到数据包后：

1. 解封装到网络层，读取目的 IP。
2. 查询路由表并通过最长前缀匹配确定下一跳和出接口。
3. 递减 TTL；TTL 为零时丢弃并可能发送 ICMP 超时报文。
4. 根据下一跳地址查询 ARP 或邻居表，重新封装数据链路层头部。
5. 从出接口转发数据包。

路由表通常包含目的网络、掩码、协议、优先级、度量值、下一跳和出接口。

## 6、如何查看和管理 Linux 路由表？

查看路由：

```bash
ip route show
ip route get 8.8.8.8
route -n
```

临时添加和删除路由：

```bash
ip route add 192.168.100.0/24 via 192.168.1.1
ip route del 192.168.100.0/24
```

`ip route` 来自 `iproute2`，功能更丰富；`route -n` 来自传统的 `net-tools` 包，适合兼容旧系统。

常见网络设备查看路由的命令：

| 平台 | 查看路由表 | 查看指定协议路由 |
| --- | --- | --- |
| Linux | `ip route` | `ip route show proto ospf` |
| 华为/H3C | `dis ip rout` | `dis ip rout protocol ospf` |
| 思科 | `show ip route` | `show ip route ospf` |
| Windows | `route print` | `route print` 配合过滤 |

## 7、Linux 常见网络配置文件有哪些？

```text
/etc/sysconfig/network-scripts/ifcfg-eth0  # CentOS/RHEL传统配置
/etc/NetworkManager/system-connections/     # NetworkManager连接配置
/etc/systemd/network/                       # systemd-networkd配置
/etc/resolv.conf                            # DNS服务器配置
/etc/hosts                                  # 本地主机名解析
/etc/nsswitch.conf                          # 名称解析顺序
```

自定义本地域名解析可以编辑 `/etc/hosts`。

在 Linux 系统中，一个 IP 可以对应多个域名；多个 IP 也可以对应一个域名，但 `/etc/hosts` 的多行或多地址解析应区分系统和解析工具的行为。

## 8、Linux 常用网络管理命令有哪些？

```bash
ip addr show          # 查看IP地址
ip link show          # 查看网卡状态
ethtool eth0          # 查看网卡硬件和连接信息
ip route show         # 查看路由表
ss -tuln              # 查看监听端口
ss -s                 # 查看连接状态统计
netstat -tuln         # 查看网络连接（传统工具）
ping -c 4 8.8.8.8     # 连通性测试
traceroute 8.8.8.8    # 路由跟踪
mtr 8.8.8.8           # 综合网络诊断
```

判断网卡是否连接交换机可以使用：

```bash
ethtool eth0
mii-tool eth0
```

## 9、`ss` 与 `netstat` 有什么区别？

- `ss` 直接读取内核 socket 信息，速度更快，支持更丰富的过滤和 TCP 状态。
- `netstat` 来自传统 `net-tools`，读取的数据和接口相对有限。

常用示例：

```bash
ss -s
ss -tp | grep nginx
ss -lntp
ss -tan state time-wait | wc -l
netstat -tuln
```

## 10、DNS 解析过程是什么？

以访问 `www.example.com` 为例：

1. 浏览器查询自身缓存。
2. 查询操作系统 DNS 缓存。
3. 查询 `/etc/hosts` 等本地解析配置。
4. 向配置的 DNS 服务器发起递归或迭代查询。
5. DNS 服务器根据缓存或权威 DNS 返回记录。
6. 客户端使用返回的 IP 建立连接。

排查命令：

```bash
getent hosts example.com
nslookup example.com
host example.com
dig example.com
dig +trace example.com
```

## 11、HTTP 和 HTTPS 有什么区别？常见状态码有哪些？

HTTP 是明文协议，HTTPS 在 HTTP 上使用 TLS 加密。

- HTTP 默认端口为 80。
- HTTPS 默认端口为 443。
- HTTPS 提供加密、服务端身份认证和完整性校验。

常见状态码：

| 状态码 | 含义 |
| --- | --- |
| 200 | 请求成功 |
| 301 | 永久重定向 |
| 302 | 临时重定向 |
| 400 | 请求错误 |
| 401 | 未认证 |
| 403 | 禁止访问 |
| 404 | 资源不存在 |
| 500 | 服务端内部错误 |
| 502 | 网关或代理无法获取上游响应 |
| 503 | 服务暂时不可用 |
| 504 | 网关等待上游超时 |

## 12、服务器网络不通时如何排查？

按照物理层到应用层逐步排查：

```bash
ip addr show                 # 检查本机IP
ip link show                 # 检查网卡状态
ip route                     # 检查路由
ping 网关IP                  # 检查网关
ping 目标IP                  # 检查目标连通性
traceroute 目标IP            # 检查路由路径
mtr 目标IP                   # 综合诊断
getent hosts example.com     # 检查DNS解析
nc -zv 目标IP 端口           # 检查端口
curl -v http://目标地址      # 检查HTTP链路
```

还需要检查防火墙、安全组、路由策略、网络设备、MTU 和应用监听状态。

## 13、`ping` 不通一定代表网络不通吗？

不一定。`ping` 使用 ICMP，可能被防火墙、ACL 或路由策略禁止。

可以进一步检查：

```bash
nc -zv 目标IP 端口
curl -v http://目标IP
traceroute 目标IP
mtr 目标IP
```

如果 ping 不通但业务端口正常，不能直接判定业务链路异常。

## 14、如何使用 `tcpdump` 抓包？

```bash
tcpdump -i eth0
tcpdump -i eth0 port 80
tcpdump -i eth0 host 192.168.1.10
tcpdump -i eth0 port 80 -w capture.pcap
tcpdump -r capture.pcap
tcpdump -i any host 1.2.3.4
```

生产环境中应限制抓包范围和时长，避免占用磁盘和影响性能。抓包文件可使用 Wireshark 分析。

## 15、如何判断服务器端口是否开放？

服务器端查看监听端口：

```bash
ss -lntp
ss -lntp | grep ':8080'
```

客户端测试连接：

```bash
nc -zv 192.168.1.10 8080
telnet 192.168.1.10 8080
curl -v http://192.168.1.10:8080
```

端口不通时，需要检查服务监听地址、进程、防火墙、安全组和网络策略。

## 16、`iptables` 和 `firewalld` 有什么区别？

`iptables` 是 Linux 的包过滤规则工具，直接管理规则表和链。

`firewalld` 是动态防火墙管理服务，提供区域、服务和端口抽象，并支持运行时和永久配置。

常用命令：

```bash
systemctl status firewalld
firewall-cmd --list-all
firewall-cmd --add-port=8080/tcp --permanent
firewall-cmd --reload

iptables -L -n -v
iptables -t nat -L -n
```

不同发行版中，firewalld 可能使用 nftables 或 iptables 后端，不应把它们简单理解为互斥工具。

## 17、Linux 如何限制 SSH 远程登录？

编辑：

```bash
vim /etc/ssh/sshd_config
```

常见配置：

```text
PermitRootLogin no
PasswordAuthentication no
PubkeyAuthentication yes
AllowUsers admin
```

检查并重载配置：

```bash
sshd -t
systemctl reload sshd
```

修改前应确保普通管理员账号和密钥可用，并保留当前 SSH 会话，避免误操作导致无法登录。

## 18、如何防止 SSH 暴力破解？

- 禁止 root 直接登录。
- 优先使用 SSH 密钥认证。
- 禁用弱密码和空密码。
- 使用 `AllowUsers`、`AllowGroups` 限制账号。
- 限制允许登录的 IP 或使用安全组。
- 使用 Fail2ban 等工具限制异常登录。
- 定期审计登录日志。

修改默认端口只能减少自动扫描，不能替代身份认证和访问控制。

## 19、如何查看服务器是否存在异常登录？

```bash
last
lastb
who
w
journalctl -u sshd
```

Ubuntu 可以查看：

```bash
grep "Failed password" /var/log/auth.log
```

发现异常 IP 时，应结合时间、账号、来源、登录成功状态和主机操作记录进一步调查。

## 20、如何排查服务器是否被植入恶意程序？

检查异常进程：

```bash
ps aux --sort=-%cpu | head
ps aux --sort=-%mem | head
```

检查网络连接：

```bash
ss -antp
ss -anup
```

检查定时任务：

```bash
crontab -l
ls -la /etc/cron*
```

检查登录记录和启动项：

```bash
last
lastb
systemctl list-unit-files --state=enabled
```

发现可疑程序后，应保存进程、日志、文件和网络连接证据，隔离受影响主机，并轮换凭据和密钥，不要未经分析直接删除。

## 21、如何配置 Linux 用户权限和 sudo 权限？

创建用户和用户组：

```bash
useradd -m devops
passwd devops
groupadd ops
usermod -aG ops devops
```

设置文件权限：

```bash
chmod 750 /data
chown -R devops:ops /data
```

使用 `visudo` 配置受限权限：

```text
devops ALL=(ALL) /usr/bin/systemctl, /usr/bin/journalctl
```

优先授予最小必要权限，不应直接授予全部 root 权限。

## 22、实时和历史网卡流量如何查看？

实时查看：

```bash
iftop
nload
sar -n DEV 1 10
watch -n 1 'cat /proc/net/dev'
```

查看历史流量：

```bash
sar -n DEV -f /var/log/sa/sa22
```

历史流量需要先安装并启用 `sysstat`，并确认对应日期的 `sa` 日志已保留。

## 23、网站访问突然变慢时如何排查？

从系统负载、资源使用和网卡流量入手：

```bash
w
uptime
top
free -h
df -h
sar -n DEV 1 10
```

重点判断：

- CPU 使用率是否过高。
- 内存是否不足或频繁交换。
- 磁盘 IO 是否成为瓶颈。
- 网卡是否带宽不足或流量异常。
- 是否存在异常进程、攻击流量或连接数暴涨。
- DNS、下游数据库和后端服务是否变慢。

确认原因后再采取限流、扩容、进程处理或防火墙策略等措施。

## 24、大量 `TIME_WAIT` 如何处理？

查看数量：

```bash
ss -tan state time-wait | wc -l
ss -tan | awk 'NR>1 {print $1}' | sort | uniq -c
```

常见优化：

```ini
net.ipv4.tcp_tw_reuse = 1
net.ipv4.tcp_fin_timeout = 30
net.ipv4.tcp_max_tw_buckets = 5000
```

不要使用已废弃的 `tcp_tw_recycle`。应优先分析连接短连接比例、端口耗尽和应用是否主动关闭连接。

## 25、如何支撑高并发 Web 服务？

- 调整文件句柄限制和 `fs.file-max`。
- 调大工作进程、线程池和连接队列。
- 使用网卡多队列及 RSS、RPS 等技术。
- 使用 `SO_REUSEPORT` 支持多进程监听。
- 使用连接池、缓存、负载均衡和限流。
- 对极端场景评估 DPDK 等内核旁路方案。

高并发优化应结合压测和监控，不能只依靠调整单个内核参数。

## 26、网络中的两台服务器单向 ping 不通如何排查？

例如 A 能 ping 通 B，但 B 不能 ping 通 A，应检查：

- B 的 ICMP `INPUT` 或对应安全组策略。
- A 的 ICMP `OUTPUT` 策略。
- 中间设备的 ACL。
- B 到 A 的路由和反向路由。
- 网关、NAT 和主机防火墙配置。
- 两台主机的源地址和目的地址是否符合策略。

## 27、`CLOSE_WAIT` 大量出现可能是什么原因？

`CLOSE_WAIT` 表示远端已经发送 `FIN`，本地应用尚未完成关闭。

常见原因：

- 应用收到 FIN 后未调用 `close()`。
- 应用阻塞在业务逻辑，未及时处理网络异常。
- 连接处理逻辑存在资源泄漏或退出异常。

排查：

```bash
ss -tan state close-wait
ss -tanp state close-wait
lsof -p PID
```

应修复应用连接关闭逻辑，而不是直接通过内核参数清除症状。

## 28、如何排查网络丢包和连接超时？

检查配置和路由：

```bash
getent hosts example.com
ip route
ip addr
ss -s
nc -vz 目标IP 端口
```

检查链路：

```bash
mtr 目标IP
traceroute 目标IP
ip -s link
ethtool -S eth0
tcpdump -i eth0 host 目标IP
```

重点分析 SYN、重传、RST、ICMP 错误、网卡丢包计数和应用日志。还应检查防火墙、安全组、MTU、conntrack 和服务监听状态。

注意：ICMP 被限速或过滤时，`traceroute`、`mtr` 和 `ping` 的结果不能直接等同于业务丢包。

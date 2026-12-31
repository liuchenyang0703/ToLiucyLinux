---
title: 服务器安全、漏洞扫描常见面试题
icon: circle-info
order: 1
category:
  - 面试题
tag:
  - 服务器安全、漏洞扫描常见面试题
  - 运维
date: 2026-12-31
isOriginal: true
pageview: true
article: false
breadcrumb: false
comment: true
---

### 1. firewalld 如何配置端口规则？

查看区域 `firewall-cmd --get-active-zones`；添加端口
`firewall-cmd --permanent --add-port=8080/tcp` 后
`firewall-cmd --reload`。可用 rich rule 限制来源 IP。变更前确认 SSH
管理通道，之后用 `--list-all` 验证。

### 2. SSH 如何安全加固？

优先密钥认证，关闭 root 远程密码登录前先确认 sudo
账号可用；限制允许用户/组，关闭不需要的认证方式，及时更新
OpenSSH，防火墙限制来源并启用日志审计。修改前
`sshd -t`，保留现有会话并验证新会话。

### 3. auditd 工作原理是什么？

Linux Audit 子系统产生审计事件，auditd
接收并写入日志。规则可监控系统调用、文件访问、权限变更和用户行为。用
auditctl 或 `/etc/audit/rules.d/` 配置，`ausearch`、`aureport`
查询。规则应聚焦关键行为并保护日志。

### 4. 如何排查 Linux 异常进程？

查看进程树、用户、启动时间、命令行、可执行文件、打开文件和网络连接：ps、pstree、`/proc/PID/exe`、lsof、ss。关联
systemd、cron、登录记录、auditd。先隔离风险并保全证据，再按应急流程处置。

### 5. 如何使用 Trivy 扫描镜像漏洞？

执行
`trivy image 镜像:标签`，按严重级别筛选。结果包含漏洞包、CVE、级别和修复版本。可在
CI 集成扫描并设置阻断策略，结合 SBOM、基础镜像更新和依赖升级治理。

### 6. OpenVAS 和 Trivy 有什么区别？

Trivy 侧重镜像、文件系统、代码仓库、配置和 SBOM；OpenVAS/Greenbone
更偏网络资产和主机服务漏洞评估。两者互补。扫描前需授权并控制范围和速率。

### 7. 如何排查服务器异常外联？

用 `ss -antp`、`lsof -i` 查看连接和进程，结合
tcpdump、DNS、防火墙和流量日志识别目的地址。核对进程路径、哈希、启动项、计划任务和登录记录。按应急预案隔离并保全证据。

### 8. TongWeb 和 Tomcat 有什么区别？

Tomcat 是开源 Java Servlet 容器；TongWeb
是东方通国产应用服务器/中间件，面向企业应用和国产化适配。规范支持、集群能力和管理功能需按产品版本确认。部署关注
JDK、应用规范、数据源、JVM、日志和授权。

### 9. 如何排查 Java 应用启动失败？

检查启动命令、退出码和日志；核对
JDK、JAR/WAR、配置、端口、权限、环境变量、依赖服务和数据库。可用
jcmd、jstack、jmap 分析。重点关注 ClassNotFound、NoSuchMethod、Bean
初始化、证书和连接错误。

### 10. 如何排查 Java 应用 OOM？

区分 JVM heap、Metaspace、Direct Buffer、线程创建失败和容器
OOMKilled。查看应用日志、GC 日志、Pod describe 和内核 OOM 日志。用 heap
dump、jcmd/jmap 分析对象，检查堆、线程、缓存和连接池。不能只增加
Xmx，还要核对容器 limit 与 JVM 总内存组成。
---
title: 我的简历生成的面试题
icon: prometheus
order: 1
category:
  - 面试题
tag:
  - 我的简历生成的面试题
  - 运维
date: 2026-12-31
isOriginal: true
pageview: true
article: false
breadcrumb: false
comment: true
---

### 1. 管理 40 余台服务器，如何统一管理？

建立资产清单，按业务、环境和角色分组，统一命名、账号、密钥、时间同步、系统基线和监控模板。通过
Ansible 批量部署 Agent、分发配置和巡检；Zabbix/Prometheus
监控，日志平台集中检索。变更保留审计和回滚记录。

### 2. 发布从 60 分钟缩短到 10 分钟，具体怎么实现？

结合真实流程说明：Jenkins 统一入口；Maven 自动构建和归档；Shell
识别版本与变更清单；Ansible
批量分发；单节点验证后分批发布；接口检查和进程状态确认结果；失败恢复上一版本。说明统计口径和适用规模，不要只说"自动化所以变快"。

### 3. GitOps 交付体系如何设计？

源码仓库由 CI 构建镜像并推送 Harbor；部署配置仓库保存 Kubernetes
声明式资源；ArgoCD 连接 Git 并持续比较状态；ApplicationSet 按目录生成
Application；Auto-Sync 部署，Self-Heal 修复漂移，Prune
清理资源。补充审批、RBAC、密钥和回滚设计。

### 4. ApplicationSet 自动发现应用流程是什么？

约定每个应用独立目录，Git Directory Generator
扫描匹配目录，将路径参数传给 Application 模板生成
Application。新增目录后刷新并生成新 Application。通过 include/exclude
和目标集群白名单控制范围。

### 5. 人工 kubectl 修改 Deployment，ArgoCD 怎么处理？

ArgoCD 检测实际状态与 Git 期望状态不一致，显示 OutOfSync。启用自动同步和
Self-Heal 后会恢复 Git 声明状态；否则等待人工同步。正式变更应提交 Git。

### 6. 开启 Prune 后删除 Git 目录会怎样？

若目录资源由 Application 管理且启用
Prune，同步时可能删除集群中对应资源。必须审查 diff，尤其保护
PVC、数据库等有状态资源。

### 7. GitLab 暂时不可用，已部署业务会停止吗？

通常不会。已运行的 Pod 继续运行，ArgoCD
暂时无法获取新配置或同步变更。GitLab
故障影响后续交付，不应成为业务运行时依赖。

### 8. ArgoCD 如何处理 Secret？

不要把明文 Secret 提交普通 Git。可用 Sealed Secrets、External
Secrets、Vault 或 KMS；限制仓库和 RBAC 权限，启用 etcd 加密并保护备份。

### 9. 新版本上线异常如何回滚？

停止继续发布并控制流量；GitOps 环境优先 revert 配置仓库变更，让 ArgoCD
同步上一镜像和配置；验证
Pod、接口和指标恢复。数据库变更需单独考虑兼容和恢复。

### 10. Jenkins 构建失败和部署失败如何区分？

构建失败发生在检出、依赖、编译、测试、打包或镜像构建；部署失败发生在制品分发、远程执行、服务启动、资源创建或健康检查。流水线拆分阶段并分别归档日志和制品。

### 11. JAR 发布成功但接口验证失败如何回滚？

先摘除实例流量并保留日志；恢复上一版本 JAR
和配置，重启并等待健康检查；验证接口、数据库和指标恢复后再恢复流量。若根因是依赖或数据变更，不能只替换
JAR。

### 12. Prometheus Target DOWN 如何排查？

在 Targets 查看错误类型；从 Prometheus Pod 测 DNS、网络和端口；检查
Exporter、Service/EndpointSlice、标签、端口、NetworkPolicy 和
relabel；TLS/认证错误则检查证书和 scrape_config。

### 13. Alertmanager 收到告警但邮件发送失败如何排查？

看 Alertmanager 日志和 receiver 路由；检查 SMTP
地址、端口、账号、授权码、TLS、发件人和收件人；从 Pod 内测试
DNS/网络。确认服务商是否要求授权码、是否限流，告警是否被静默或抑制。

### 14. 宿主机 GPU 正常但容器无法识别如何定位？

检查宿主机驱动和 nvidia-smi；再检查 Toolkit、Docker/containerd
runtime、GPU 参数、设备节点和驱动库注入；Kubernetes 检查 device
plugin、可分配资源和 Pod limits；最后核对 CUDA/驱动兼容性。

### 15. 500 家客户私有化部署，如何讲一个复杂故障案例？

选真实案例，按"环境差异---现象---影响---排查---根因---解决---验证---沉淀"组织。交代架构、OS、内核、运行时和软件版本；说明如何结合日志、进程、网络、依赖和资源指标定位；最后讲修复和标准化沉淀。不要披露客户敏感信息或编造经历。

### 16. 如何设计从代码到部署的完整流程？

代码提交触发 CI；执行测试、静态检查和依赖扫描；构建镜像、生成
SBOM、漏洞扫描；推送 Harbor；更新 GitOps 仓库并 MR 审核；ArgoCD
部署；通过探针、冒烟和监控验证；失败回滚配置和镜像。全流程要有审计、权限隔离和密钥管理。

### 1. 生产服务器无法访问但监控显示正常，如何排查？

确认监控数据是否新鲜；从客户端、网络链路、DNS、负载均衡、安全组、防火墙、主机路由和服务监听逐层检查。用
mtr、tcpdump、ss 和应用日志判断请求中断位置，也检查监控采集链路本身。

### 2. Kubernetes 所有 Pod 无法访问外网，如何定位？

区分所有节点还是单节点、所有 Pod 还是部分
namespace。检查节点外网、路由、DNS、NAT、iptables/eBPF、CNI、NetworkPolicy、网关和防火墙。Pod
内 nslookup/curl 与节点抓包对比，定位 CNI、SNAT 或策略问题。

### 3. etcd 节点故障如何恢复？

先确认
quorum。仍有多数派时按官方流程移除故障成员并加入新成员，避免同时操作多个成员；失去
quorum
时按快照灾难恢复流程重建。恢复前备份数据和日志，恢复后验证成员、健康和
API。不要随意删除数据目录。

### 4. kube-apiserver 无法启动如何排查？

检查 systemd、journal、退出码、启动参数、证书和权限；检查 etcd
endpoint、证书和网络；确认 6443
端口无冲突、磁盘和内存充足。若二进制自身崩溃，核对版本、架构、动态库和文件完整性。

### 5. containerd 正常但 Kubernetes 无法创建 Pod 怎么办？

检查 kubelet 日志和 CRI endpoint；用
`crictl info`、`crictl pods`、`crictl images` 验证 CRI；确认 CRI
插件启用、socket 路径一致、CNI
配置和二进制存在；检查镜像、snapshotter、磁盘和权限。

### 6. 节点磁盘 I/O 持续 100% 如何定位？

用 `iostat -xz 1` 看延迟和队列，`iotop -oPa`、`pidstat -d 1`
找进程。结合打开文件、容器
ID、日志、数据库慢查询定位。处理前评估业务影响，不直接杀进程。

### 7. 接口响应从 100ms 增加到 5s 如何排查？

确认影响范围和时间，查看延迟分位数、错误率和吞吐；用 trace ID
拆分网关、应用、数据库、缓存和外部依赖耗时。检查
CPU、GC、线程池、连接池、慢 SQL、锁和网络重传，再根据证据优化。

### 8. 大量 502、504 如何定位？

502 通常是网关从上游获得无效响应或连接失败；504
通常是上游等待超时。检查网关日志、上游健康、连接和超时配置，再查应用进程、线程池、依赖、数据库和网络。不要只调大超时掩盖后端问题。

### 9. 应用无报错但 CPU 持续升高如何分析？

确认进程和线程级 CPU，区分用户态和内核态。Java 用 top -H、jstack
多次采样分析忙循环、锁竞争和 GC；原生程序可用
perf/strace。结合请求量、任务和版本变更定位。

### 10. 如何设计生产故障应急流程？

建立告警分级、值班责任和升级链路。故障发生先确认影响和优先级、止损，再分层定位；记录时间、执行人和结果。恢复后验证业务、观察监控并复盘根因、影响、处置和改进责任。

### 11. 从零搭建 Kubernetes 生产集群如何设计？

明确规模、可用性、网络、存储和合规需求；设计多控制平面、etcd、负载均衡、节点池、CNI、CSI、Ingress、镜像仓库和证书。制定
RBAC、NetworkPolicy、资源配额、备份、监控、日志和升级方案，先测试再上线。

### 12. 如何设计完整监控告警体系？

按基础设施、容器平台、应用和业务指标分层。Zabbix
负责传统主机和服务，Prometheus 负责 Kubernetes、Exporter
和业务指标，Grafana 展示，Alertmanager/Zabbix Action
路由告警。监控平台自身也要被监控并定期验证通知。

### 13. 如何设计自动化发布平台？

CI 负责检出、测试、构建和扫描；制品进入可信仓库；CD 通过 Ansible 或
GitOps
部署。支持环境隔离、审批、分批/灰度、健康检查、自动回滚和审计。发布前核对目标、版本和备份。

### 14. 如何设计多环境 GitOps？

使用 Kustomize overlays 或 Helm values
分离公共配置和环境差异；每个环境使用独立 Application/Project、namespace
或集群、权限和凭据。生产通过保护分支和审批，镜像使用 digest 或不可变
tag。

### 15. 200 台服务器如何统一管理？

建立 CMDB
和资产清单，按业务、环境、地域和角色分组；统一系统基线、账号、密钥和安全策略。用
Ansible 批量配置，Zabbix/Prometheus
监控，日志集中检索；变更走工单和版本控制，分批执行并审计。

### 16. 如何设计日志集中采集、检索和告警？

应用输出结构化日志到 stdout/标准文件；节点 Agent 采集并补充 Kubernetes
metadata，解析后写入 Elasticsearch；Kibana 查询。用 ILM 管理保留期，配置
RBAC/TLS/脱敏。告警可由日志平台触发或导出 Prometheus 指标。

### 17. 如何设计业务高可用架构？

多实例、负载均衡、跨节点/可用区调度；数据库、缓存和消息队列高可用；健康检查、故障摘除、限流熔断；备份和异地容灾。明确
RTO/RPO 并定期演练。多个副本不等于完整高可用。

### 18. 如何设计备份与恢复方案？

分类系统配置、制品、数据库、业务数据和密钥，明确
RPO/RTO。备份加密并放在独立故障域，设置保留策略、完整性校验和访问控制。定期恢复演练，验证数据一致性和业务功能。
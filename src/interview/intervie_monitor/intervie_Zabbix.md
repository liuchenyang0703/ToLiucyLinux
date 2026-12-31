---
title: Zabbix常见面试题
icon: zabbix
order: 1
category:
  - 面试题
tag:
  - Zabbix常见面试题
  - 运维
date: 2026-02-07
isOriginal: true
pageview: true
article: false
breadcrumb: false
comment: true
---

## 1、Zabbix 是什么？由哪些核心组件组成？

Zabbix 是集成式基础设施监控平台，可采集主机、网络设备、应用和服务指标，并提供趋势图、触发器、事件和告警。

- Zabbix Server：接收和处理数据、评估触发器、执行告警动作。
- Zabbix Agent：在被监控主机采集本地数据。
- Zabbix Proxy：分布式采集和暂存数据，连接远端监控网段与 Server。
- Web 前端：配置主机、模板、监控项和告警，并展示监控数据。
- Database：保存配置、历史和趋势数据。
- Java Gateway：用于 JMX 监控。

## 2、Zabbix 常见架构有哪些？Proxy 和 Node 有什么区别？

常见拓扑：

- Server 直连 Agent：适合规模较小、网络简单的环境。
- Server + Proxy + Agent：适合多机房、网络隔离或大规模环境。
- Proxy 可将采集数据暂存，网络恢复后再发送给 Server，有助于降低 Server 负载。

旧版 Zabbix 曾提供 Master-Node 架构；新版本中应优先采用 Server-Proxy 架构，具体可用能力以当前版本文档为准。

## 3、Zabbix Agent 主动模式和被动模式有什么区别？

被动模式：

1. Server 或 Proxy 连接 Agent。
2. 发送监控项请求。
3. Agent 返回当前值。

主动模式：

1. Agent 主动连接 Server 或 Proxy。
2. 获取需要采集的监控项列表。
3. Agent 定期采集并主动发送数据。

被动模式需要 Server/Proxy 能访问 Agent；主动模式适合入站连接受限的网络。常见配置包括 `Server`、`ServerActive` 和 `Hostname`。可以按网络策略混合使用。

## 4、Template、Item、Trigger 和 Action 分别是什么？

- Template：可复用的配置集合，可包含 Item、Trigger、Graph、Discovery 和宏。
- Item：定义采集什么数据、如何采集以及采集间隔。
- Trigger：根据 Item 的历史或趋势数据判断问题状态。
- Action：根据事件条件发送通知或执行操作。

模板可以关联到多个主机，统一维护监控配置；修改前应在测试主机验证影响范围。

## 5、什么是触发器表达式？如何避免告警抖动？

触发器根据监控项数据计算问题状态。新版本推荐使用表达式形式，例如：

```text
last(/Linux by Zabbix/system.cpu.load[all,avg1])>5
avg(/Linux by Zabbix/system.cpu.load[all,avg1],5m)>5
```

降低抖动的方法：

- 使用 `avg()` 等窗口函数平滑瞬时峰值。
- 通过不同的问题与恢复阈值设置滞后。
- 调整采集间隔和触发持续时间。
- 为根因告警设置依赖关系，减少连锁告警。
- 配置维护窗口和恢复通知。

表达式语法随 Zabbix 版本变化，编写时应以当前版本为准。

## 6、什么是 Zabbix Macro？有哪些类型？

Macro 是可复用的变量，常见类型：

- 内置宏：如 `{HOST.NAME}`、`{ITEM.VALUE}`、`{TRIGGER.NAME}`。
- 用户宏：如 `{$CPU.LOAD.WARN}`，可在全局、模板或主机范围配置。
- LLD 宏：如 `{#FSNAME}`、`{#IFNAME}`，由低级别发现生成。

宏可用于参数化阈值、路径、端口和告警内容。不同范围的优先级应按当前版本规则确认。

## 7、如何添加一台新主机到 Zabbix？

1. 创建或选择主机组。
2. 添加主机并填写唯一的 Host name。
3. 配置 Agent、SNMP、JMX 或 IPMI 接口。
4. 部署 Agent，设置 Server/ServerActive 和 Hostname。
5. 关联适用模板。
6. 检查 Latest data、Availability 和触发器状态。

连通性测试：

```bash
zabbix_get -s <AGENT_IP> -k agent.ping
```

## 8、如何配置自定义监控项和 UserParameter？

在 Agent 配置目录中添加 UserParameter：

```ini
UserParameter=service.status[*],/usr/local/zabbix/scripts/check_service.sh "$1"
```

脚本应使用绝对路径、固定参数校验、稳定输出和超时保护，避免拼接不可信输入。

测试并应用：

```bash
zabbix_agentd -t 'service.status[nginx]'
zabbix_get -s <AGENT_IP> -k 'service.status[nginx]'
```

随后在模板中创建对应 Item 和 Trigger。监控大量动态对象时，优先使用 LLD。

## 9、什么是 Low-Level Discovery（LLD）？

LLD 用于自动发现动态资源，例如磁盘、网卡、进程或数据库实例。

流程：

1. 定义 Discovery Rule，使用内置键或自定义脚本返回发现数据。
2. 建立 Item、Trigger 和 Graph prototypes。
3. 使用 `{#MACRO}` 将发现结果映射到原型。
4. Zabbix 按发现结果自动创建监控对象。

自定义发现数据示例：

```json
{
  "data": [
    {"{#FSNAME}": "/", "{#FSTYPE}": "ext4"},
    {"{#FSNAME}": "/data", "{#FSTYPE}": "xfs"}
  ]
}
```

应设置过滤条件和资源生命周期规则，避免发现大量无用对象。

## 10、如何实现 Zabbix 告警升级和自动化处理？

使用 Action 按事件条件、严重性、主机组和时间段选择通知对象，并设置升级步骤：

1. 问题产生时通知值班人员。
2. 问题持续未恢复时升级通知。
3. 恢复时发送恢复通知。
4. 需要自动修复时，使用受控的远程命令或外部自动化系统。

远程执行需要限制权限、命令范围和目标主机，并记录审计日志。不要让 Agent 以高权限执行任意命令。

## 11、Zabbix Agent 无法连接时如何排查？

```bash
systemctl status zabbix-agent
zabbix_agentd -t agent.ping
ss -lntp | grep 10050
```

检查：

- Agent 和 Server/Proxy 服务状态及日志。
- `Server`、`ServerActive`、`Hostname` 和主机接口地址。
- 防火墙、安全组、路由和端口 10050。
- Agent 版本、TLS/PSK 配置及主机可用性。
- SELinux 审计日志和脚本权限。

不要把关闭 SELinux 当作长期解决方案，应根据审计信息配置正确策略。

## 12、如何优化 Zabbix 性能？

- 使用 Proxy 分担跨区域和大规模采集。
- 增大非关键监控项采集间隔，减少无用 Item 和高频历史数据。
- 根据采集负载调整 Poller、Trapper、Preprocessing 等进程数。
- 监控 Cache 使用情况，按实际负载调整缓存。
- 使用 SSD，并为数据库做好索引、分区、备份和归档规划。
- 合理配置历史和趋势数据保留周期。
- 对大量动态对象优化 LLD 过滤和资源删除周期。

容量上限取决于监控项数量、采集频率、数据库、硬件和配置，不能只按主机数量估算。

## 13、如何设计 1000 台服务器的 Zabbix 监控架构？

- 按机房或网络区域部署多个 Proxy。
- 在防火墙和路由上明确 Server/Proxy 与 Agent 的通信方向。
- 对适合的网段使用主动模式。
- 将通用 OS 模板与业务模板分层维护。
- 使用自动注册或 API 批量创建主机和关联模板。
- 按采集频率、历史保留和并发预估数据库容量。
- 部署 Server、数据库和 Proxy 监控，并测试故障后的数据补传能力。

## 14、如何批量部署 Zabbix Agent？

使用 Ansible、镜像或软件仓库统一部署：

1. 固定 Agent 版本和配置模板。
2. 注入 Server/Proxy 地址、Hostname 和 TLS 参数。
3. 启动服务并配置开机启动。
4. 通过自动注册/API 加入主机组和模板。
5. 验证可用性、采集数据和告警。

凭据和 PSK 应使用加密变量或密钥管理系统保存。

## 15、Zabbix 与 Prometheus 有什么区别？

| 对比项 | Zabbix | Prometheus |
| --- | --- | --- |
| 主要定位 | 综合基础设施监控平台 | 指标型时序监控系统 |
| 配置方式 | Web UI、模板、API | YAML、服务发现、规则文件 |
| 采集方式 | Agent 主动或被动、SNMP 等 | 以 Pull 和 Exporter 为主 |
| 存储 | 通常使用关系型数据库 | 本地 TSDB，可扩展远程存储 |
| 告警 | Server 内置触发器和 Action | Alerting Rules + Alertmanager |
| 常见场景 | 主机、网络设备和传统 IT | 云原生、容器和动态服务发现 |

可以结合使用，但需避免重复采集、重复告警和职责不清。

---
title: Prometheus常见面试题
icon: prometheus
order: 1
category:
  - 面试题
tag:
  - Prometheus常见面试题
  - 运维
date: 2026-02-07
isOriginal: true
pageview: true
article: false
breadcrumb: false
comment: true
---

## 1、Prometheus 的整体架构和核心组件有哪些？

- Prometheus Server：抓取指标、存储时序数据、执行 PromQL 查询和规则。
- Exporter：将数据库、操作系统或其他系统的状态转换为 Prometheus 指标。
- Client Libraries：供应用埋点并暴露自定义指标。
- Alertmanager：对告警去重、分组、路由、静默和发送通知。
- Pushgateway：供短生命周期任务暂存推送的指标，Prometheus 再从其抓取。
- Grafana：可视化查询和仪表盘，Prometheus 本身也可独立查询和告警。

## 2、Prometheus 的 Pull 抓取机制是什么？服务发现如何工作？

Prometheus 定期通过 HTTP 访问目标的 `/metrics` 端点，将样本抓取到本地 TSDB。

目标可以通过以下方式提供：

- 静态配置。
- File SD。
- Kubernetes、Consul、DNS 等服务发现。

Kubernetes 环境常按 Pod、Service、EndpointSlice 或 Node 发现目标，再通过 relabel 选择 Namespace、标签、注解和端口。

## 3、Prometheus 的数据模型是什么？

每条时间序列由指标名和一组标签唯一标识，样本包含时间戳和值：

```text
http_requests_total{job="api",method="GET"} 123
```

标签应使用有限、稳定的维度。将用户 ID、订单号、完整 URL 或动态错误文本作为标签会造成高基数。

`__name__` 是代表指标名称的特殊标签，例如：

```promql
{__name__=~"http_.*"}
```

## 4、Prometheus 有哪些指标类型？

| 类型 | 含义 | 常见用途 |
| --- | --- | --- |
| Counter | 单调递增，进程重启时可能重置 | 请求总数、错误总数 |
| Gauge | 可增可减的瞬时值 | 内存、温度、当前连接数 |
| Histogram | 样本分桶并记录总和与数量 | 请求延迟分布 |
| Summary | 客户端计算分位数并记录总和与数量 | 延迟分位统计 |

Histogram 可在服务端聚合桶数据；Summary 的分位数通常不能跨实例直接聚合。

## 5、Counter 和 Gauge 有什么区别？`rate`、`irate`、`increase` 如何选？

- Counter 表示累计量，通常对其使用 `rate()` 或 `increase()`。
- Gauge 表示当前状态，可直接查询。
- `rate(counter[5m])`：计算窗口内平均每秒增长率，适合稳定趋势和告警。
- `irate(counter[5m])`：根据窗口最后两个样本计算瞬时速率，更敏感，可能出现尖峰。
- `increase(counter[5m])`：估算窗口内总增量。

先对每条时间序列计算 `rate`，再聚合通常更能正确处理进程重启：

```promql
sum by (job) (rate(http_requests_total[5m]))
```

## 6、什么是 Exporter？Node Exporter 和 kube-state-metrics 有何区别？

Exporter 将目标系统状态转换为 Prometheus 指标并暴露 `/metrics`。

- Node Exporter：采集 Linux 主机 CPU、内存、文件系统、磁盘 IO 和网络等指标。
- kube-state-metrics：读取 Kubernetes API，将 Pod、Deployment、Node 等对象状态转换为指标。
- 应用 Exporter：采集 MySQL、Redis 等服务指标。

Node Exporter 关注节点资源；kube-state-metrics 关注 Kubernetes 对象的期望状态和实际状态。

## 7、什么是 Pushgateway？适合什么场景？

Pushgateway 为短生命周期的批处理或定时任务临时保存指标，以便 Prometheus 后续抓取。

它不是消息队列，也不适合用来替代服务的常规 Pull 监控。需管理指标分组、清理过期数据和任务生命周期，避免遗留时间序列。

## 8、Prometheus 的本地存储和 WAL 是什么？

Prometheus 使用 TSDB 存储时间序列。新样本先写入内存 Head Block 和 WAL，之后压缩成磁盘 Block。WAL 用于进程异常后恢复尚未落入 Block 的数据。

保留时间和磁盘容量应结合采样率、序列数和查询需求规划：

```bash
--storage.tsdb.retention.time=15d
```

长期存储可使用 Remote Write 或 Thanos、VictoriaMetrics 等方案。备份时应使用支持的快照或远程存储方案，不要在运行中随意复制 TSDB 文件。

## 9、Recording Rule 和 Alerting Rule 有什么区别？

- Recording Rule：预计算 PromQL 查询并保存为新时间序列，减少重复复杂查询开销。
- Alerting Rule：当表达式持续满足条件时生成告警。
- Prometheus Operator 的 `PrometheusRule` 是用于声明这些规则的 CRD。

```yaml
groups:
  - name: app-rules
    rules:
      - record: job:http_requests:rate5m
        expr: sum by (job) (rate(http_requests_total[5m]))
      - alert: HighErrorRate
        expr: rate(http_requests_total{status=~"5.."}[5m]) > 1
        for: 10m
        labels:
          severity: warning
        annotations:
          summary: "服务错误率持续偏高"
```

规则应通过 `promtool check rules` 或 Operator 工作流验证。

## 10、Alertmanager 有什么作用？如何减少告警风暴？

Prometheus 计算告警条件，Alertmanager 负责通知管理：

- 去重相同告警。
- 按标签分组。
- 按路由发送到不同接收者。
- 抑制下游告警。
- 在维护期间静默告警。

通过 `group_by`、`group_wait`、`group_interval`、`repeat_interval` 控制通知节奏；使用 inhibit rules 避免根因故障引发大量关联告警。

## 11、Prometheus 如何实现高可用？

- 部署多个 Prometheus 副本，抓取相同目标。
- 使用 Alertmanager 集群处理通知。
- 添加 `external_labels` 区分集群、区域和副本。
- 使用 Thanos、VictoriaMetrics 等实现跨实例查询或长期存储。
- 通过快照或远程存储保护数据。

多副本抓取可能产生重复数据，下游查询层应配置去重或明确副本标签策略。

## 12、`up` 指标有什么作用？抓取失败如何排查？

Prometheus 为每个抓取目标生成 `up`：

- `up == 1`：最近一次抓取成功。
- `up == 0`：抓取失败。

排查：

1. 在 Targets 页面查看具体错误。
2. 从 Prometheus 所在网络执行 `curl http://target:port/metrics`。
3. 检查 DNS、路由、防火墙、安全组和 NetworkPolicy。
4. 检查 `metrics_path`、scheme、认证和 TLS。
5. 检查目标 Exporter 是否正常以及是否超时。
6. 查看 Prometheus 日志和服务发现结果。

服务本身正常不代表 `/metrics` 端点也能从 Prometheus 网络访问。

## 13、`scrape_interval`、`scrape_timeout` 和 `sample_limit` 如何配置？

- `scrape_interval`：两次抓取间隔。
- `scrape_timeout`：单次抓取的超时时间，不能大于抓取间隔。
- `sample_limit`：限制单目标一次抓取返回的样本数；超过限制时该次抓取失败。

需根据目标响应耗时、样本量和 Prometheus 容量设置，避免盲目提高抓取频率。

## 14、Relabeling 有什么作用？`honor_labels`、`honor_timestamps` 和 `external_labels` 呢？

- `relabel_configs`：抓取前筛选或修改目标标签，可设置地址、路径、标签和目标保留规则。
- `metric_relabel_configs`：样本入库前过滤或修改指标。
- `honor_labels`：控制抓取目标提供的标签与 Prometheus 外部标签冲突时的处理。
- `honor_timestamps`：决定是否采用目标暴露的时间戳。
- `external_labels`：为外发样本或告警附加集群、区域等来源信息。

示例：丢弃不需要的指标：

```yaml
metric_relabel_configs:
  - source_labels: [__name__]
    regex: 'go_.*'
    action: drop
```

过滤时应确认规则不会误删告警或排障所需指标。

## 15、什么是高基数问题？如何控制？

标签的每种唯一组合都会形成一条时间序列。高基数会增加内存、磁盘和查询开销，严重时导致 OOM 或服务不稳定。

常见原因：用户 ID、请求 ID、IP、完整 URL、动态错误信息等被用作标签。

处理方式：

- 设计有限、可聚合的标签集合。
- 在 Exporter 或应用埋点阶段避免动态标签。
- 用 `metric_relabel_configs` 丢弃不需要的指标或标签。
- 用 `sample_limit` 限制单目标采样量。
- 通过 Prometheus 自身指标定位高序列数来源。

## 16、什么是 Prometheus Federation？如何扩展单实例瓶颈？

Federation 允许上层 Prometheus 从下层 Prometheus 的 `/federate` 接口抓取选定序列，适合分层聚合少量关键指标。

面对容量或查询瓶颈还可以：

- 按业务、集群或环境拆分 Prometheus。
- 减少无用指标和高频采集。
- 用 Recording Rule 预计算常用查询。
- 降低不必要的标签维度。
- 使用 Thanos、VictoriaMetrics 等扩展查询和存储。

Federation 不等于共享完整数据库，也不天然实现全量历史数据集中化。

## 17、如何排查 Prometheus 内存过高或查询超时？

检查：

- `prometheus_tsdb_head_series` 和活跃序列数。
- 抓取目标数量、每目标样本量和标签基数。
- Prometheus 进程内存、GC 和 WAL。
- 查询耗时、并发查询和最大样本数。
- 磁盘空间、IO 和 Block 压缩情况。

优化：

- 缩小查询时间范围和选择器。
- 避免高基数聚合及全量正则查询。
- 用 Recording Rule 预计算高频查询。
- 设置合理的查询超时和样本上限。
- 拆分负载或扩展远程存储。

## 18、Prometheus、Thanos 和 VictoriaMetrics 有什么区别？

| 方案 | 主要特点 |
| --- | --- |
| Prometheus | 单实例时序采集、查询和本地存储 |
| Thanos | 通过 Sidecar、对象存储和 Query 提供长期存储及多实例全局查询 |
| VictoriaMetrics | 提供兼容 Prometheus 的单机或集群存储与查询方案 |

选择时应评估数据规模、保留期、可用性、运维能力、兼容性和成本。

## 19、Prometheus 和 Grafana 的关系是什么？

Prometheus 负责采集、存储、PromQL 查询和规则计算；Grafana 连接 Prometheus 数据源，提供仪表盘、变量和可视化。Grafana 不是 Prometheus 的必需组件。

## 20、什么是 ServiceMonitor？

`ServiceMonitor` 是 Prometheus Operator 提供的 CRD，用于声明要抓取的 Kubernetes Service 和抓取参数。Operator 根据 Selector 将其转换为 Prometheus 抓取配置。

ServiceMonitor 未生效时，检查：

- Prometheus CR 的 `serviceMonitorSelector`。
- ServiceMonitor 的标签和 Namespace 选择器。
- Service Selector、端口名称和 Endpoint。
- Operator 和 Prometheus 事件、日志。

## 21、PromQL 如何计算 CPU 和内存使用率？

节点 CPU 非 idle 百分比：

```promql
100 * (1 - avg by (instance) (
  rate(node_cpu_seconds_total{mode="idle"}[5m])
))
```

节点内存使用率：

```promql
100 * (1 -
  node_memory_MemAvailable_bytes /
  node_memory_MemTotal_bytes
)
```

容器资源查询应明确使用的指标口径，例如 working set、usage 或 limit，并按集群和 Pod 标签正确聚合。

## 22、如何监控 Kubernetes 和 GPU？

Kubernetes 监控通常组合：

- Node Exporter：节点操作系统指标。
- kube-state-metrics：Kubernetes 对象状态。
- Kubelet/cAdvisor：容器资源使用量。
- 应用 Exporter：业务指标。

NVIDIA GPU 可使用 DCGM Exporter 暴露利用率、显存、温度和功耗等指标。还需确认驱动、Device Plugin、容器运行时和指标标签匹配。

## 23、什么是 Exemplar？如何关联链路追踪？

Exemplar 为指标样本附加 Trace ID 等引用信息，使 Grafana 等工具可以从指标图表跳转到 Jaeger、Tempo 等追踪系统。

应用需通过兼容的客户端库或 OpenTelemetry 注入追踪标识，存储和查询系统也需支持 Exemplar。

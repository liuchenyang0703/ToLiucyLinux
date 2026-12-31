---
title: ELK常见面试题
icon: circle-info
order: 1
category:
  - 面试题
tag:
  - ELK常见面试题
  - 运维
date: 2026-02-11
isOriginal: true
pageview: true
article: false
breadcrumb: false
comment: true
---

## 1、什么是 ELK？各组件分别负责什么？

ELK 通常指 Elasticsearch、Logstash 和 Kibana：

- Elasticsearch：分布式搜索与分析引擎，索引并查询日志。
- Logstash：接收、解析、转换和转发数据。
- Kibana：查询、可视化和管理 Elasticsearch 数据。
- Beats：轻量级数据采集器，可将日志或指标发送到 Logstash 或 Elasticsearch。

也可使用 Elastic Agent 等方案完成采集；具体组件和能力取决于所用版本与部署方式。

## 2、ELK 和 EFK 有什么区别？典型日志链路是什么？

EFK 通常以 Fluentd 或 Fluent Bit 替代 Logstash。常见链路：

```text
应用日志 -> Filebeat/Fluent Bit -> Logstash/Fluentd -> Elasticsearch -> Kibana
```

采集器负责读取和缓冲，处理层负责解析与转换，Elasticsearch 负责存储检索，Kibana 负责查询展示。小规模场景也可让采集器直接写入 Elasticsearch。

## 3、Elasticsearch 中 Cluster、Node、Index、Document 和 Field 是什么？

- Cluster：由一个或多个节点组成的集群。
- Node：集群中的一个 Elasticsearch 实例，承担数据、协调、主节点等角色。
- Index：一组具有相似结构的文档集合。
- Document：以 JSON 表示的记录。
- Field：文档中的字段。

字段类型和映射（Mapping）决定数据如何索引和查询。

## 4、Shard 和 Replica 有什么作用？

- Primary shard：索引分片，承载索引数据并分散到节点。
- Replica shard：主分片的副本，可提升读取能力并在节点故障时提供冗余。

一个索引的主分片数通常在创建索引时确定；副本数可按需要调整。主分片和其副本不会分配在同一节点。分片数量应结合数据量和节点规模设计，过多小分片会增加集群开销。

## 5、Elasticsearch 的倒排索引是什么？

倒排索引将词项映射到包含该词项的文档列表，便于全文检索。文本字段通常由 Analyzer 进行字符过滤、分词和词项过滤后建立索引。

精确匹配、排序和聚合通常使用 `keyword` 类型；全文搜索通常使用 `text` 类型。

## 6、什么是 Mapping？动态映射有哪些风险？

Mapping 定义字段名称、类型、分析器及是否索引。动态映射会根据首次写入的数据推断字段类型，存在类型推断不符合预期、字段爆炸和查询行为不一致等风险。

生产索引建议使用显式映射或模板，统一时间、数值、文本和关键字字段类型，并通过动态模板限制字段增长。

## 7、如何设计 Elasticsearch 索引和日志字段？

- 采用规范字段命名和统一时间字段。
- 将需要全文搜索的字段设为 `text`，精确过滤字段设为 `keyword`。
- 控制字段数量和动态字段来源。
- 为不同数据流或业务设置合理的索引模板。
- 对查询、聚合和排序频繁的字段明确类型及是否启用相关能力。

避免把大段不定结构内容无约束地展开为大量字段。

## 8、什么是 Logstash Pipeline？常见配置阶段有哪些？

Logstash Pipeline 通常由 Input、Filter 和 Output 三部分组成：

```conf
input {
  beats {
    port => 5044
  }
}

filter {
  date {
    match => ["log_time", "ISO8601"]
    target => "@timestamp"
  }
}

output {
  elasticsearch {
    hosts => ["https://es.example:9200"]
    index => "app-logs-%{+YYYY.MM.dd}"
  }
}
```

Filter 可解析、转换、补充字段或丢弃事件。配置应通过 `--config.test_and_exit` 等方式校验，并以安全方式管理认证信息和 TLS。

## 9、Filebeat 如何工作？如何保证日志采集可靠？

Filebeat 读取输入文件，维护文件状态和读取位置，将事件发送到 Logstash 或 Elasticsearch。启用可靠队列和合适的重试配置后，可应对短暂下游故障，但仍需评估磁盘容量、背压和日志轮转。

重点检查：

- 输入路径、权限和文件轮转策略。
- Registry/状态数据目录是否持久化。
- 输出端网络、认证、TLS 和服务端队列。
- 是否发生重复采集或日志丢失。

端到端的“恰好一次”通常不能仅靠采集器保证，应通过事件 ID、幂等处理和整体链路设计降低重复风险。

## 10、Filebeat 的 ACK 机制是什么？

输出端成功确认事件后，Filebeat 才推进相应状态，失败时会重试未确认事件。Logstash Beats Input 与 Filebeat 之间也有确认机制。

ACK 不能替代持久化和容量规划：若缓冲数据未持久化，节点故障仍可能导致数据丢失；若下游长期不可用，磁盘队列可能耗尽。

## 11、Logstash、Filebeat 和 Fluent Bit 如何选择？

- Filebeat：轻量、适合日志文件采集，常与 Elastic Stack 配合。
- Logstash：过滤和转换能力丰富，资源开销通常较高。
- Fluent Bit：轻量级日志处理器，常用于容器和 Kubernetes 环境。
- Fluentd：插件生态丰富，可处理多种数据源和输出。

可按节点资源、解析复杂度、插件、运维能力和生态兼容性组合使用。

## 12、Elasticsearch 集群为什么会出现 Yellow 或 Red？

- Green：所有主分片和副本分片均已分配。
- Yellow：主分片可用，但有副本分片未分配。
- Red：至少一个主分片未分配，部分数据不可用。

常见原因包括节点故障、磁盘水位、分片分配过滤器、副本数超过可用节点数、恢复中或资源不足。

排查：

```http
GET _cluster/health
GET _cat/shards?v
GET _cluster/allocation/explain
```

先找出未分配原因并恢复节点或调整配置，不要直接删除数据目录。

## 13、如何监控和排查 Elasticsearch 集群性能？

关注：

- 集群健康、未分配分片和节点角色。
- JVM Heap、GC、CPU、磁盘空间与 IO。
- 搜索/写入延迟、线程池拒绝、队列长度和慢日志。
- 索引大小、分片大小、段数和恢复速度。

结合 `_cluster/health`、`_cat/nodes`、`_cat/indices`、节点统计和慢日志定位问题。避免只凭单一指标判断集群健康。

## 14、如何通过 Kibana 查询日志？

在 Discover 中选择 Data View 或数据视图、时间范围和字段后，可用 KQL 过滤，例如：

```text
service.name : "api" and log.level : "error"
```

也可以使用 Elasticsearch Query DSL 做复杂查询。应先限制时间范围和字段范围，避免对大范围数据执行昂贵查询。

## 15、什么是 ILM？如何管理日志生命周期？

Index Lifecycle Management（ILM）可根据索引年龄、大小或文档数执行 rollover、迁移、收缩和删除等操作。

典型策略：

1. 热阶段接收和查询近期日志。
2. 温阶段降低资源成本，保留仍需查询的数据。
3. 冷阶段或冻结阶段按需求保留低频数据。
4. 超过保留期限后删除。

具体阶段和可用能力随 Elasticsearch 版本及许可变化。应依据业务合规要求设定保留期，并监控策略执行状态。

## 16、如何优化 Elasticsearch 写入和查询性能？

写入方面：

- 使用 Bulk API 批量写入并调优批次。
- 避免过多小分片，合理规划主分片和副本。
- 根据业务需要选择 refresh interval 和副本策略。
- 控制字段映射和不必要的索引。

查询方面：

- 限制时间范围和返回字段。
- 合理使用 keyword、过滤条件和聚合。
- 避免深分页，考虑 `search_after`。
- 根据慢日志和 Profile 结果定位瓶颈。

参数调整应经过基准测试，不能用统一数值套用所有集群。

## 17、如何处理 Elasticsearch 节点磁盘水位？

磁盘使用率达到低、中、高水位后，集群可能限制分片分配或将索引设为只读，以保护节点。

应检查磁盘增长来源、索引保留策略、分片分配和节点容量；通过 ILM 清理过期数据或扩容恢复空间。不要直接手动删除正在使用的数据文件。恢复空间后，按版本要求解除只读状态并确认分片恢复。

## 18、如何保护 ELK 中的日志数据？

- 启用 Elasticsearch 安全认证和 TLS。
- 按角色授予最小索引、集群和 Kibana 权限。
- 保护 Logstash、Beats 的凭据，使用受控的密钥管理方式。
- 对外隔离管理端口，限制网络访问。
- 对敏感日志做采集前脱敏和访问审计。
- 按需求备份快照并定期验证恢复流程。

不要把密码或密钥明文写入可公开的配置或代码仓库。

## 19、如何采集 Kubernetes 容器日志？

常见方式是在每个节点部署 Filebeat 或 Fluent Bit，以 DaemonSet 读取容器日志目录，再发送至 Logstash 或 Elasticsearch。

需要关注：

- 容器运行时日志路径和轮转策略。
- Pod、Namespace、容器等 Kubernetes 元数据补充。
- 节点权限、挂载路径和资源限制。
- 多行堆栈日志合并、重复采集和日志丢失。
- 采集端缓冲以及下游不可用时的磁盘容量。

优先使用维护中的采集方案和适配当前 Kubernetes 版本的配置。

## 20、如何排查日志字段解析失败或时间戳不正确？

1. 在采集端确认原始日志内容、编码和多行规则。
2. 在 Logstash 中检查 grok/dissect、date 和条件配置。
3. 查看 Elasticsearch Mapping，确认字段类型兼容。
4. 检查 `@timestamp` 时区、格式和采集端时钟同步。
5. 使用 Logstash 测试工具或 Kibana 查看解析前后的事件。

解析失败事件可路由到隔离索引或错误队列，避免静默丢弃。

## 21、如何备份和恢复 Elasticsearch？

使用 Elasticsearch Snapshot API 将快照写入配置好的共享文件系统或对象存储 Repository。定期验证快照创建结果，并在隔离环境进行恢复演练。

快照恢复时需考虑索引状态、版本兼容、目标索引重名和集群资源。不要通过复制运行中的数据目录代替快照备份。

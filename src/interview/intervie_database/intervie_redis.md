---
title: Redis常见面试题
icon: redis
order: 1
category:
  - 面试题
tag:
  - Redis常见面试题
  - 运维
date: 2026-02-07
isOriginal: true
pageview: true
article: false
breadcrumb: false
comment: true
---

## 1、Redis 是什么？有哪些特点？

Redis（Remote Dictionary Server）是开源的内存键值数据库，支持字符串、列表、集合、有序集合和哈希等数据结构，也可以作为缓存、数据库、消息队列和流处理组件使用。

主要特点：

- 读写速度快，常用场景可达到很高的 QPS。
- 支持丰富的数据结构。
- 支持 RDB 和 AOF 持久化。
- 支持主从复制、哨兵和 Cluster。
- 单个命令执行具有原子性。
- 支持发布订阅、Lua 脚本和分布式锁等能力。

## 2、Redis 支持哪些数据类型和应用场景？

| 数据类型 | 常见底层实现 | 适用场景 |
| --- | --- | --- |
| String | SDS | 缓存、计数器、分布式锁、Session |
| Hash | 压缩列表或哈希表 | 用户信息、购物车、对象存储 |
| List | 双向链表或压缩列表 | 消息队列、时间线、最新消息 |
| Set | 整数集合或哈希表 | 标签、去重、共同好友、抽奖 |
| ZSet | 跳表和哈希表 | 排行榜、延迟队列、范围查询 |
| Bitmap | String 位操作 | 签到、活跃用户统计 |
| HyperLogLog | 概率数据结构 | 基数统计 |
| Stream | 消息流结构 | 消息队列、事件流 |
| GEO | ZSet | 地理位置和附近查询 |

Redis 5.0 及以上支持 Stream；后续版本还支持更多扩展类型和功能。

## 3、Redis 为什么速度快？

主要原因：

- 数据主要保存在内存中。
- 使用 SDS、跳表、压缩列表、整数集合等高效数据结构。
- 使用 epoll 等 IO 多路复用机制监听大量连接。
- 网络 IO 采用非阻塞模式和事件循环。
- 命令执行避免了大量线程切换和锁竞争。
- 不需要先通过关系模型解析和持久化数据。

Redis 6.0 之后，网络 IO 部分支持多线程，但命令执行仍主要由主线程串行完成。不能简单认为所有工作都只有单线程。

## 4、Redis 的事务机制有什么特点和局限？

Redis 使用 `MULTI`、`EXEC`、`DISCARD` 和 `WATCH` 实现事务：

```bash
WATCH key
MULTI
SET key1 value1
SET key2 value2
EXEC
```

事务特点：

- 告知 Redis 开始收集命令。
- `EXEC` 时按顺序执行队列中的命令。
- `WATCH` 可以在事务执行前监视 Key，Key 被修改则放弃执行。
- 命令语法或运行错误不会像传统关系数据库那样统一回滚。

Redis 事务更接近批量执行，不满足完整的传统 ACID：

- 原子性不能保证所有运行错误都回滚。
- 命令队列执行时其他客户端通常不能插入队列中的命令，但事务不等于完全隔离。
- 应优先使用 Lua 脚本处理需要严格原子性的复杂操作。

## 5、RDB 和 AOF 有什么区别？

| 对比项 | RDB | AOF |
| --- | --- | --- |
| 原理 | 内存数据快照 | 记录写操作命令 |
| 文件大小 | 通常较小 | 通常较大，可重写压缩 |
| 恢复速度 | 快 | 取决于日志大小 |
| 数据安全 | 可能丢失快照后的数据 | 可降低到秒级甚至更小的数据窗口 |
| 性能影响 | fork 子进程时可能短暂影响 | 持续追加日志，影响较小 |
| 适用场景 | 备份、冷启动、低频快照 | 数据安全要求较高 |

RDB 配置示例：

```ini
save 900 1
save 300 10
save 60 10000
dbfilename dump.rdb
dir /var/lib/redis
```

手动生成：

```bash
redis-cli SAVE
redis-cli BGSAVE
```

`SAVE` 会阻塞主线程，生产环境一般使用 `BGSAVE`。

AOF 配置示例：

```ini
appendonly yes
appendfilename "appendonly.aof"
appendfsync everysec
```

混合持久化：

```ini
aof-use-rdb-preamble yes
```

同时开启时，AOF 优先用于恢复。

## 6、Redis 如何备份和恢复数据？

RDB 备份：

```bash
redis-cli BGSAVE
redis-cli --rdb /backup/redis-backup.rdb
```

AOF 重写和备份：

```bash
redis-cli BGREWRITEAOF
redis-cli CONFIG GET dir
redis-cli CONFIG GET appendfilename
```

恢复步骤：

1. 停止 Redis 实例。
2. 备份当前持久化文件。
3. 将 RDB 或 AOF 文件放入配置的 `dir`。
4. 确认文件权限和 Redis 配置。
5. 启动 Redis。
6. 使用 `PING` 和业务抽样检查数据。

如果同时存在 RDB 和 AOF，应确认版本和加载优先级，并优先恢复同一时间点的数据集。

## 7、Redis 主从复制的原理是什么？

复制流程：

1. 从节点发起复制请求。
2. 主节点通过复制积压缓冲区判断是否能够部分重同步。
3. 可以部分同步时发送增量复制流。
4. 不可以部分同步时执行全量同步。
5. 主节点执行 `BGSAVE` 并发送 RDB。
6. 从节点加载 RDB。
7. 主节点继续发送全量同步期间的增量命令。

复制演进：

- Redis 2.8 前主要使用 `SYNC` 全量同步。
- Redis 2.8 后支持 `PSYNC` 和部分重同步。
- Redis 4.0 后支持 `PSYNC2`，切换或重启场景更可靠。

常用状态：

```bash
redis-cli INFO replication
redis-cli INFO stats
```

主从延迟排查：

- 查看 `master_link_status`、`master_last_io_seconds_ago`。
- 检查主从网络带宽。
- 检查大 Key 和大事务。
- 增大 `repl-backlog-size`，减少部分同步失败。
- 检查从节点 CPU、内存和磁盘。
- 设置合理的并行复制和读取策略。

## 8、Redis 哨兵模式有什么作用？

哨兵提供主从集群的监控和自动故障转移：

- 监控主节点和从节点是否存活。
- 多个哨兵判断节点主观下线。
- 达到多数同意时标记客观下线。
- 选择复制偏移量最大、优先级合适的节点升级为主节点。
- 更新其他从节点的复制关系。
- 通知客户端新的主节点地址。

生产环境建议部署至少三个哨兵，通常部署在独立节点上。

哨兵不能解决 Redis Cluster 不具备的数据分片能力。

## 9、Redis Cluster 的原理是什么？

Redis Cluster 使用分片实现横向扩展：

- 数据分为 16384 个 Hash Slot。
- Key 通过 `CRC16(key) % 16384` 计算槽位。
- 主节点负责一部分槽。
- 副本节点用于故障转移。
- 节点通过 Gossip 协议交换槽和节点状态。
- 客户端缓存槽映射并支持重定向。

重定向：

- `MOVED`：槽已固定迁移到目标节点，客户端应更新槽映射。
- `ASK`：槽正在迁移，允许临时请求目标节点。

Hash Tag 可以让多个 Key 分配到同一个槽：

```text
{user:1000}.name
{user:1000}.age
```

这样可以支持同槽上的多 Key 操作。客户端需要支持 Cluster 协议。

## 10、Redis 如何实现高可用？

常见方案：

| 方案 | 能力 | 适用场景 |
| --- | --- | --- |
| 主从复制 | 数据复制和读扩展 | 不要求自动故障转移 |
| Sentinel | 主从监控和自动故障转移 | 中小规模单主架构 |
| Cluster | 分片、副本和故障转移 | 大规模数据和高并发 |

完整高可用还需要：

- 多机房或可用区部署。
- 客户端感知主节点变化。
- 监控复制状态和数据一致性。
- 脑裂防护。
- 定期故障演练和恢复演练。

## 11、缓存穿透、缓存击穿和缓存雪崩有什么区别？

缓存穿透：

- 查询的数据在缓存和数据库中都不存在。
- 常见于无效 ID、恶意请求或参数校验不足。
- 解决：
  - 接口校验。
  - 缓存空值并设置短 TTL。
  - 使用布隆过滤器过滤明显无效请求。

缓存击穿：

- 热点 Key 在过期瞬间被大量并发访问。
- 请求同时回源数据库。
- 解决：
  - 互斥锁，只允许一个线程回源。
  - 热点 Key 永不过期，由后台定时刷新。
  - 逻辑过期并异步重建缓存。

缓存雪崩：

- 大量 Key 同时过期，或 Redis 故障不可用。
- 数据库被集中流量压垮。
- 解决：
  - 为过期时间增加随机偏移。
  - 使用本地缓存和 Redis 多级缓存。
  - 部署 Sentinel 或 Cluster。
  - 熔断、限流和降级。
  - 提前预热热点数据。

布隆过滤器可以降低穿透风险，但存在误判率，不能替代数据库校验。

## 12、缓存和数据库如何保持最终一致？

常用模式：

- Cache Aside：先更新数据库，再删除缓存。
- 延迟双删：删除缓存、更新数据库、等待后再次删除缓存。
- 消息队列：异步同步缓存更新。
- Canal：监听 MySQL Binlog，异步刷新缓存。

写多读少的数据更适合先更新数据库再删除缓存。并发场景应考虑：

- 删除重试和失败补偿。
- MQ 消息幂等。
- 最终一致性窗口。
- 缓存穿透和过期补偿。
- 不同时更新主从数据库和缓存导致的脏读。

强一致场景应使用数据库事务、分布式事务或序列化锁，通常成本更高。

## 13、什么是缓存预热和缓存降级？

缓存预热是在系统上线、重启或促销活动前提前加载热点数据：

- 定时任务扫描热点 Key。
- 启动时加载预热列表。
- 根据历史访问数据预测热点。
- 分批加载，避免启动瞬间压垮数据库。

缓存降级是在缓存故障或压力过大时保留核心功能：

- 返回默认值或缓存兜底数据。
- 限制请求速率。
- 关闭非核心功能。
- 使用本地缓存。
- 必要时只对核心查询直连数据库。

降级策略应明确哪些功能允许有损，避免全量直连导致数据库雪崩。

## 14、Redis 内存过高如何排查和处理？

查看信息：

```bash
redis-cli INFO memory
redis-cli CONFIG GET maxmemory
redis-cli MEMORY DOCTOR
redis-cli --bigkeys
redis-cli MEMORY USAGE key
```

常见原因：

- Key 没有设置合理过期时间。
- 孤儿数据和异常缓存持续增长。
- 大 Key 或大量小 Key。
- 内存碎片过高。
- 淘汰策略配置不合理。
- 副本和持久化额外占用资源。

处理：

- 删除大 Key，优先使用 `UNLINK` 异步释放。
- 拆分大 Hash、Set 和 ZSet。
- 设置 `maxmemory` 和合适的淘汰策略。
- 启用碎片整理：`activedefrag yes`。
- 关闭透明大页，设置合理的系统内核参数。
- 定期清理或归档冷数据。

## 15、Redis 内存淘汰策略有哪些？

当达到 `maxmemory` 时：

| 策略 | 说明 |
| --- | --- |
| `noeviction` | 不淘汰，写入直接报错 |
| `allkeys-lru` | 所有 Key 中淘汰最近最少使用 |
| `volatile-lru` | 只淘汰设置过期时间的 Key |
| `allkeys-lfu` | 所有 Key 中淘汰访问频率最低 |
| `volatile-lfu` | 对过期 Key 使用 LFU |
| `allkeys-random` | 随机淘汰所有 Key |
| `volatile-random` | 随机淘汰过期 Key |
| `volatile-ttl` | 优先淘汰剩余 TTL 最短的 Key |

LRU 和 LFU 是近似算法，Redis 会通过采样牺牲精确度换取性能。

缓存场景通常选择 `allkeys-lru` 或 `allkeys-lfu`；需要保证数据不能丢失时使用 `noeviction` 或不作为缓存的数据结构。

## 16、Redis 连接数爆满如何处理？

查看连接：

```bash
redis-cli INFO clients
redis-cli CLIENT LIST
redis-cli SLOWLOG GET 10
redis-cli CONFIG GET timeout
redis-cli CONFIG GET maxclients
```

常见原因：

- 短连接过多。
- 客户端连接池泄漏。
- 网络重连风暴。
- 慢查询阻塞导致连接堆积。
- 客户端未释放连接。

处理：

- 使用连接池并设置合理大小。
- 使用长连接复用。
- 设置空闲连接超时。
- 限制异常客户端 IP 或应用实例。
- 检查慢查询和阻塞命令。
- 增大 `maxclients` 前应确认 CPU、内存和文件句柄足够。

## 17、Redis 出现连接超时如何排查？

```bash
redis-cli ping
redis-cli INFO clients
redis-cli INFO stats
redis-cli SLOWLOG GET 20
ss -lntp | grep 6379
systemctl status redis
top
free -h
```

排查：

- Redis 是否存活或正在重启。
- 端口、防火墙和安全组是否正常。
- 是否存在大 Key 阻塞主线程。
- 是否发生内存淘汰、持久化或 fork 阻塞。
- 网络丢包和延迟是否升高。
- 客户端连接池是否耗尽。
- 是否存在认证、TLS 或密码配置错误。

## 18、Redis 的大 Key 和热 Key 如何处理？

大 Key 危害：

- 阻塞主线程。
- 删除或序列化耗时。
- 网络流量和内存分布不均。
- 导致全量同步和副本同步压力。

排查：

```bash
redis-cli --bigkeys
redis-cli MEMORY USAGE key
```

解决：

- 拆分 Hash、Set 或 ZSet。
- 压缩数据结构和序列化格式。
- 使用 `UNLINK` 异步删除大 Key。
- 限制单个元素数量和单个对象大小。

热 Key 危害：

- 某个分片或节点 QPS 过高。
- CPU 和网络带宽升高。
- 主从复制延迟增加。

排查：

```bash
redis-cli --hotkeys
redis-cli INFO stats
```

解决：

- 增加本地一级缓存。
- 将热 Key 复制到多个逻辑分片。
- 使用读写分离或多副本读。
- 对计数器进行分片并汇总。

## 19、Redis 脑裂是什么？如何防护？

脑裂是主从网络分区时，旧主节点与哨兵失去联系，但仍可接收部分客户端写入；网络恢复后旧主降级为从节点，可能丢失或覆盖数据。

防护配置：

```ini
min-replicas-to-write 1
min-replicas-max-lag 10
```

含义：

- 至少有一个从节点保持连接。
- 从节点复制延迟不超过指定秒数。

当条件不满足时，主节点拒绝写入，减少数据不一致窗口。还应部署多数哨兵、监控网络分区并限制客户端写入。

## 20、Redis 持久化失败如何处理？

RDB 失败：

- 检查磁盘空间和目录权限。
- 查看 Redis 日志中的 `BGSAVE` 错误。
- 检查文件句柄和内存。
- 设置 `vm.overcommit_memory=1`。
- 确保透明大页配置合理。

AOF 失败：

- 检查磁盘空间、文件权限和只读挂载。
- 检查 AOF 是否损坏。
- 使用官方检查工具：

```bash
redis-check-rdb dump.rdb
redis-check-aof --fix appendonly.aof
```

修复前应先备份文件，并在临时实例验证恢复结果。

## 21、Redis 常见性能优化方法有哪些？

- 避免 `KEYS`、全量 `SMEMBERS` 等大复杂度命令。
- 使用 `SCAN`、`SSCAN`、`HSCAN` 和 `ZSCAN` 分批遍历。
- 禁止或重命名 `FLUSHALL` 等危险命令。
- 使用 Pipeline 减少网络往返。
- 使用连接池复用连接。
- 合理使用 Hash 和压缩编码。
- 设置合理的 `maxmemory` 和淘汰策略。
- 使用本地缓存减轻热点 Key 压力。
- 使用 Cluster 分片扩展容量。
- 配置持久化时平衡安全性和性能。
- 关闭透明大页并保证网络带宽和磁盘能力。

不能只通过单个参数优化，应该结合 QPS、延迟、内存、网络和持久化指标进行压测。

## 22、Redis 如何设置和查看过期时间？

```bash
EXPIRE username 60
EXPIREAT username 1800000000
SET username zhangsan EX 60
TTL username
PTTL username
```

过期数据可能不会立即从内存删除，Redis 会通过惰性删除和定期删除回收。应避免大量 Key 同时设置相同 TTL，可在基础时间上增加随机偏移。

## 23、Redis 如何查看慢查询和连接状态？

慢查询：

```bash
redis-cli SLOWLOG GET 20
redis-cli CONFIG GET slowlog-log-slower-than
redis-cli SLOWLOG RESET
```

连接状态：

```bash
redis-cli INFO clients
redis-cli CLIENT LIST
redis-cli INFO stats
redis-cli INFO server
```

慢查询日志只包含已执行超过阈值的命令，不包含网络拥塞和客户端等待。排查时应结合延迟监控、操作系统负载和客户端超时日志。

---
title: Mysql常见面试题
icon: mysql
order: 1
category:
  - 面试题
tag:
  - Mysql常见面试题
  - 运维
date: 2026-02-07
isOriginal: true
pageview: true
article: false
breadcrumb: false
comment: true
---

## 1、如何查看数据库、表和表结构？

```sql
SELECT DATABASE();
SHOW DATABASES;
USE database_name;

SHOW TABLES;
SHOW TABLES FROM db_name;
DESC table_name;
SHOW CREATE TABLE table_name;
SHOW TABLE STATUS;
```

## 2、MySQL 的增删查改命令有哪些？

```sql
-- 增加
INSERT INTO users (name, age) VALUES ('张三', 20);
INSERT INTO users (name, age) VALUES ('李四', 25), ('王五', 30);
INSERT INTO users_backup SELECT * FROM users WHERE age > 18;

-- 删除
DELETE FROM users WHERE id = 1;
TRUNCATE TABLE users;
DROP TABLE users;

-- 查询
SELECT * FROM users WHERE age > 20 ORDER BY id DESC LIMIT 10;
SELECT dept_id, AVG(salary) AS avg_salary
FROM employees
GROUP BY dept_id
HAVING avg_salary > 5000;

-- 修改
UPDATE users SET age = age + 1 WHERE id = 1;
UPDATE users u
JOIN orders o ON u.id = o.user_id
SET u.last_order_time = o.create_time
WHERE o.status = 'completed';
```

生产删除和更新应先确认过滤条件，并尽量在事务中验证。

## 3、InnoDB 和 MyISAM 有什么区别？

| 特性 | InnoDB | MyISAM |
| --- | --- | --- |
| 事务 | 支持 ACID | 不支持事务 |
| 锁粒度 | 行级锁 | 表级锁 |
| 外键 | 支持 | 不支持 |
| 崩溃恢复 | 支持 Redo Log | 不支持完整崩溃恢复 |
| 索引 | 聚簇索引，数据和主键索引存放在一起 | 非聚簇索引 |
| 全文索引 | 支持 | 支持，主要用于旧版本场景 |
| 适用场景 | 高并发事务型 OLTP | 读密集、历史数据等特殊场景 |

除特殊需求外，通常优先选择 InnoDB。InnoDB 还提供 Buffer Pool、MVCC 和崩溃恢复能力。

## 4、索引的作用是什么？有哪些类型？

索引是帮助数据库快速定位和读取数据的数据结构，也会增加写入和维护成本。

常见类型：

- 主键索引：唯一且非空，每张表通常只有一个。
- 唯一索引：字段值不能重复。
- 普通索引：加速查询，不限制唯一性。
- 组合索引：多个字段组成索引，需要遵循最左前缀原则。
- 全文索引：用于文本分词检索。
- 覆盖索引：查询所需字段都包含在索引中，无需回表。

InnoDB 默认使用 B+Tree 索引：

- 非叶子节点保存索引键和指针。
- 叶子节点保存数据或主键。
- 叶子节点通过链表连接，适合范围查询。
- 树高较低，查询通常只需少量磁盘访问。

索引失效常见场景：

- 在索引列上使用函数或运算。
- 前导模糊匹配，如 `LIKE '%abc'`。
- 字符串列与数字进行隐式类型转换。
- 组合索引未遵循最左前缀。
- `OR` 条件中存在未建立合适索引的列。
- 优化器认为全表扫描成本更低。

## 5、如何判断 SQL 是否使用索引？

使用 `EXPLAIN` 分析执行计划：

```sql
EXPLAIN SELECT * FROM orders WHERE user_id = 10086;
```

重点关注：

- `type`：`const`、`eq_ref`、`ref`、`range` 通常优于 `ALL` 和 `index`。
- `key`：实际使用的索引。
- `rows`：预估扫描行数。
- `Extra`：
  - `Using index`：使用覆盖索引。
  - `Using where`：使用过滤条件。
  - `Using filesort`：可能需要优化排序。
  - `Using temporary`：可能需要优化分组或去重。

可以使用 `EXPLAIN ANALYZE` 查看实际执行成本。

## 6、事务是什么？ACID 特性有哪些？

事务是一组必须同时成功或同时失败的数据库操作。

| 特性 | 含义 | 实现机制 |
| --- | --- | --- |
| 原子性 | 事务要么全部成功，要么全部回滚 | Undo Log |
| 一致性 | 从一个合法状态变为另一个合法状态 | 约束、原子性、隔离性和持久性共同保证 |
| 隔离性 | 并发事务互不干扰 | MVCC 和锁 |
| 持久性 | 提交后的数据不会因故障丢失 | Redo Log、WAL 和持久化 |

事务示例：

```sql
START TRANSACTION;
UPDATE account SET balance = balance - 100 WHERE id = 1;
UPDATE account SET balance = balance + 100 WHERE id = 2;
COMMIT;
-- 或 ROLLBACK;
```

InnoDB：

- Undo Log 用于回滚和 MVCC。
- Redo Log 用于崩溃恢复和保证持久性。
- MVCC 用于实现一致性非阻塞读。

## 7、MySQL 有哪些事务隔离级别？

| 隔离级别 | 脏读 | 不可重复读 | 幻读 |
| --- | --- | --- | --- |
| Read Uncommitted | 允许 | 允许 | 允许 |
| Read Committed | 禁止 | 允许 | 允许 |
| Repeatable Read | 禁止 | 禁止 | InnoDB 可通过间隙锁部分解决 |
| Serializable | 禁止 | 禁止 | 禁止 |

MySQL InnoDB 默认隔离级别是 `Repeatable Read`。

```sql
SELECT @@transaction_isolation;
SET SESSION TRANSACTION ISOLATION LEVEL READ COMMITTED;
```

并发问题：

- 脏读：读取到其他事务未提交的数据。
- 不可重复读：同一事务内多次读取到数据被修改。
- 幻读：同一事务内多次查询，结果集因新增或删除而变化。

## 8、MySQL 有哪些日志？

| 日志 | 功能 | 使用场景 |
| --- | --- | --- |
| Error Log | 记录启动、运行和停止异常 | 排查数据库故障 |
| Slow Query Log | 记录超过阈值的 SQL | SQL 性能优化 |
| General Log | 记录连接和 SQL | 审计和调试，生产慎用 |
| Binlog | 记录逻辑数据变更 | 主从复制、时间点恢复 |
| Redo Log | 记录 InnoDB 数据页修改 | 崩溃恢复、持久性 |
| Undo Log | 记录修改前状态 | 回滚、MVCC |
| Relay Log | 保存从主库接收的 Binlog | 主从复制 |

Binlog 与 Redo Log 的区别：

- Binlog 是 MySQL Server 层追加写逻辑日志。
- Redo Log 是 InnoDB 循环写物理日志。
- Binlog 用于复制和恢复。
- Redo Log 用于崩溃恢复。

## 9、什么是死锁？如何排查和解决？

死锁是多个事务互相等待对方持有的锁，最终无法继续执行。

排查：

```sql
SHOW ENGINE INNODB STATUS;
SHOW PROCESSLIST;
SELECT * FROM performance_schema.data_lock_waits;
```

解决和预防：

- 按统一顺序访问表和行。
- 缩短事务和锁持有时间。
- 合理设计索引，减少锁范围。
- 避免大事务和批量无界更新。
- 使用合适的隔离级别。
- 对可重试的业务实现死锁重试。

## 10、如何开启和分析慢查询？

开启慢查询日志：

```sql
SET GLOBAL slow_query_log = 'ON';
SET GLOBAL long_query_time = 2;
SET GLOBAL log_output = 'FILE';
SHOW VARIABLES LIKE 'slow_query_log%';
```

使用工具：

```bash
mysqldumpslow -s t -t 10 /var/lib/mysql/slow.log
pt-query-digest /var/lib/mysql/slow.log
```

优化流程：

1. 通过慢查询日志定位最耗时 SQL。
2. 使用 `EXPLAIN` 分析执行计划。
3. 建立合理索引或优化查询结构。
4. 检查 JOIN 字段类型、排序、分组和分页。
5. 对热点查询使用缓存或读写分离。

分页尽量避免大 `OFFSET`：

```sql
SELECT * FROM orders WHERE id > 1000000 ORDER BY id LIMIT 10;
```

## 11、MySQL CPU 突然飙升时如何排查？

```sql
SHOW FULL PROCESSLIST;
SHOW ENGINE INNODB STATUS;
SHOW GLOBAL STATUS;
```

重点检查：

- 是否存在大量全表扫描或全索引扫描。
- 是否存在大量复杂排序、分组和临时表。
- 是否存在连接数突增。
- 是否存在锁等待或长事务。
- 是否存在主从线程、备份或批量任务消耗资源。

操作系统侧检查：

```bash
top
iostat -x 1
vmstat 1
sar -u 1
```

先定位异常 SQL，再终止必要会话或限制并发，避免直接重启数据库。

## 12、MySQL 连接数过高如何处理？

查看连接：

```sql
SHOW PROCESSLIST;
SHOW GLOBAL STATUS LIKE 'Threads_%';
SHOW VARIABLES LIKE 'max_connections';
```

排查：

- 应用连接池是否泄漏或配置过大。
- 空闲连接是否长期占用。
- 是否发生重连风暴。
- 是否存在慢 SQL 导致连接堆积。
- 是否需要调整 `wait_timeout` 和 `interactive_timeout`。

处理步骤：

1. 优先定位并修复连接泄漏。
2. 限制异常应用或 IP。
3. 清理已经确认无用的空闲连接。
4. 增加连接池复用和超时回收。
5. 根据 CPU、内存和业务并发合理调整 `max_connections`。

## 13、主从复制的原理和复制模式是什么？

复制流程：

1. 主库将数据变更写入 Binlog。
2. 从库 I/O Thread 读取 Binlog。
3. 从库将日志写入 Relay Log。
4. 从库 SQL Thread 或并行复制协调线程重放事务。

复制模式：

| 模式 | 原理 | 特点 |
| --- | --- | --- |
| 异步复制 | 主库不等待从库确认 | 性能好，主库故障可能丢少量数据 |
| 半同步复制 | 至少一个从库确认收到日志后主库才返回 | 平衡一致性和性能 |
| 全同步或强一致方案 | 等待多数节点确认 | 数据更安全，延迟更高 |
| MGR 组复制 | 基于 Paxos 多数派提交 | 支持自动故障转移和强一致 |

半同步插件示例：

```sql
INSTALL PLUGIN rpl_semi_sync_master SONAME 'semisync_master.so';
SET GLOBAL rpl_semi_sync_master_enabled = 1;

INSTALL PLUGIN rpl_semi_sync_slave SONAME 'semisync_slave.so';
SET GLOBAL rpl_semi_sync_slave_enabled = 1;
```

## 14、MySQL 支持哪些复制架构？

- 一主一从：备份和读扩展。
- 一主多从：读负载分担或数据分发。
- 级联复制：主库复制到中间从库，再由中间从库复制到下游。
- 双主复制：两个节点互为主从，通常采用主备模式，避免同时写入。
- MGR：多节点组复制，可选单主或多主模式。

双主复制时需要避免自增冲突：

```ini
auto_increment_increment=2
auto_increment_offset=1
```

第二台节点使用不同的 offset。

## 15、主从复制中断如何处理？

查看复制状态：

```sql
SHOW SLAVE STATUS\G
SHOW REPLICA STATUS\G
```

常见原因：

- 网络不通或主库 3306 端口不可达。
- `server_id` 重复。
- Binlog 被清理或位点不存在。
- 数据不一致导致 SQL 线程执行失败。
- 网络带宽不足或长事务。

位点模式跳过错误：

```sql
STOP SLAVE;
SET GLOBAL SQL_SLAVE_SKIP_COUNTER = 1;
START SLAVE;
```

GTID 模式：

```sql
STOP SLAVE;
SET SESSION GTID_NEXT = '主库UUID:123';
BEGIN;
COMMIT;
SET SESSION GTID_NEXT = 'AUTOMATIC';
START SLAVE;
```

重新配置复制：

```sql
STOP SLAVE;
RESET SLAVE ALL;
CHANGE MASTER TO
  MASTER_HOST='master_host',
  MASTER_USER='repl',
  MASTER_PASSWORD='password',
  MASTER_AUTO_POSITION=1;
START SLAVE;
```

跳过错误只能用于已经确认不影响数据的场景，数据严重不一致时应重新搭建从库。

## 16、主从延迟过大如何排查和优化？

查看状态：

```sql
SHOW SLAVE STATUS\G
SHOW FULL PROCESSLIST;
```

常见原因：

- 主库存在大事务或批量写入。
- 从库硬件不足或磁盘 IO 饱和。
- 从库存在锁冲突或慢 SQL。
- 网络带宽不足。
- 无主键表导致更新效率低。
- 从库复制线程配置不足。

并行复制优化：

```sql
SET GLOBAL slave_parallel_type = 'LOGICAL_CLOCK';
SET GLOBAL slave_parallel_workers = 8;
SET GLOBAL binlog_transaction_dependency_tracking = 'WRITESET';
```

优化措施：

- 分批处理大事务。
- 为表建立主键。
- 升级从库或使用 SSD。
- 优化慢 SQL和锁冲突。
- 开启并行复制并根据 CPU 调整线程数。
- 对延迟敏感业务避免强制读写分离。

## 17、主库宕机后如何提升从库为新主库？

手动切换步骤：

```sql
SHOW SLAVE STATUS\G
STOP SLAVE;
RESET SLAVE ALL;
SET GLOBAL read_only = OFF;
SET GLOBAL super_read_only = OFF;
```

然后将应用切换到新主库，并让其他从库重新指向新主库：

```sql
STOP SLAVE;
CHANGE MASTER TO
  MASTER_HOST='new_master',
  MASTER_USER='repl',
  MASTER_PASSWORD='password',
  MASTER_AUTO_POSITION=1;
START SLAVE;
```

切换前应确认从库已应用所有可用事务，并评估是否存在数据丢失。

常用高可用方案：

- MHA：成熟，需配合 VIP 或脚本切换。
- Orchestrator：可视化和自动拓扑管理。
- MGR：官方组复制方案，支持自动选主。
- 云数据库：使用平台托管的高可用和故障切换。

## 18、如何设计 MySQL 备份策略？

常见备份方式：

| 方式 | 优点 | 缺点 | 适用场景 |
| --- | --- | --- | --- |
| mysqldump逻辑备份 | 简单、可恢复到其他环境 | 大库恢复慢 | 中小库、表级恢复 |
| xtrabackup物理备份 | 快、支持增量和不锁表 | 需要匹配工具和兼容环境 | 大型 InnoDB 数据库 |
| 文件或快照备份 | 接近即时、恢复快 | 需要一致性快照 | 云盘、存储快照 |
| Binlog 归档 | 支持时间点恢复 |不能替代全量备份 | 增量恢复和复制 |

逻辑全量备份：

```bash
mysqldump -uroot -p --single-transaction --routines --triggers --events db_name > db.sql
```

物理全量和增量备份：

```bash
xtrabackup --backup --target-dir=/backup/full
xtrabackup --prepare --target-dir=/backup/full

xtrabackup --backup \
  --target-dir=/backup/inc1 \
  --incremental-basedir=/backup/full
```

恢复前应先 `prepare`，再根据实际环境恢复到数据目录。

备份策略应同时考虑 RPO 和 RTO：

- RPO：最多允许丢失多少数据，由全量频率和 Binlog 保留决定。
- RTO：恢复多长时间，由备份速度、恢复演练和基础设施决定。
- 推荐每天全量备份、Binlog 持续归档，并定期恢复演练。

## 19、误删数据后如何恢复？

应立即停止可能继续写入的操作，保留证据和 Binlog。

恢复原则：

1. 假设生产主库不会直接执行恢复。
2. 保留当前数据目录、Binlog 和应用日志。
3. 在临时实例恢复最近一次全量备份。
4. 找到误操作之前的准确位点或时间。
5. 使用 Binlog 重放增量数据。
6. 过滤误操作，并在临时实例核对。
7. 将修复后的数据恢复到生产环境。

```bash
mysqlbinlog --start-datetime="2026-01-01 10:00:00" \
             --stop-datetime="2026-01-01 10:05:00" \
             binlog.000123 | mysql -u root -p
```

工具如 `binlog2sql`、`my2sql` 可生成回滚 SQL，但应先在临时实例验证。

不同误操作：

- `DELETE`：可通过 Binlog 或备份恢复行。
- `TRUNCATE`：不记录单行变更，主要依赖全量备份或快照。
- `DROP`：依赖全量备份、快照或可恢复的表空间。

## 20、如何设计 MySQL 数据迁移方案？

常见迁移方式：

- mysqldump：中小库、结构和数据简单。
- mydumper/myloader：支持并行导出和导入。
- CDC/Binlog：实现增量同步和近无停机迁移。
- 云厂商 DTS：适合结构迁移、全量迁移和增量同步。

不停机迁移步骤：

1. 建立目标库并迁移表结构。
2. 全量导出和导入旧数据。
3. 开启增量同步或创建影子表双写。
4. 校验行数、校验和和关键业务数据。
5. 暂停旧库写入并等待增量追平。
6. 修改应用连接并切换流量。
7. 保留旧库只读回滚窗口。

大表在线改表可采用影子表：

```text
创建新表 -> 增量同步或触发器双写 -> 分批拷贝数据 ->
校验一致性 -> rename 切换 -> 清理旧表
```

迁移过程中应验证字符集、时区、版本差异、SQL 模式和存储过程。

## 21、如何搭建高可用架构？

常见方案：

| 方案 | 优点 | 限制 |
| --- | --- | --- |
| 主从复制+VIP/DNS切换 | 简单、成本低 | 通常需要自动化脚本或第三方工具 |
| MHA | 成熟、切换迅速 | 依赖运维脚本和网络拓扑 |
| Orchestrator | 支持拓扑可视化和自动化 | 需要完善监控和切换策略 |
| MGR | 官方自动成员管理和故障转移 | 配置和运维复杂度较高 |

高可用切换流程：

1. 检测主库宕机。
2. 选择延迟最低、数据最新的从库。
3. 停止复制并提升为主库。
4. 修改 VIP、DNS 或配置中心。
5. 让其他从库重新指向新主库。

高可用不仅包括主从切换，还应监控复制状态、数据一致性、应用重试和脑裂风险。

## 22、分库分表后如何迁移和扩容？

常见扩容方式：

1. 翻倍扩容到 2、4、8 等分片。
2. 应用或路由层双写新旧分片。
3. 使用离线或在线任务迁移历史数据。
4. 校验行数和校验和。
5. 切换读写到新分片。
6. 停止双写并清理旧分片。

分片后应避免频繁修改分片键，并提前定义跨分片查询、事务和全局唯一 ID 策略。

扩容时还应考虑：

- 分片键是否均匀。
- 数据热点是否集中。
- 跨库 JOIN 和分页。
- 分布式事务。
- 全局唯一主键或序列。

## 23、迁移到 RDS 或云数据库需要注意什么？

- 版本兼容性和参数差异。
- 存储引擎、字符集和 SQL 模式。
- 网络安全组和白名单。
- 最大连接数、磁盘和 IOPS 限制。
- Binlog 保留和复制权限。
- 备份策略、时间点恢复和跨区复制。
- DTS 或逻辑导出工具支持的对象。
- 切换后应用连接串、账号和监控。

云迁移步骤：

1. 迁移表结构。
2. 全量导出并导入。
3. 使用 Binlog 或 DTS 实时同步增量。
4. 校验行数和校验和。
5. 修改应用连接并停止旧库写入。
6. 保留旧库只读窗口以便回滚。

## 24、大量数据删除或更新如何处理？

直接删除百万级或千万级数据会产生大事务、锁时间长、Binlog 增长和主从延迟。

分批删除：

```sql
DELETE FROM logs
WHERE create_time < '2023-01-01'
ORDER BY id
LIMIT 1000;
```

循环时应提交事务并控制节奏：

```sql
-- 在应用或脚本中循环执行
-- 每批提交一次
-- 检查受影响行数
-- 空闲时 sleep，避免主从和业务压力
```

大量清理也可以：

- 按分区删除整个分区。
- 创建保留目标数据的新表并使用重命名切换。
- 离线归档后删除。
- 不使用 `DROP` 前确认数据已备份。

不要只使用 `TRUNCATE` 清理生产大表而忽略备份和依赖关系。

## 25、如何优化大数据量查询？

- 建立合理索引并遵循最左前缀。
- 不使用无必要的 `SELECT *`。
- 优化 JOIN 字段类型和驱动顺序。
- 减少排序、分组和临时表。
- 使用覆盖索引或合适的分区。
- 避免大 `OFFSET`，改为游标分页或范围分页。
- 对热点查询使用缓存。
- 分析执行计划并确认实际行数。
- 根据业务数据量考虑读写分离、分库分表或归档。

## 26、如何监控和排查数据库突然变慢？

监控指标：

- 连接数和活跃连接数。
- QPS、TPS 和慢查询数量。
- CPU、内存、磁盘和 IO 使用率。
- Buffer Pool 命中率。
- 锁等待和死锁。
- 主从延迟。
- Redo Log 和 Binlog 写入状态。

排查顺序：

1. 查看 `SHOW FULL PROCESSLIST` 和慢查询日志。
2. 检查资源是否达到上限。
3. 检查是否存在锁等待、大事务或主从异常。
4. 使用 `EXPLAIN` 和 `EXPLAIN ANALYZE` 分析热点 SQL。
5. 检查应用是否发生突发流量或重试风暴。
6. 根据原因降频、优化 SQL、增加资源或切换流量。

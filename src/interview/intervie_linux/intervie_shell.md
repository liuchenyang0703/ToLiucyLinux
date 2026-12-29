---
title: Shell常见面试题
icon: circle-info
order: 1
category:
  - 面试题
tag:
  - Shell常见面试题
  - 运维
date: 2026-12-29
isOriginal: true
pageview: true
article: false
breadcrumb: false
comment: true
---

## 1、Shell 脚本中的特殊变量有哪些？

| 变量 | 含义 |
| --- | --- |
| `$?` | 上一条命令的退出状态 |
| `$0` | 当前脚本名称 |
| `$1`、`$2` | 第一个、第二个位置参数 |
| `$#` | 位置参数个数 |
| `$@` | 所有位置参数，双引号中每个参数保持独立 |
| `$*` | 所有位置参数，双引号中合并为一个参数 |
| `$$` | 当前 Shell 进程 PID |
| `$!` | 最近一个后台进程 PID |

示例：

```bash
#!/bin/bash
echo "脚本名称：$0"
echo "第一个参数：$1"
echo "参数数量：$#"
echo "所有参数：$@"
echo "上条命令状态：$?"
```

在双引号中，通常推荐使用 `"$@"`，避免包含空格的参数被错误拆分。

## 2、shell 中什么时候会用到 break 和 continue 呢？作用是什么？

在循环过程中，如果未达到循环结束条件就需要提前跳出时，Shell 使用 `break` 和 `continue` 控制循环：

- `break`：跳出整个循环，终止后续循环。
- `continue`：跳过当前循环的剩余内容，继续下一次循环。

## 3、如何检查文件或目录是否存在？

```bash
# 判断文件是否存在
if [ -f /data/test.txt ]; then
    echo "文件存在"
else
    echo "文件不存在"
fi

# 判断目录是否存在
if [ -d /data ]; then
    echo "目录存在"
fi

# 判断路径是否存在
if [ -e /data/test.txt ]; then
    echo "路径存在"
fi

# 判断文件是否可读
if [ -r /data/test.txt ]; then
    echo "文件可读"
fi
```

## 4、如何调试 Shell 脚本？

使用 `-x` 参数运行脚本，打印每条命令及执行过程：

```bash
sh -x test.sh
bash -x test.sh
```

## 5、如何定义和调用函数？

定义函数：

```bash
green() {
  echo "Hello,$1!"
}
```

调用函数：

```bash
green "小张"
```

向脚本传递参数并调用：

```bash
sh test.sh 小张
```

## 6、Shell 脚本如何实现异常退出检测？

用 `if command; then ... else ... fi` 检查关键命令，随后检查退出码，并可使用 `trap` 捕获 `EXIT`、`ERR`、`INT`、`TERM` 并记录错误。

常见配置：

```bash
set -Eeuo pipefail
```

其中：

- `set -e`：符合规则的命令失败时退出。
- `set -u`：使用未定义变量时报错。
- `set -o pipefail`：管道中任意命令失败时，管道返回失败状态。

注意：`-e` 的条件豁免规则复杂，关键命令仍应显式检查，不应完全依赖它。

## 7、Shell 如何实现并发执行？

将任务放到后台并保存 PID，最后使用 `wait` 检查退出码：

```bash
cmd1 &
pid1=$!

cmd2 &
pid2=$!

wait "$pid1"
wait "$pid2"
```

也可以使用 `xargs -P` 或 GNU Parallel 控制并发。远程批量任务可使用 Ansible 的 `forks` 和 `serial`。

使用并发时需要注意并发写文件、资源争用、超时和失败汇总。

## 8、如何使用 Shell 统计日志中出现 ERROR 的次数？

统计匹配行：

```bash
grep -c 'ERROR' /var/log/app.log
grep -i 'error' /var/log/app.log | wc -l
```

统计不同错误类型：

```bash
grep 'ERROR' /var/log/app.log | \
awk -F'ERROR' '{print $2}' | sort | uniq -c
```

## 9、如何编写脚本监控服务器 CPU 和内存使用率？

可以结合 `top`、`free` 和 `awk` 获取系统资源信息：

```bash
#!/bin/bash

CPU=$(top -bn1 | awk -F'[, ]+' '/Cpu/ {
    for(i=1;i<=NF;i++) if($i=="id") print $(i-1)
}' | head -1)

MEM=$(free | awk '/Mem:/ {
    printf "%.2f", $3/$2*100
}')

echo "CPU使用率：$(awk "BEGIN {print 100-$CPU}")%"
echo "内存使用率：${MEM}%"
```

生产环境可以进一步增加阈值判断、告警通知、日志记录和异常处理。

## 10、如何实现磁盘使用率超过 85% 自动发送告警？

```bash
#!/bin/bash

THRESHOLD=85

df -P -x tmpfs -x devtmpfs | awk 'NR>1 {
    gsub("%","",$5)
    if($5>85) {
        print "磁盘告警："$6" 使用率 "$5"%"
    }
}'
```

实际使用时可以将告警信息发送到邮件、企业微信或其他告警平台。

## 11、Shell 中 `>`、`>>`、`2>`、`2>&1` 分别有什么作用？

| 符号 | 作用 |
| --- | --- |
| `>` | 覆盖标准输出 |
| `>>` | 追加标准输出 |
| `2>` | 重定向标准错误 |
| `2>>` | 追加标准错误 |
| `2>&1` | 将标准错误重定向到标准输出当前指向的位置 |

示例：

```bash
# 覆盖输出
echo "hello" > test.log

# 追加输出
echo "hello" >> test.log

# 错误输出单独保存
ls /abc 2> error.log

# 标准输出和错误输出都保存
command > all.log 2>&1
```

## 12、如何使用 awk、sed、grep 处理日志？

- `grep`：查找匹配内容。
- `sed`：替换、删除和修改文本。
- `awk`：按字段处理和统计数据。

示例：

```bash
# 查找 ERROR
grep 'ERROR' app.log

# 替换字符串
sed -i 's/old/new/g' test.txt

# 提取第一列
awk '{print $1}' access.log

# 统计访问 IP
awk '{print $1}' access.log | sort | uniq -c | sort -nr
```
## 13、如何防止定时任务重复执行？

可以使用 `flock` 加锁。

```bash
#!/bin/bash

exec 200>/var/run/mytask.lock

flock -n 200 || {
    echo "任务正在运行，退出"
    exit 1
}

# 执行任务
echo "开始执行任务"
sleep 60
```

## 14、如何自动清理超过 30 天的日志文件？

先预览，再删除

```bash
#!/bin/bash

LOG_DIR="/data/logs"

find "$LOG_DIR" -type f -name "*.log" -mtime +30 -print
```

确认列表无误后：

```bash
find "$LOG_DIR" -type f -name "*.log" -mtime +30 -delete
```

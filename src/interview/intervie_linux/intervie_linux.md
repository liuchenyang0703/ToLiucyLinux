---
title: Linux常见面试题
icon: circle-info
order: 1
category:
  - 面试题
tag:
  - Linux常见面试题
  - 运维
date: 2026-02-07
isOriginal: true
pageview: true
article: false
breadcrumb: false
comment: true
---

## 1、Linux 系统启动的完整流程是什么？
Linux 启动主要分为以下几个阶段：
1. BIOS/UEFI：服务器通电后进行硬件自检，初始化硬件。
2. Bootloader：加载 GRUB 引导程序。
3. Kernel：加载 Linux 内核，初始化硬件设备和内存管理。
4. Init：启动 systemd（PID 为 1），初始化系统服务。
5. 系统服务：根据配置启动网络、SSH、数据库等服务。
6. 登录：进入命令行或图形登录界面。

## 2、 Linux 常见运行级别有哪些？

> `init 运行级别`

| 运行级别 | 含义                         |
| -------- | ---------------------------- |
| 0        | 关机                         |
| 1        | 单用户模式                   |
| 2        | 多用户模式（发行版定义不同） |
| 3        | 多用户命令行模式             |
| 4        | 自定义                       |
| 5        | 图形界面                     |
| 6        | 重启                         |

## 3、systemd 如何管理服务？
> 编写 `.service` 文件定义服务的启动命令、运行用户、工作目录、重启策略等配置，执行`systemctl daemon-reload`重载配置，在执行`systemctl start 服务`。

## 4、如何查看 Linux 系统 CPU、内存、磁盘和网络使用情况？

| 资源     | 常用命令            |
| -------- | ------------------- |
| CPU      | top、mpstat、vmstat |
| 内存     | free、top、vmstat   |
| 磁盘空间 | df、du              |
| 磁盘 IO  | iostat、iotop       |
| 网络流量 | sar、iftop、nload   |
| 网络连接 | ss、netstat         |


## 5、CPU 使用率 100%，你会如何排查？


首先使用 top 确认 CPU 是否真的达到 100%，观察用户态、内核态、I/O 等指标。

然后定位占用最高的进程：

```bash
top
ps aux --sort=-%cpu | head
```

找到 PID 后，进一步查看线程：

```bash
top -Hp PID
```

找到高 CPU 线程后：

- 普通 Linux 进程：使用 `strace、perf` 等工具分析。
- Java 进程：使用 `jstack` 查看线程堆栈。
- 容器进程：结合 `docker stats、docker top` 排查。

还需要检查业务日志、异常请求、程序死循环、系统中断等情况。

最后根据原因进行代码优化、流量限制或服务恢复，并持续观察 CPU 是否恢复正常。


## 6、如何看当前Linux系统有几颗物理CPU和每颗CPU的核数？  
> 答：在/proc（puoruake）/cpuinfo文件中查看，或使用命令：`nproc`进行查看；

## 7、查看系统负载有哪些？后面的三个数值表示什么含义呢？  
> 答：`top、w、uptime`； 其中`load average`即`系统负载`，三个数值分别表示`一分钟、五分钟、十五分钟`内系统的平均负载，即平均任务数。

## 8、uptime 负载数值高就一定代表 CPU 有问题吗？
例如：

```bash
load average: 8.00, 6.00, 4.00
```

如果服务器有 8 个逻辑 CPU，那么负载 8 可以作为一个参考基准。

但是负载高不一定是 CPU 问题，也可能是：

- 磁盘 IO 阻塞。
- 大量进程处于 D 状态。
- CPU 资源不足。
- 网络文件系统阻塞。

需要结合其他命令进行后续排查，例如：

```bash
nproc
vmstat 1
iostat -x 1
ps -eo state,pid,comm,wchan:32 | grep '^D'
```


## 9、Linux 内存使用率很高，如何判断是否存在内存泄漏？
首先查看内存整体情况：

```bash
free -h
top
```

找到内存占用较高的进程：

```bash
ps aux --sort=-%mem | head
```

查看具体进程内存：

```bash
cat /proc/PID/status
pmap -x PID
```

重点关注：

- RSS：进程实际驻留物理内存。
- VSZ：进程虚拟内存。
- Private Dirty：进程私有脏页等信息。

如果进程内存持续增长，并且业务负载恢复后仍不下降，就需要进一步分析是否存在内存泄漏。

可以结合：

- Java：jmap、jstat、MAT。
- C/C++：Valgrind、ASan。
- Python：tracemalloc、memory_profiler。

注意：Linux 使用内存较高不一定是内存泄漏，还要区分 Page Cache 和应用实际占用。


## 10、如何以交互式的方法将其文件中的所有abc字符串更换为ABC？  
> 答：`tr 或 sed`

## 11、简述下linux系统里的buffer和cache区别？  
- Buffer：主要用于缓存块设备相关的数据和元数据。
- Cache：主要用于缓存文件内容，加快文件读取。

## 12、如何查看系统中哪个进程占用 CPU 最高？
> **实时查看**：使用`top -c`命令，然后`Shift + P`，查看cpu占用最高的进程；
> **查看当前**：使用`ps aux --sort=-%cpu | head -10` 命令查看；

## 13、如何查看哪个进程占用内存最高？
> **实时查看**：使用`top -c`命令，然后`Shift + M`，查看内存占用最高的进程；
> **查看当前**：使用`ps aux --sort=-%mem | head -10` 命令查看；

查看详细内存：

```bash
pmap -x PID
```

查看进程状态：

```bash
cat /proc/PID/status
```

重点观察 RSS 和进程内存变化趋势。

## 14、如何查看这个进程在文件在那个目录下跑着？
> 使用`ll /proc/PID`进行查看；
> 如果是docker的，可以使用`ps -ef | grep 进程` 一直过滤到docker的id，在通过`docker ps -a | grep id`查看具体容器；

## 15、如何排查 Linux 磁盘空间不足？

第一步，查看磁盘使用情况：

```bash
df -Th
```

第二步，定位大目录：

```bash
du -xhd1 / 2>/dev/null | sort -hr | head
```

第三步，查找大文件：

```bash
find / -xdev -type f -size +1G -ls 2>/dev/null
```

第四步，检查日志是否过大：

```bash
du -sh /var/log/*
```

第五步，检查已删除但仍被进程占用的文件：

```bash
lsof +L1
```

如果确认是某个进程占用了已经删除的日志文件，可以通过安全地重启相关服务或关闭对应文件描述符释放空间。

最后制定日志轮转策略，避免磁盘再次被占满。

## 16、df -Th 显示磁盘已满，但是 du -sh 统计的空间不大，是什么原因？

主要原因有：

1. 文件已经删除，但进程仍然持有文件描述符。
2. 存在挂载点覆盖了原目录中的文件。
3. 文件系统元数据或预留空间占用。
4. 统计时权限不足，部分目录没有被计算。
5. inode 已经耗尽。

排查：

```bash
df -h
df -i
du -xhd1 /
lsof +L1
findmnt
```

其中最常见的是删除大日志文件后，进程没有释放文件描述符。

## 17、Linux 文件描述符是什么？如何查看和修改最大文件描述符？

文件描述符（FD）是 Linux 进程访问文件、Socket、管道等资源时使用的整数编号。

查看当前限制：

```bash
ulimit -n
ulimit -a
```

查看系统级限制：

```bash
cat /proc/sys/fs/file-max
cat /proc/sys/fs/file-nr
```

临时修改：

```bash
ulimit -n 65535
```

永久修改可以配置：

```bash
vim /etc/security/limits.conf
```

添加：

```bash
* soft nofile 65535
* hard nofile 65535
```

如果是 systemd 管理的服务，还需要检查服务配置：

```bash
[Service]
LimitNOFILE=65535
```

修改后重新加载并重启服务。

## 18、什么是僵尸进程？如何排查和处理？


> 僵尸进程是已经执行结束，但父进程还没有调用 wait 或 waitpid 回收其退出状态的进程。
> 它不再执行任务，但会保留进程表中的部分信息，这个就叫做 **僵尸进程**。

查看：

```bash
ps aux | grep ' Z '
ps -eo pid,ppid,stat,cmd | grep ' Z'
```

处理方法：

1. 找到僵尸进程的父进程 PPID。
2. 分析父进程为什么没有回收子进程。
3. 优先修复父进程的回收逻辑。
4. 必要时重启父进程，让 PID 1 接管并回收孤儿化的僵尸进程。

注意：不能直接通过 kill 杀死僵尸进程，因为它本身已经退出。

## 19、ps 查看系统进程时，有一列为STAT， 如果当前进程的stat为Ss 表示什么含义？如果为Z表示什么含义？  
> 答：S表示正在休眠；s表示主进程；Z表示僵尸进程。

## 20、什么是孤儿进程？

> 孤儿进程是父进程退出后，仍然运行的子进程。
> Linux 会将孤儿进程交由 PID 1 或相应的子进程收养机制接管。

查看命令：

```bash
ps -ef --forest
```

> 孤儿进程不一定是异常进程，例如某些守护进程就是通过后台运行方式实现的。

## 21、如何查看进程监听了哪些端口？

```bash
ss -lntp
netstat -anput
```

查看指定端口：

```bash
ss -lntp | grep ':8080'
netstat -lnput | grep "8080"
lsof -i :8080
```
查看 TCP、UDP：

```bash
ss -lntup
```

## 22、ss、netstat、lsof 有什么区别？


| 命令    | 主要用途                     |
| ------- | ---------------------------- |
| ss      | 查看 Socket 和网络连接       |
| netstat | 查看网络连接、路由、接口等   |
| lsof    | 查看进程打开的文件及网络资源 |

`ss` 相比传统 `netstat` 通常效率更高，也是现代 Linux 更推荐使用的工具。

## 23、Linux 如何查看系统日志？

主要有两种方式。

传统日志：

```bash
tail -f /var/log/messages
tail -f /var/log/syslog
```

不同发行版日志路径不同：

- CentOS：通常使用 `/var/log/messages`。
- Ubuntu：通常使用 `/var/log/syslog`。

systemd 日志：

```bash
journalctl -xe
journalctl -u nginx
journalctl -f
journalctl -b
```

查看上一次启动日志：

```bash
journalctl -b -1
```

## 24、如何排查服务器突然无法 SSH 登录？
按照以下步骤排查：

1. 检查连接服务器的那台机器网络是否通。
2. 检查 SSH 端口是否开放。
3. 检查 sshd 服务是否运行。
4. 检查防火墙规则。
5. 检查 SSH 配置文件。
6. 检查用户权限、密码和密钥。
7. 检查是否触发登录限制。

常用命令：

```bash
ping 服务器IP
nc -zv 服务器IP 22
telnet 服务器IP 22
systemctl status sshd
ss -lntp | grep ':22'
```

检查配置：

```bash
sshd -t
grep -E 'PermitRootLogin|PasswordAuthentication|Port' /etc/ssh/sshd_config
```

查看登录日志：

```bash
journalctl -u sshd
```

Ubuntu 还可以查看：

```bash
tail -f /var/log/auth.log
```

## 25、Linux 如何配置开机自启动？

使用 systemd：

```bash
systemctl enable nginx
```

取消开机启动：

```bash
systemctl disable nginx
```

立即启动并设置开机启动：

```bash
systemctl enable --now nginx
```


## 26、如何排查服务器突然重启的原因？


首先查看系统启动时间：

```bash
uptime
who -b
```

查看重启记录：

```bash
last -x | head -20
```

查看上一次启动的日志：

```bash
journalctl -b -1
```

重点检查：

- 是否人为执行 reboot 或 shutdown。
- 是否发生 Kernel Panic。
- 是否触发 OOM Killer。
- 是否发生硬件故障。
- 是否存在电源或宿主机异常。
- 是否有自动更新或定时任务触发重启。

查看 OOM：

```bash
journalctl -k -b -1 | grep -iE 'oom|killed process'
```

如果是物理服务器，还可以结合 IPMI、BMC 硬件日志进一步判断。



## 27、linux下设置DNS需要修改哪个配置文件？  
> 答：（1）在文件 /etc/resolv.conf 中设置DNS；（2）在文件 /etc/sysconfig/network-scripts/ifcfg-eth0 中设置DNS

## 28、如何备份某个用户的任务计划？  
> 答：将/var/spool/cron/目录下指定用户的任务计划拷贝到备份目录`cron_bak/`下即可

## 29、任务计划格式中，前面5个数字分表表示什么含义？  
> 答：依次表示：分、时、日、月、周

## 30、某个账号登陆linux后，系统会在哪些日志文件中记录相关信息？  
> 答：用户身份验证过程记录在/var/log/secure（sekuer）中，登录成功的信息记录在/var/log/wtmp。

## 31、网卡或者硬盘有问题时，可以通过使用哪个命令查看相关信息？  
> 答：使用命令dmesg

## 32、如何查看当前系统有几块盘？磁盘的使用率和磁盘io的读写使用情况用什么工具可以查看？  
> 答：lsblk 、df -Th 、iostat -xdm 1 # 一般会有个经验值，比如，ioutil要小于80%， svctm要小于2ms。

## 33、LVM新增磁盘扩容过程

> 1. 创建物理卷并添加卷组  
> 2. 添加到逻辑卷  
> 3. 现在，逻辑卷已经扩展，你需要调整文件系统的大小以扩展逻辑卷内的空间

## 34、什么是文件句柄？

*   文件句柄是操作系统用来标识和管理打开文件的抽象概念。它是一个整数或指针，程序通过它来访问文件。
*   在 Linux/Unix 系统中，文件句柄通常是一个非负整数（文件描述符，File Descriptor）。
*   在 Windows 系统中，文件句柄是一个指针（HANDLE）。


## 35、grep 的常用选项有哪些？

*   \-i：忽略大小写。
*   \-v：反向匹配，输出不匹配的行。
*   \-r：递归搜索目录中的文件。
*   \-n：显示匹配行的行号。
*   \-c：统计匹配的行数。
*   \-E：支持扩展正则表达式（等同于 egrep）。

## 36、如何使用 grep 递归搜索目录？  
> grep -r "pattern" /path/to/dir

## 37、如何使用 grep 统计匹配的行数？  
> grep -c "pattern" file.txt

## 38、如何使用 awk 打印文件的某一列？  
> awk '{ print $1 }' file.txt

## 39、如何使用 awk 计算某一列的总和？  
> awk '{ sum += $1 } END { print sum }' file.txt

## 40、如何使用 awk 设置字段分隔符？  
> awk -F':' '{ print $1 }' /etc/passwd

## 41、sed 的基本语法是什么？  
答：sed 's/old/new/' file.txt

*   s：替换命令。
*   old：被替换的内容。
*   new：替换后的内容。

## 42、如何将文件中的 "foo" 替换为 "bar"。？  
> sed 's/foo/bar/' file.txt

## 43、如何使用 sed 删除文件中的第 5 行内容？  
> sed '5d' file.txt

## 44、如何使用 sed 替换文件中的所有匹配内容？  
> 使用 g 标志 --- sed 's/foo/bar/g' file.txt

## 45、iptables 与 firewalld/nftables 有什么区别？

*   iptables：传统的 Linux 防火墙工具，直接操作内核 netfilter
*   firewalld：动态防火墙管理器，底层使用 iptables 或 nftables

## 46、iptables 有哪几个内置表？各自的作用是什么？

*   filter 表：默认表，用于数据包过滤（INPUT/OUTPUT/FORWARD）
*   nat 表：网络地址转换（PREROUTING/POSTROUTING/OUTPUT）
*   mangle 表：特殊数据包修改（所有链）
*   raw 表：连接跟踪豁免（PREROUTING/OUTPUT）
*   security 表：SELinux 相关标记（较少使用）

## 47、解释 iptables 的默认链及其数据流

*   PREROUTING：数据包进入路由决策前
*   INPUT：目标为本机的数据包
*   FORWARD：需要转发的数据包
*   OUTPUT：本机产生的数据包
*   POSTROUTING：数据包离开路由决策后

## 48、如何查看当前的 iptables 规则？

*   iptables -L -n -v # 查看 filter 表规则
*   iptables -t nat -L -n -v # 查看 nat 表规则

## 49、如何保存和恢复 iptables 规则？

*   保存规则（取决于发行版）：iptables-save > /etc/iptables.rules
*   恢复规则：iptables-restore < /etc/iptables.rules 或 service iptables save # RHEL/CentOS

## 50、如何解决 NFS 挂载失败的问题  
答：

*   检查网络连接和防火墙设置。
*   确保 NFS 服务正在运行。
*   检查 /etc/exports 文件配置是否正确。
*   查看日志文件（如 /var/log/messages 或 /var/log/syslog）。

## 51、NFS 的默认端口是什么？  
答案：

*   portmapper：111（TCP/UDP）。
*   NFS：2049（TCP/UDP）。
*   mountd：动态分配（可通过 rpcinfo -p 查看）。

## 52、NFS 与 SMB/CIFS 的区别是什么？  
答案：​

*   NFS：主要用于 Unix/Linux 系统，性能较高。
*   SMB/CIFS：主要用于 Windows 系统，支持更多功能（如文件锁定、打印服务）。

## 53、如何限制 NFS 客户端的访问？  
答案：在 /etc/exports 文件中指定允许访问的 IP 或网段。例如 /shared\_dir 192.168.1.10(rw)

## 54、查找`/data`目录下最近 24 小时修改过的文件。


```bash
find /data -type f -mmin -1440
```

如果只需要最近两天：

```bash
find /data -type f -mtime -2
```

`-mmin` 以分钟为单位，`-mtime` 以 24 小时周期为单位。

## 55、如何按日期自动清理日志？

优先使用 `logrotate` 配置轮转、压缩和保留数量。

临时清理文件时，先预览再删除：

```bash
find /path -type f -name '*.log' -mtime +N -print
find /path -type f -name '*.log' -mtime +N -delete
```

明确按修改时间还是文件名日期清理，不要删除仍被进程写入的文件。

## 56、Crontab 定时任务不执行时如何排查？

检查以下内容：

- `crontab -l` 是否存在任务。
- cron 服务是否运行。
- 系统日志是否有执行错误。
- 脚本权限和 shebang 是否正确。
- 脚本是否使用绝对路径。
- 环境变量和 `PATH` 是否可用。
- 时区和系统时间是否正确。
- 锁文件是否导致任务无法重入。

Cron 的 `PATH` 通常较短，建议使用绝对路径，并将输出重定向到日志。
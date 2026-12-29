---
title: Ansible常见面试题
icon: circle-info
order: 1
category:
  - 面试题
tag:
  - Ansible常见面试题
  - 运维
date: 2026-02-07
isOriginal: true
pageview: true
article: false
breadcrumb: false
comment: true
---

## 1、Ansible 常用模块有哪些？各有什么作用？

- `ping`：测试主机连通性。
- `setup`：收集目标主机的 Facts 信息。
- `command`：执行简单命令，默认模块，不经过 shell，不支持管道、重定向和变量。
- `shell`：通过 `/bin/sh` 执行复杂 shell 命令，支持管道、重定向和变量引用。
- `copy`：复制文件到远程主机，支持备份和权限设置。
- `template`：基于 Jinja2 模板复制文件，支持变量替换。
- `file`：管理文件属性，包括权限、属主、属组和状态。
- `yum`、`apt`、`package`：管理软件包，支持安装、卸载和更新。
- `service`、`systemd`：管理系统服务及开机自启状态。
- `user`、`group`：管理用户和用户组。
- `fetch`：从远程主机拉取文件到本地。
- `lineinfile`、`replace`：修改文件内容，替换特定行或字符串。
- `unarchive`：解压文件，支持远程解压或上传本地压缩包后解压。
- `git`：从 Git 仓库克隆代码。
- `cron`：管理定时任务。
- `mount`：管理挂载点。
- `get_url`：下载远程文件。
- `uri`：访问 HTTP 服务。
- `wait_for`：等待端口、文件或服务就绪。
- `debug`：调试输出，打印变量信息。

优先使用专用且幂等的模块；确有 shell 能力需求时再使用 `shell`。

## 2、什么是 Playbook？主要由哪些部分组成？

Playbook 是 Ansible 的配置、部署和编排语言，使用 YAML 格式编写。

核心组成：

- `Hosts`：目标主机或主机组。
- `Variables`：变量定义。
- `Tasks`：具体执行的任务列表。
- `Handlers`：由任务通过 `notify` 触发，用于重启服务等操作。
- `Roles`：用于代码复用和结构化组织。

Playbook 具有幂等性和声明式特征，即多次执行应保持期望状态而不产生重复变更。

## 3、`shell` 模块与 `command` 模块有什么区别？

| 特性 | `command` 模块 | `shell` 模块 |
| --- | --- | --- |
| 默认模块 | 是 | 否 |
| 执行方式 | 直接执行，不经过 shell | 通过 `/bin/sh` 执行 |
| 管道和重定向 | 不支持 `>`、`>>`、`|`、`;`、`&` | 支持 |
| 环境变量 | 不支持 `$HOME`、`$PATH` 等 shell 展开 | 支持 |
| 安全性 | 更高，可避免 shell 注入 | 较低，需谨慎处理变量 |
| 适用场景 | 简单命令，如 `ls`、`cat` | 管道、重定向和复杂脚本 |

能用 `command` 完成时优先使用，避免不必要的 shell 注入风险。

## 4、Ansible Ad-hoc 和 Playbook 有什么区别？

Ad-hoc 用于临时执行单条任务，例如：

```bash
ansible web -m ping
ansible web -m copy -a "src=file dest=/tmp/file"
```

Playbook 使用 YAML 描述多步骤任务、变量、条件、循环和 Handler，适合可复用的自动化。生产变更通常使用 Playbook，并先进行语法检查、预览和小范围验证。

## 5、如何让 1000 台机器串行收集内核版本？

将配置文件中的 `forks` 参数改为 `1`：

```ini
# ansible.cfg
[defaults]
forks = 1
```

默认并发是 5 台，`forks=1` 表示一台执行完成后再执行下一台。大量主机也可以使用动态库存、标签分组、`ansible-pull` 或 Facts 缓存优化。

收集内核版本的 Playbook 示例：

```yaml
- hosts: all
  gather_facts: yes
  tasks:
    - name: 收集内核版本
      debug:
        msg: "Kernel: {{ ansible_kernel }}"
```

串行执行适合降低系统负载尖峰，但执行时间会明显增加。

## 6、如何收集目标主机的 Facts 系统信息？

使用 `setup` 模块：

```bash
ansible all -m setup
ansible all -m setup -a "filter=ansible_*_mb"
ansible all -m setup -a "filter=ansible_default_ipv4"
```

在 Playbook 中默认会自动收集 Facts，也可以显式声明：

```yaml
- hosts: all
  gather_facts: yes
  tasks:
    - debug:
        var: ansible_facts
```

常用 Facts：

- `ansible_hostname`：主机名。
- `ansible_distribution`：发行版。
- `ansible_distribution_version`：系统版本。
- `ansible_kernel`：内核版本。
- `ansible_default_ipv4.address`：默认 IP 地址。
- `ansible_memtotal_mb`：内存总量。
- `ansible_processor_vcpus`：CPU 核数。

针对大量主机，可以启用 Facts 缓存：

```ini
[defaults]
gathering = smart
fact_caching = jsonfile
fact_caching_connection = /tmp/ansible_facts_cache
fact_caching_timeout = 3600
```

## 7、如何调试 Ansible Playbook？

语法检查：

```bash
ansible-playbook playbook.yml --syntax-check
```

模拟运行：

```bash
ansible-playbook playbook.yml --check
ansible-playbook playbook.yml --check --diff
```

单步执行：

```bash
ansible-playbook playbook.yml --step
```

限制主机范围：

```bash
ansible-playbook playbook.yml --limit host1
```

详细输出：

```bash
ansible-playbook playbook.yml -v
ansible-playbook playbook.yml -vv
ansible-playbook playbook.yml -vvv
ansible-playbook playbook.yml -vvvv
```

使用 `debug` 模块查看变量：

```yaml
- debug:
    var: variable_name
- debug:
    msg: "Current value is {{ variable_name }}"
```

## 8、Ansible 的 Role 目录结构是什么？

```text
roles/
└── nginx/
    ├── tasks/          # 主任务列表（main.yml）
    ├── handlers/       # 触发器（main.yml）
    ├── templates/      # Jinja2 模板
    ├── files/          # 静态文件
    ├── vars/           # 高优先级变量
    ├── defaults/       # 默认变量
    ├── meta/           # 依赖关系
    └── library/        # 自定义模块
```

## 9、Ansible 如何实现幂等性？

幂等性表示重复执行后，系统最终状态不继续变化。大部分专用模块天然支持幂等性：

- `package`：确保软件处于目标版本。
- `service`：确保服务处于目标状态。
- `file`：确保目录和文件属性正确。
- `copy`、`template`：内容未变化时不更新目标文件。

使用状态检查参数避免重复执行，例如：

```yaml
- name: 下载脚本
  get_url:
    url: https://example.com/install.sh
    dest: /tmp/install.sh
```

对于 `command` 和 `shell`，需要手动描述状态：

- 使用 `creates`：目标文件存在时不执行。
- 使用 `removes`：目标文件不存在时不执行。
- 使用 `changed_when`：定义何时算作变更。
- 使用 `failed_when`：定义何时算作失败。

## 10、Ansible 与 Puppet、Chef、SaltStack 有什么区别？

| 特性 | Ansible | Puppet | Chef | SaltStack |
| --- | --- | --- | --- | --- |
| 架构 | 无 Agent（SSH） | C/S 架构 | C/S 架构 | C/S 或 SSH |
| 语言 | YAML | DSL | Ruby | YAML/Python |
| 学习曲线 | 低 | 高 | 高 | 中 |
| 执行速度 | 中等 | 快 | 快 | 快 |
| 适用场景 | 中小规模、临时任务 | 大规模、严格管控 | 复杂配置 | 大规模、实时 |

## 11、什么是 Ansible Galaxy？

Ansible Galaxy 是官方 Role 仓库，用于分享和下载社区编写的 Role。

```bash
ansible-galaxy install geerlingguy.nginx
ansible-galaxy install -r requirements.yml
```

## 12、如何实现多个服务器批量巡检？

维护主机清单，通过 SSH 密钥和 Ansible 执行统一脚本：

```bash
ansible all -m setup
ansible web -m shell -a "df -h"
ansible web -m shell -a "free -h"
```

每台主机输出结构化结果，控制端按主机归档，并区分连接失败、命令失败和指标异常。设置合理并发，避免巡检同时造成负载尖峰。

## 13、Ansible Inventory 如何管理不同环境？

按环境、业务和角色分组，例如 `test`、`prod`、`web`、`db`：

```text
inventory/
├── prod/
│   ├── hosts
│   └── group_vars/
└── test/
    ├── hosts
    └── group_vars/
```

- 公共变量放在 `group_vars`。
- 主机变量放在 `host_vars`。
- 生产环境使用独立 Inventory 和凭据。
- 执行前使用 `--list-hosts`、`--check`、`--diff` 预览。

## 14、Ansible 如何实现批量文件分发？

使用 `copy` 分发文件、`template` 分发 Jinja2 模板，并设置 `owner`、`group` 和 `mode`：

```yaml
- name: 分发配置文件
  template:
    src: nginx.conf.j2
    dest: /etc/nginx/nginx.conf
    owner: root
    group: root
    mode: "0644"
```

大文件可以放在制品仓库，由目标机下载。发布前备份，发布后校验 checksum、权限和服务状态，并通过 `serial` 分批执行。

## 17、Ansible 如何实现失败重试？

使用 `retries`、`delay` 和 `until` 等待暂时性条件：

```yaml
- name: 等待服务就绪
  uri:
    url: http://localhost:8080
    status_code: 200
  register: result
  retries: 5
  delay: 3
  until: result.status == 200
```

使用 `block`、`rescue` 和 `always` 组织异常处理：

```yaml
- block:
    - name: 执行发布
      command: /usr/local/bin/deploy
  rescue:
    - name: 执行回滚
      command: /usr/local/bin/rollback
  always:
    - name: 汇总执行结果
      debug:
        msg: "发布流程结束"
```

重试应针对暂时性故障，不应掩盖配置错误；发布任务还应设置失败终止、回滚和结果汇总。

## 15、Ansible 如何使用变量、模板和 Handler？

变量可来自 Inventory、`group_vars`、`host_vars`、Playbook、Role 和命令行：

```yaml
- hosts: web
  vars:
    nginx_port: 80
  tasks:
    - name: 渲染配置
      template:
        src: nginx.conf.j2
        dest: /etc/nginx/nginx.conf
      notify: 重启 nginx
  handlers:
    - name: 重启 nginx
      service:
        name: nginx
        state: restarted
```

`template` 使用 Jinja2 生成配置；`Handler` 由任务通知触发，通常用于配置变更后重启服务。应避免变量同名覆盖和无意义重启。

## 16、Ansible 如何实现滚动发布及失败隔离？

使用 `serial` 控制每批主机数量：

```yaml
- hosts: web
  serial: 2
  tasks:
    - name: 备份当前版本
      command: /usr/local/bin/backup
    - name: 更新应用
      command: /usr/local/bin/deploy
    - name: 健康检查
      uri:
        url: http://localhost:8080/health
        status_code: 200
```

发布流程应先从负载均衡摘除节点，再备份、更新、启动并健康检查，成功后恢复流量，再处理下一批。可以配合失败阈值停止发布，并确保剩余容量足够承载业务。

单台发布失败时，应先隔离失败节点并保留日志。每台主机保留上一版本，记录版本和状态；根据影响范围决定局部回滚或整批回滚。失败节点不应影响其他服务器继续执行。

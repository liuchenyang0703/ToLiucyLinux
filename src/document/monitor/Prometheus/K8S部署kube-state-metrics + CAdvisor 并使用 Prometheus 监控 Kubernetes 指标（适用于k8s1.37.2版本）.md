---
title: K8S部署kube-state-metrics + CAdvisor 并使用 Prometheus 监控 Kubernetes 指标（适用于k8s1.37.2版本）
icon: circle-info
order: 1
category:
  - Linux
  - Prometheus
  - Kubernetes
tag:
  - Linux
  - Prometheus
  - Kubernetes
  - kube-state-metrics
  - CAdvisor
  - 运维
date: 2026-12-21
isOriginal: true
pageview: true
article: true
breadcrumb: false
comment: true
---


>👨‍🎓**博主简介**
>
>&emsp;&emsp;🏅[CSDN博客专家](https://blog.csdn.net/liu_chen_yang?type=blog)
>&emsp;&emsp;🏅[云计算领域优质创作者](https://blog.csdn.net/liu_chen_yang?type=blog)
>&emsp;&emsp;🏅[华为云开发者社区专家博主](https://bbs.huaweicloud.com/community/usersnew/id_1661843828089234)
>&emsp;&emsp;🏅[阿里云开发者社区专家博主](https://developer.aliyun.com/profile/7yu26jk3lfqxg)
>💊**交流社区：**[运维交流社区](https://bbs.csdn.net/forums/lcy) 欢迎大家的加入！
>🐋 希望大家多多支持，我们一起进步！😄
>🎉如果文章对你有帮助的话，欢迎 点赞 👍🏻 评论 💬 收藏 ⭐️ 加关注+💗

---


![](https://gcore.jsdelivr.net/gh/liuchenyang0703/blog-images@main/images/20261222134037840.webp)

## 一、Prometheus 监控 k8s 方案及架构图


* **容器资源监控**：

> Kubernetes 的 kubelet 已经集成了 `cAdvisor`，无需额外部署独立的 cAdvisor 服务。
>
> 通过 kubelet 提供的 `/metrics/cadvisor` 接口，可以获取容器 CPU、内存、网络、磁盘 I/O 等资源使用指标。
>
> 本文采用 Prometheus Kubernetes 服务自动发现机制，通过 `role: node` 自动发现集群中的所有节点，并通过 HTTPS 访问各节点 kubelet 的 `10250` 端口采集容器资源指标。
>
> 当 Kubernetes 集群新增或删除节点时，Prometheus 会自动更新监控目标，无需手动修改节点 IP 地址及重新加载配置。

* **宿主机监控**：

> 使用 **node_exporter** 采集物理机 CPU、内存、磁盘、网络、系统负载等指标。
> 通过 `hostPort: 9100`暴露 `/metrics` 端点，Prometheus 通过 **Pull 模式** 抓取宿主机资源状态指标，存储到自身的 **时序数据库（TSDB）** 中，最后使用 Grafana 进行可视化展示。


* **集群对象监控**：


> 通过 **kube-state-metrics** 监听 Kubernetes API Server，将 Pod、Deployment、Node、Service、PVC 等 Kubernetes 资源对象的状态信息转换为 Prometheus 指标。
>
> 通过 `ClusterIP` 类型的 Service 暴露 `8080` 端口的 `/metrics` 接口，Prometheus 通过 Service DNS 域名进行指标采集，并将数据存储到自身的 **时序数据库（TSDB）** 中，最后使用 Grafana 进行可视化展示。
>
> 其中 `8080` 端口用于暴露 Kubernetes 资源对象指标，`8081` 端口用于暴露 kube-state-metrics 自身的运行指标。



* **Prometheus + Grafana + Alertmanager K8S 监控告警方案架构图**

> 端口中：
> `Node Exporter`默认端口为9100，可自行修改；
> `kube-state-metrics`端口默认是8080；
> `Cadvisor`依赖`kubelet 内置`默认端口为10250；

```mermaid
flowchart LR
    subgraph 数据采集["📊 数据采集层"]
        A1[Node Exporter<br/>主机指标]
        A2[kube-state-metrics<br/>K8s资源对象状态]
        A3[Cadvisor（kubelet 内置）<br/>容器指标]
    end

    subgraph 汇总["🔄 汇总层"]
        B[Prometheus<br/>服务发现 & 抓取]
    end

    subgraph 处理存储["💾 处理 & 存储层"]
        C[Prometheus TSDB<br/>时序数据库]
    end

    subgraph 告警层["🔔 告警处理层"]
        E[Alertmanager<br/>分组/去重/路由]
    end

    subgraph 展示["📈 展示层"]
        D[Grafana<br/>可视化面板]
    end


    A1 -->|Pull :9100/metrics| B
    A2 -->|Pull :8080/metrics| B
    A3 -->|Pull :10250 /metrics/cadvisor| B
    B -->|写入| C
    C -->|查询| D
    C -.->|Alert| E
    E -->|邮件/钉钉/Slack| 通知[告警通知]

    style 数据采集 fill:#e1f5fe
    style 汇总 fill:#fff3e0
    style 处理存储 fill:#e8f5e9
    style 告警层 fill:#ffccbc
    style 展示 fill:#fce4ec
```

## 二、Kubernetes监控指标
### 2.1 K8S 集群层面监控

| 监控指标 | 说明 | 应用场景 |
|---------|------|---------|
| **Node 资源利用率** | CPU、内存、磁盘、网络等硬件资源使用 | 节点负载评估、资源瓶颈定位 |
| **Node 数量** | 节点规模与资源利用率、业务负载的比例 | 成本核算、自动扩缩容策略 |
| **Pod 数量** | 各负载阶段下 Pod 与 Node 的分布关系 | 容量规划、服务器资源预估 |
| **资源对象状态** | Pod、Deployment、Service、Job、ConfigMap 等对象健康状态 | 集群健康度监控、故障排查 |

### 2.2 Pod 层面监控

| 监控指标 | 说明 | 数据来源 |
|---------|------|---------|
| **Pod 运行状态** | 正常 Running / 异常 Pending、CrashLoopBackOff、Failed 数量分布 | kube-state-metrics |
| **容器资源利用率** | Pod 及内部容器的 CPU、内存、网络、磁盘 IO 使用 | cadvisor |
| **应用性能指标** | 并发连接数、请求 QPS、响应延迟、错误率 | 应用埋点（Prometheus SDK） |

### 2.3 监控组件对照表

| 监控目标 | 采集组件 | 核心指标 | 部署方式 |
|---------|---------|---------|---------|
| **容器性能** | cadvisor | CPU、内存、网络、磁盘利用率 | kubelet 内置 |
| **Node 性能** | node-exporter | CPU、内存、磁盘、系统负载、硬件温度 | 二进制|
| **K8S 资源对象** | kube-state-metrics | Pod/Deployment/Service/Node 状态、副本数、重启次数 | Deployment |
| **应用自定义** | Prometheus SDK | 业务指标（订单量、接口延迟等） | 应用代码集成 |

### 2.4 Kubernetes 监控指标分层采集及告警架构
```mermaid
flowchart TB
    subgraph 应用层
        A[业务指标<br/>订单/QPS/延迟]
    end
    subgraph 容器层
        B[Pod 状态<br/>资源利用率]
    end
    subgraph 节点层
        C[Node 资源<br/>硬件状态]
    end
    subgraph 集群层
        D[K8S 对象<br/>Deployment/Service]
    end
    
    A -->|Prometheus SDK| 采集
    B -->|cadvisor| 采集
    C -->|node-exporter| 采集
    D -->|kube-state-metrics| 采集
    
    采集 -->|Prometheus| 存储[(TSDB)]
    
    style 应用层 fill:#ffccbc
    style 容器层 fill:#c5e1a5
    style 节点层 fill:#80deea
    style 集群层 fill:#fff59d
```


Prometheus 将采集到的监控指标存储至 TSDB 时序数据库中，通过 PromQL 查询引擎提供数据查询能力。

Grafana 通过 Prometheus API 获取监控数据并进行可视化展示；Prometheus 规则引擎根据预先配置的告警规则进行周期性计算，当满足告警条件时，将告警发送至 Alertmanager，由 Alertmanager 进行告警分组、去重、抑制及路由，最终通过相应的通知渠道发送告警信息。


```mermaid
flowchart TB
    subgraph Prometheus["Prometheus 数据处理层"]
        storage[(TSDB 时序数据库)]
        query[PromQL 查询引擎]
        rules[告警规则引擎]

        storage -->|读取数据| query
        query -->|周期性计算| rules
    end

    query -->|API 查询结果| 展示[Grafana<br/>可视化面板]
    rules -->|触发并发送告警| AM[Alertmanager<br/>分组/去重/抑制/路由]
    AM -->|告警通知| 通知渠道[邮件 / 企业微信 / 钉钉 / Slack]

    style Prometheus fill:#e8f5e9
    style 展示 fill:#fce4ec
    style AM fill:#ffccbc
    style 通知渠道 fill:#e1f5fe
```


## 三、部署 Prometheus 监控 kubernetes 资源所需服务


| 服务名称 | 版本 | 默认端口 | 对外访问端口 | 部署方式 |
|---|---|---|---|---|
| Kubernetes | v1.37.2 | 6443 | 6443 | 二进制部署 |
| Prometheus | v3.16.0 | 9090 | 30090| 按实际部署方式配置 |
| node_exporter | v1.13.1 | 9100 | 9100 |  DaemonSet |
| kube-state-metrics | v2.21.0 | 8080、8081 | /| Deployment |
| cAdvisor | kubelet 内置 | 10250 | /| 无需额外部署 |

> 需注意：
> * **镜像版本**：本文使用 `Kubernetes v1.37.2` 和 `kube-state-metrics v2.21.0` 进行部署。其他 Kubernetes 版本请参考 `kube-state-metrics` 官方版本兼容性说明，选择对应的镜像版本。
> * **网络及端口**：如果Prometheus是在k8s中部署的，网络模式都可以采用`ClusterIP`方式，在Prometheus配置中填写`svc域名:port`即可；
> * **cAdvisor** 直接使用 kubelet 内置功能。
> * Prometheus 采用 Kubernetes 服务自动发现机制，自动获取各节点的 cAdvisor 监控指标。
> * 本文的动态发现配置以 Prometheus 部署在 Kubernetes 集群内部为例。
### 3.1 创建监控所需namespace
```bash
kubectl create namespace monitoring
```

### 3.2 部署node_exporter

* 二进制部署node_exporter（需每台被监控端都部署）
> 二进制方式部署`node_exporter`服务可参考：[【Linux】Prometheus + Grafana 的部署及介绍（亲测无问题）](https://blog.csdn.net/liu_chen_yang/article/details/131049402) 第四、五步；

* k8s部署node_exporter（采用DaemonSet方式部署，每个节点都会自动部署一个）
> k8s方式部署`node_exporter`服务可参考：[k8s部署Prometheus + node_exporter + Grafana + Alertmanager](https://liucy.blog.csdn.net/article/details/155443737)第三步；
### 3.3 部署 kube-state-metrics
> `kube-state-metrics`  是一个 **K8s 集群级别的监控代理**，通过监听 **API Server** 实时获取资源对象（Pod、Deployment、Node、PVC 等）的状态信息，并将其转换为 **Prometheus 格式的指标**暴露出来。

* `vi kube-state-metrics.yaml`
```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: kube-state-metrics
rules:
- apiGroups: [""]
  resources: ["nodes", "pods", "services", "resourcequotas", "replicationcontrollers", "limitranges", "persistentvolumeclaims", "persistentvolumes", "namespaces", "endpoints", "secrets", "configmaps"]
  verbs: ["list", "watch"]
- apiGroups: ["apps"]
  resources: ["statefulsets", "daemonsets", "deployments", "replicasets"]
  verbs: ["list", "watch"]
- apiGroups: ["batch"]
  resources: ["cronjobs", "jobs"]
  verbs: ["list", "watch"]
- apiGroups: ["autoscaling"]
  resources: ["horizontalpodautoscalers"]
  verbs: ["list", "watch"]
- apiGroups: ["policy"]
  resources: ["poddisruptionbudgets"]
  verbs: ["list", "watch"]
- apiGroups: ["certificates.k8s.io"]
  resources: ["certificatesigningrequests"]
  verbs: ["list", "watch"]
- apiGroups: ["storage.k8s.io"]
  resources: ["storageclasses", "volumeattachments"]
  verbs: ["list", "watch"]
- apiGroups: ["admissionregistration.k8s.io"]
  resources: ["mutatingwebhookconfigurations", "validatingwebhookconfigurations"]
  verbs: ["list", "watch"]
- apiGroups: ["networking.k8s.io"]
  resources: ["networkpolicies", "ingresses"]
  verbs: ["list", "watch"]
- apiGroups: ["coordination.k8s.io"]
  resources: ["leases"]
  verbs: ["list", "watch"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRoleBinding
metadata:
  name: kube-state-metrics
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: kube-state-metrics
subjects:
- kind: ServiceAccount
  name: kube-state-metrics
  namespace: monitoring
---
apiVersion: v1
kind: ServiceAccount
metadata:
  name: kube-state-metrics
  namespace: monitoring
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: kube-state-metrics
  namespace: monitoring
spec:
  replicas: 1
  selector:
    matchLabels:
      app: kube-state-metrics
  template:
    metadata:
      labels:
        app: kube-state-metrics
    spec:
      serviceAccountName: kube-state-metrics
      containers:
      - name: kube-state-metrics
        image: registry.k8s.io/kube-state-metrics/kube-state-metrics:v2.21.0
        ports:
        - containerPort: 8080
          name: http-metrics
        - containerPort: 8081
          name: telemetry
        livenessProbe:
          httpGet:
            path: /healthz
            port: 8080
          initialDelaySeconds: 5
          timeoutSeconds: 5
        readinessProbe:
          httpGet:
            path: /healthz  
            port: 8080      
          initialDelaySeconds: 5
          timeoutSeconds: 5
        resources:          
          requests:
            memory: "100Mi"
            cpu: "100m"
          limits:
            memory: "200Mi"
            cpu: "200m"
---
apiVersion: v1
kind: Service
metadata:
  name: kube-state-metrics
  namespace: monitoring
spec:
  type: ClusterIP
  ports:
  - name: http-metrics
    port: 8080
    targetPort: http-metrics
  - name: telemetry
    port: 8081
    targetPort: telemetry
  selector:
    app: kube-state-metrics
```

此 YAML 文件包含了部署 kube-state-metrics 所需的全部资源对象，共 5 个部分，使用`---`进行分割资源对象：
1. **ClusterRole**（集群角色）
2. **ClusterRoleBinding**（集群角色绑定）
3. **ServiceAccount**（服务账户）
4. **Deployment**（部署）
5. **Service**（服务）


* 创建并启动服务

```bash
kubectl apply -f kube-state-metrics.yaml
```
* 验证

```bash
# 查看 Pod 状态（状态为1/1则为运行成功）
kubectl get pods -n monitoring -l app=kube-state-metrics -o wide

# 查看日志确认无权限错误
kubectl logs -n monitoring kube-state-metrics-<pod名称后缀>

------------------------------------------------------------------------------

# 获取 kube-state-metrics 的 ClusterIP
SVC_IP=$(kubectl get svc kube-state-metrics -n monitoring -o jsonpath='{.spec.clusterIP}')

# 测试 metrics 接口
curl http://${SVC_IP}:8080/metrics

# 查看指标类型数量（正常会有150-200多个）
curl -s http://${SVC_IP}:8080/metrics | grep -c "^# TYPE"

# 查看节点信息
curl -s http://${SVC_IP}:8080/metrics | grep "^kube_node_info"

# 查看 Deployment 副本数量
curl -s http://${SVC_IP}:8080/metrics | grep "^kube_deployment_spec_replicas"

# 查看服务就绪状态
curl http://${SVC_IP}:8081/readyz
```
### 3.4 使用 Kubernetes 内置 cAdvisor 监控容器资源

#### 3.4.1 cAdvisor 介绍

cAdvisor（Container Advisor）是一款由 Google 开源的容器资源监控工具，主要用于采集容器运行过程中产生的资源使用情况。

cAdvisor 可以采集以下监控指标：

| 监控类型 | 监控内容 |
|---|---|
| CPU | CPU 使用量、CPU 节流情况 |
| 内存 | 内存使用量、工作集内存、RSS、缓存 |
| 网络 | 网络接收流量、发送流量、丢包、错误包 |
| 磁盘 | 文件系统使用量、磁盘读写情况 |
| 容器 | 容器启动时间、资源限制等 |

实际可获取的指标与 Kubernetes 版本、容器运行时、操作系统及 cgroup 配置有关。

Kubernetes 的 kubelet 已经集成了 cAdvisor，因此无需单独部署 cAdvisor 服务。

#### 3.4.2 内置 cAdvisor 与独立部署 cAdvisor 的区别

| 对比项 | kubelet 内置 cAdvisor | 独立部署 cAdvisor |
|---|---|---|
| 部署方式 | kubelet 自带 | DaemonSet |
| 是否需要额外镜像 | 否 | 是 |
| 是否需要额外 Pod | 否 | 是 |
| 默认端口 | 10250 | 8080 |
| 指标接口 | /metrics/cadvisor | /metrics |
| 宿主机目录挂载 | 无需额外配置 | 需要 |
| 特权容器 | 无需额外配置 | 通常需要 |
| Kubernetes 标签 | 原生支持 | 部分环境需要转换 |
| Prometheus 自动发现 | 支持 | 支持 |
| 独立升级版本 | 不支持 | 支持 |
| 自定义采集参数 | 受限 | 灵活 |
| 后期维护成本 | 较低 | 相对较高 |

本文采用 Kubernetes 内置 cAdvisor 进行容器资源监控。

#### 3.4.3 查看 Kubernetes 节点信息

```bash
kubectl get nodes -o wide
```

本文集群节点规划如下：

| 主机名称 | IP 地址 | 角色 |
|---|---|---|
| k8s-master | 192.168.1.200| Master |
| k8s-node1 |192.168.1.201| Node |
| k8s-node2 | 192.168.1.202 | Node |

#### 3.4.4 查看 kubelet 监控接口

kubelet 默认使用 HTTPS 协议的 10250 端口提供监控接口。

在任意 Kubernetes 节点执行：

```bash
ss -lntp | grep 10250
```

kubelet 常用监控接口如下：

| 接口路径 | 作用 |
|---|---|
| /metrics | kubelet 自身运行指标 |
| /metrics/cadvisor | Pod、容器资源使用指标 |
| /metrics/resource | 节点及 Pod、容器资源用量指标 |
| /metrics/probes | 容器健康检查指标 |

本文主要使用 `/metrics/cadvisor` 接口。

#### 3.4.5 验证内置 cAdvisor 是否正常

在 master 节点通过 kubectl 访问 API Server 代理接口进行验证。

* 查看 cAdvisor 指标

```bash
kubectl get --raw /api/v1/nodes/k8s-node1/proxy/metrics/cadvisor | head -30
```

![](https://gcore.jsdelivr.net/gh/liuchenyang0703/blog-images@main/images/20261222134059473.png)


* 查看容器 CPU 使用情况

```bash
kubectl get --raw /api/v1/nodes/k8s-node1/proxy/metrics/cadvisor \
  | grep '^container_cpu_usage_seconds_total' | head
```

![](https://gcore.jsdelivr.net/gh/liuchenyang0703/blog-images@main/images/20261222134101312.png)


* 查看容器内存使用情况

```bash
kubectl get --raw /api/v1/nodes/k8s-node1/proxy/metrics/cadvisor \
  | grep '^container_memory_working_set_bytes' | head
```
![](https://gcore.jsdelivr.net/gh/liuchenyang0703/blog-images@main/images/20261222134112544.png)

* 查看容器网络接收流量

```bash
kubectl get --raw /api/v1/nodes/k8s-node1/proxy/metrics/cadvisor \
  | grep '^container_network_receive_bytes_total' | head
```
![](https://gcore.jsdelivr.net/gh/liuchenyang0703/blog-images@main/images/20261222134103925.png)


* 查看容器网络发送流量

```bash
kubectl get --raw /api/v1/nodes/k8s-node1/proxy/metrics/cadvisor \
  | grep '^container_network_transmit_bytes_total' | head
```
![](https://gcore.jsdelivr.net/gh/liuchenyang0703/blog-images@main/images/20261222134124435.png)

* 查看容器文件系统使用情况

```bash
kubectl get --raw /api/v1/nodes/k8s-node1/proxy/metrics/cadvisor \
  | grep '^container_fs_usage_bytes' | head
```
![](https://gcore.jsdelivr.net/gh/liuchenyang0703/blog-images@main/images/20261222134126855.png)

* 批量检查集群中所有节点的 cAdvisor 指标

```bash
for node in $(kubectl get nodes -o jsonpath='{.items[*].metadata.name}')
do
    echo "========== ${node} =========="

    kubectl get --raw "/api/v1/nodes/${node}/proxy/metrics/cadvisor" \
      | grep -E '^container_cpu_usage_seconds_total|^container_memory_working_set_bytes|^container_network_receive_bytes_total' \
      | awk -F'{' '{print $1}' \
      | sort | uniq -c
done
```

正常情况下，可以查看到各节点对应的容器资源指标。

![](https://gcore.jsdelivr.net/gh/liuchenyang0703/blog-images@main/images/20261222134134892.png)


> 注意：
>
> * 此处使用 kubectl 通过 API Server 代理接口验证 cAdvisor 是否能够提供指标。
> * 后续 Prometheus 使用 Kubernetes 服务发现机制，直接访问 kubelet 的 10250 端口进行采集。
> * kubectl 能够访问接口，仅代表当前 kubectl 使用的账号拥有相应权限，仍需为 Prometheus 配置对应的 RBAC 权限。
> * 部分文件系统及网络指标可能因运行时或节点环境不同而有所区别。

#### 3.4.6 cAdvisor 常用监控指标

| 指标名称 | 指标说明 |
|---|---|
| container_cpu_usage_seconds_total | 容器累计 CPU 使用时间 |
| container_cpu_cfs_periods_total | CPU 调度周期总数 |
| container_cpu_cfs_throttled_periods_total | CPU 被限制的调度周期数 |
| container_cpu_cfs_throttled_seconds_total | CPU 被限制的累计时间 |
| container_memory_usage_bytes | 容器内存使用量 |
| container_memory_working_set_bytes | 容器工作集内存 |
| container_memory_rss | 容器常驻内存 |
| container_memory_cache | 容器缓存内存 |
| container_network_receive_bytes_total | 容器网络累计接收字节数 |
| container_network_transmit_bytes_total | 容器网络累计发送字节数 |
| container_network_receive_errors_total | 网络累计接收错误数 |
| container_network_transmit_errors_total | 网络累计发送错误数 |
| container_fs_usage_bytes | 容器文件系统使用量 |
| container_fs_reads_bytes_total | 文件系统累计读取字节数 |
| container_fs_writes_bytes_total | 文件系统累计写入字节数 |
| container_start_time_seconds | 容器启动时间戳 |

至此，Kubernetes 内置 cAdvisor 验证完成，接下来配置 Prometheus 自动发现并采集监控指标。


## 四、Prometheus 添加 K8s 集群监控目标配置

### 4.1 配置 Prometheus RBAC 权限

由于 Prometheus 需要通过 Kubernetes API Server 动态发现集群中的所有节点，并访问 kubelet 的 `/metrics/cadvisor` 接口，因此需要为 Prometheus 配置相应的 RBAC 权限。

#### 4.1.1 查看 Prometheus 使用的 ServiceAccount

```bash
kubectl get pods -n monitoring \
  -o custom-columns=NAME:.metadata.name,SERVICEACCOUNT:.spec.serviceAccountName
```

如果 Prometheus 使用 Deployment 部署，也可以通过以下命令查看：

```bash
kubectl get deployment prometheus -n monitoring \
  -o jsonpath='{.spec.template.spec.serviceAccountName}{"\n"}'
```

![](https://gcore.jsdelivr.net/gh/liuchenyang0703/blog-images@main/images/20261222134142540.png)

可以看到 `Prometheus` 使用的 ServiceAccount 为 `prometheus`，命名空间为 `monitoring`。

如果实际名称不同，需要修改下面 ClusterRoleBinding 中对应的 ServiceAccount 名称。

#### 4.1.2 创建 Prometheus 自动发现节点所需权限

* `vi prometheus-cadvisor-rbac.yaml`

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: prometheus-cadvisor
rules:
  # 获取 Kubernetes 节点信息，实现动态服务发现
  - apiGroups: [""]
    resources:
      - nodes
    verbs:
      - get
      - list
      - watch

  # 允许访问 kubelet 的 metrics 接口
  - apiGroups: [""]
    resources:
      - nodes/metrics
    verbs:
      - get

---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRoleBinding
metadata:
  name: prometheus-cadvisor
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: prometheus-cadvisor
subjects:
  - kind: ServiceAccount
    name: prometheus
    namespace: monitoring
```

应用配置：

```bash
kubectl apply -f prometheus-cadvisor-rbac.yaml
```

> 如果之前已经为 Prometheus 配置了以上权限，则无需重复创建。
>
> 此处单独创建 ClusterRole 和 ClusterRoleBinding，不会覆盖 Prometheus 原有的 RBAC 配置。

#### 4.1.3 验证 Prometheus 权限

```bash
kubectl auth can-i get nodes \
  --as=system:serviceaccount:monitoring:prometheus

kubectl auth can-i list nodes \
  --as=system:serviceaccount:monitoring:prometheus

kubectl auth can-i watch nodes \
  --as=system:serviceaccount:monitoring:prometheus

kubectl auth can-i get nodes --subresource=metrics \
  --as=system:serviceaccount:monitoring:prometheus
```

正常返回应该都是`yes`

![](https://gcore.jsdelivr.net/gh/liuchenyang0703/blog-images@main/images/20261222134145256.png)

### 4.2 Prometheus 添加监控配置
修改 Prometheus 的 `prometheus.yml` 配置文件，在原有的 `scrape_configs` 下添加以下监控任务。

* kube-state-metrics 采用 Service 域名方式采集。
* cAdvisor 采用 Kubernetes 服务自动发现方式采集。
* 自动获取 Kubernetes 集群中的所有节点。
* 自动使用节点注册地址及 kubelet 端口。
* 自动添加节点名称标签。
* 新增、删除 Kubernetes 节点时无需手动修改 Prometheus 配置。


```yaml
    # Kubernetes 资源对象监控
    - job_name: 'kube-state-metrics'
      static_configs:
        - targets: ['kube-state-metrics.monitoring.svc.cluster.local:8080']

    # Kubernetes 容器资源监控（内置 cAdvisor）
    - job_name: 'cadvisor'
      scheme: https
      metrics_path: /metrics/cadvisor

      # 跳过 kubelet HTTPS 服务端证书校验
      tls_config:
        insecure_skip_verify: true

      # 使用 Prometheus ServiceAccount Token 进行认证
      authorization:
        credentials_file: /var/run/secrets/kubernetes.io/serviceaccount/token

      # Kubernetes 动态发现所有节点
      kubernetes_sd_configs:
        - role: node

      # 添加节点名称标签
      relabel_configs:
        - source_labels: [__meta_kubernetes_node_name]
          target_label: node

        - source_labels: [__meta_kubernetes_node_name]
          target_label: instance
```
![](https://gcore.jsdelivr.net/gh/liuchenyang0703/blog-images@main/images/20261222134148298.png)





### 4.3 重载 Prometheus 配置
* 重新推送Prometheus配置

```bash
kubectl apply -f prometheus-config.yaml 
```

* 等待30s左右重载配置

> `localhost`可换为`IP`；

```bash
curl -X POST http://localhost:30090/-/reload
```

### 4.4 Prometheus 页面查看
> `http://192.168.1.200:30090/targets`

![](https://gcore.jsdelivr.net/gh/liuchenyang0703/blog-images@main/images/20261222134158563.png)
![](https://gcore.jsdelivr.net/gh/liuchenyang0703/blog-images@main/images/20261222134200141.png)



添加完成，检查PromQL是否支持查询k8s信息；

### 4.5 检查 Prometheus 是否支持 kubernetes 的 PromQL

> 在`Prometheus`页面的`Query`输入`kube`，只要可以出现`kube_*`并可以查出来就没问题；

![](https://gcore.jsdelivr.net/gh/liuchenyang0703/blog-images@main/images/20261222134208323.png)
![](https://gcore.jsdelivr.net/gh/liuchenyang0703/blog-images@main/images/20261222134209636.png)




## 五、常用K8s监控指标 PromQL 

### 5.1 常用指标

> 可查看：[【云原生】PromQL 常用内置指标](https://blog.csdn.net/liu_chen_yang/article/details/155569882#t60) 第 <font color=#00A3DC>十六、kubernetes 常用指标</font>

### 5.2 常用PromQL


#### 5.2.1 服务器层 (Node/基础设施)

```sql
# ========== CPU 监控 ==========

# CPU 使用率（按节点）
100 - (avg by(instance) (irate(node_cpu_seconds_total{mode="idle"}[5m])) * 100)

# CPU 各模式使用率分布（用户态/系统态/IO等待等）
avg by(instance, mode) (irate(node_cpu_seconds_total[5m])) * 100

# CPU 负载（1分钟/5分钟/15分钟）
node_load1 / on(instance) (count by(instance) (node_cpu_seconds_total{mode="idle"}) / 2)
node_load5
node_load15

# ========== 内存监控 ==========

# 内存使用率（推荐用 MemAvailable，更准确）
(1 - node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes) * 100

# 内存使用量（按节点）
node_memory_MemTotal_bytes - node_memory_MemAvailable_bytes

# Swap 使用率
(1 - node_memory_SwapFree_bytes / node_memory_SwapTotal_bytes) * 100

# ========== 磁盘监控 ==========

# 磁盘使用率（排除 tmpfs 等虚拟文件系统）
(1 - node_filesystem_avail_bytes{mountpoint!~"/boot|/run.*",fstype!~"tmpfs|rootfs"} / node_filesystem_size_bytes) * 100

# 磁盘 IO 利用率（读写时间占比）
irate(node_disk_io_time_seconds_total[5m]) * 100

# 磁盘吞吐量（读/写 MB/s）
irate(node_disk_read_bytes_total[5m]) / 1024 / 1024
irate(node_disk_written_bytes_total[5m]) / 1024 / 1024

# 磁盘 IOPS
irate(node_disk_reads_completed_total[5m])
irate(node_disk_writes_completed_total[5m])

# ========== 网络监控 ==========

# 网络带宽使用率（入站/出站 MB/s）
irate(node_network_receive_bytes_total{device!~"lo|veth.*|docker.*|flannel.*|cali.*"}[5m]) / 1024 / 1024
irate(node_network_transmit_bytes_total{device!~"lo|veth.*|docker.*|flannel.*|cali.*"}[5m]) / 1024 / 1024

# 网络错误包数
irate(node_network_receive_errs_total[5m])
irate(node_network_transmit_errs_total[5m])

# TCP 连接数
node_netstat_Tcp_CurrEstab
```

#### 5.2.2 容器资源层 (Container/Pod)

```sql
# ========== Pod CPU 监控 ==========

# Pod CPU 使用率（占 Request 百分比）
sum(rate(container_cpu_usage_seconds_total{image!="",pod!=""}[5m])) by (pod, namespace) 
/ 
sum(kube_pod_container_resource_requests{resource="cpu",container!="POD"}) by (pod, namespace) * 100

# Pod CPU 使用率（占 Limit 百分比）
sum(rate(container_cpu_usage_seconds_total{image!="",pod!=""}[5m])) by (pod, namespace) 
/ 
sum(kube_pod_container_resource_limits{resource="cpu",container!="POD"}) by (pod, namespace) * 100

# 容器 CPU 节流率（throttling，说明 CPU 被限制）
rate(container_cpu_cfs_throttled_seconds_total{image!=""}[5m])

# ========== Pod 内存监控 ==========

# Pod 内存使用量（Working Set，更准确）
sum(container_memory_working_set_bytes{image!="",pod!=""}) by (pod, namespace)

# Pod 内存使用率（占 Request 百分比）
sum(container_memory_working_set_bytes{image!="",pod!=""}) by (pod, namespace) 
/ 
sum(kube_pod_container_resource_requests{resource="memory",container!="POD"}) by (pod, namespace) * 100

# Pod 内存使用率（占 Limit 百分比）- OOM 预警关键指标
sum(container_memory_working_set_bytes{image!="",pod!=""}) by (pod, namespace) 
/ 
sum(kube_pod_container_resource_limits{resource="memory",container!="POD"}) by (pod, namespace) * 100

# 容器 OOM Kill 次数
increase(container_memory_failures_total{type="pgmajfault"}[10m])

# ========== 容器状态监控 ==========

# 容器重启次数（10分钟内变化）
increase(kube_pod_container_status_restarts_total[10m]) > 0

# 正在等待的容器（如镜像拉取中）
kube_pod_container_status_waiting_reason{reason=~"ImagePullBackOff|ErrImagePull|CrashLoopBackOff|ContainerCreating"}

# Pod 处于 Terminating 状态超过 5 分钟
time() - kube_pod_deletion_timestamp > 300 and kube_pod_status_phase{phase="Running"} == 1
```

#### 5.2.3 K8s 对象状态层 (调度/编排)

```sql
# ========== Pod 状态监控 ==========

# 各命名空间 Pending Pod 数量
sum(kube_pod_status_phase{phase="Pending"}) by (namespace)

# 各命名空间 Failed Pod 数量
sum(kube_pod_status_phase{phase="Failed"}) by (namespace)

# Unknown 状态 Pod（节点失联）
sum(kube_pod_status_phase{phase="Unknown"}) by (namespace)

# 非 Running 状态 Pod 列表
sum by (namespace, pod) (kube_pod_status_phase{phase=~"Pending|Failed|Unknown"} == 1)

# Pod 未就绪（Not Ready）
sum by (namespace, pod) (kube_pod_status_ready{condition="false"} == 1)

# ========== Deployment 监控 ==========

# Deployment 期望副本数与实际副本数差异
kube_deployment_spec_replicas - kube_deployment_status_replicas_available

# Deployment 更新进度（滚动更新中）
kube_deployment_status_observed_generation != kube_deployment_metadata_generation

# Deployment 健康状态（不可用副本 > 0）
kube_deployment_status_replicas_unavailable > 0

# ========== StatefulSet/DaemonSet 监控 ==========

# StatefulSet 副本缺失
kube_statefulset_replicas - kube_statefulset_status_replicas_ready

# DaemonSet 调度失败（期望 vs 实际）
kube_daemonset_status_desired_number_scheduled - kube_daemonset_status_current_number_scheduled

# DaemonSet 未就绪 Pod 数
kube_daemonset_status_number_unavailable > 0

# ========== Job/CronJob 监控 ==========

# Job 失败次数（最近1小时）
increase(kube_job_status_failed[1h]) > 0

# Job 执行时间（开始到现在）
time() - kube_job_status_start_time

# CronJob 下次调度时间监控
kube_cronjob_next_schedule_time - time() < 0  # 错过调度

# ========== HPA 监控 ==========

# HPA 当前副本数 vs 期望
kube_horizontalpodautoscaler_status_current_replicas != kube_horizontalpodautoscaler_status_desired_replicas

# HPA 达到最大副本数（扩容受限）
kube_horizontalpodautoscaler_status_current_replicas == kube_horizontalpodautoscaler_spec_max_replicas

# HPA 指标缺失（无法获取指标）
kube_horizontalpodautoscaler_status_condition{condition="ScalingActive",status="false"} == 1
```
#### 5.2.4 集群容量与资源规划层

```sql
# ========== 集群 CPU 容量规划 ==========

# CPU Request 使用率（集群整体，> 80% 需扩容）
sum(kube_pod_container_resource_requests{resource="cpu"})
/
sum(kube_node_status_allocatable{resource="cpu"}) * 100

# CPU Limit 使用率（防止 overcommit 过高）
sum(kube_pod_container_resource_limits{resource="cpu"})
/
sum(kube_node_status_allocatable{resource="cpu"}) * 100

# 可分配 CPU 剩余量（按节点）
kube_node_status_allocatable{resource="cpu"} - sum by (node) (kube_pod_container_resource_requests{resource="cpu"})

# ========== 集群内存容量规划 ==========

# Memory Request 使用率（集群整体）
sum(kube_pod_container_resource_requests{resource="memory"})
/
sum(kube_node_status_allocatable{resource="memory"}) * 100

# Memory Limit 使用率（危险指标，应 < 100%）
sum(kube_pod_container_resource_limits{resource="memory"})
/
sum(kube_node_status_allocatable{resource="memory"}) * 100

# 节点内存压力状态
kube_node_status_condition{condition="MemoryPressure",status="true"} == 1
kube_node_status_condition{condition="DiskPressure",status="true"} == 1
kube_node_status_condition{condition="PIDPressure",status="true"} == 1

# ========== Pod 资源分配合规性 ==========

# 未设置 CPU Limit 的容器（风险项）
count by (namespace, pod) (kube_pod_container_info{container!="POD"}) 
unless 
count by (namespace, pod) (kube_pod_container_resource_limits{resource="cpu"})

# 未设置内存 Limit 的容器（OOM 风险）
count by (namespace, pod) (kube_pod_container_info{container!="POD"}) 
unless 
count by (namespace, pod) (kube_pod_container_resource_limits{resource="memory"})

# 未设置 Request 的容器（调度风险）
count by (namespace, pod) (kube_pod_container_info{container!="POD"}) 
unless 
count by (namespace, pod) (kube_pod_container_resource_requests{resource="cpu"})
```

#### 5.2.5 K8s 核心组件监控 (Control Plane)

```sql
# ========== API Server 监控 ==========

# API Server QPS（按动词和资源）
sum(rate(apiserver_request_total[5m])) by (verb, resource)

# API Server 请求延迟（P99）
histogram_quantile(0.99, sum(rate(apiserver_request_duration_seconds_bucket{verb!~"WATCH|LIST"}[5m])) by (le, verb))

# API Server 错误率（5xx）
sum(rate(apiserver_request_total{code=~"5.."}[5m])) / sum(rate(apiserver_request_total[5m])) * 100

# ETCD 写延迟（磁盘 fsync）
histogram_quantile(0.99, sum(rate(etcd_disk_wal_fsync_duration_seconds_bucket[5m])) by (le))

# ETCD 空间使用率
(etcd_mvcc_db_total_size_in_bytes / etcd_server_quota_backend_bytes) * 100

# ========== Scheduler 监控 ==========

# 调度失败率
sum(rate(scheduler_schedule_attempts_total{result="unschedulable"}[5m]))

# 调度延迟（e2e）
histogram_quantile(0.99, sum(rate(scheduler_e2e_scheduling_duration_seconds_bucket[5m])) by (le))

# ========== Controller Manager 监控 ==========

# 工作队列深度（堆积情况）
workqueue_depth{name=~"kube-system.*"}

# 重试次数增加
increase(workqueue_retries_total[10m]) > 0
```

#### 5.2.6 存储层监控 (PVC/Storage)

```sql
# ========== PVC 监控 ==========

# PVC 使用率（需 kubelet_volume_stats 指标）
(kubelet_volume_stats_capacity_bytes - kubelet_volume_stats_available_bytes) / kubelet_volume_stats_capacity_bytes * 100

# PVC 剩余空间小于 10GB
kubelet_volume_stats_available_bytes / 1024 / 1024 / 1024 < 10

# 未绑定的 PVC（Pending 状态）
kube_persistentvolumeclaim_status_phase{phase="Pending"} == 1

# PV 可用状态监控
kube_persistentvolume_status_phase{phase=~"Failed|Released"} == 1

# ========== Storage Class 性能 ==========

# 存储操作延迟（如果有 CSI 指标）
histogram_quantile(0.95, sum(rate(csi_sidecar_operations_seconds_bucket[5m])) by (le, driver_name))
```

#### 5.2.7 网络与服务层 (Service/Ingress)

```sql
# ========== Service 监控 ==========

# Service Endpoint 可用性（Endpoint 为空）
kube_endpoint_address_available == 0 and kube_endpoint_address_not_ready > 0

# Service 无后端 Pod
kube_service_spec_type unless count by (service, namespace) (kube_endpoint_address_available > 0)

# ========== Ingress 监控（需 nginx-ingress 或类似） ==========

# Ingress 请求 QPS
sum(rate(nginx_ingress_controller_requests[5m])) by (ingress, status)

# Ingress 5xx 错误率
sum(rate(nginx_ingress_controller_requests{status=~"5.."}[5m])) by (ingress) 
/ 
sum(rate(nginx_ingress_controller_requests[5m])) by (ingress) * 100

# Ingress 上行/下行流量
sum(rate(nginx_ingress_controller_bytes_sent_bucket[5m])) by (ingress)
sum(rate(nginx_ingress_controller_request_size_bucket[5m])) by (ingress)

# Ingress 响应时间 P99
histogram_quantile(0.99, sum(rate(nginx_ingress_controller_request_duration_seconds_bucket[5m])) by (le, ingress))
```

## 六、 配置 Prometheus Kubernetes 常用告警规则
> 如下告警规则可根据自己实际情况进行修改，例如：我的k8s集群是使用二进制systemd方式部署的，如果您不是使用这种方式，可以更换为自己的部署方式监控；

* `vi kubernetes_rules.yml`

> **注意：**`severity`参数的值建议使用英文，这里为了演示采用了中文，如果需要用中文也可以，alertmanager配置中配置路由和静默等相关`severity`请更换为对应中文；
> * 严重: `critical`
> * 警告: `warning`

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: prometheus-kubernetes-rules-configmap
  namespace: monitoring
data:
  kubernetes_rules.yml: |
    groups:
    
      # =========================
      # 0) 基础服务状态（up）
      # =========================
      - name: 抓取指标服务状态
        rules:
    
          - alert: 抓取指标服务状态
            expr: up == 0
            for: 5m
            labels:
              severity: 严重
            annotations:
              summary: "IP为 {{ $labels.instance }} 的 {{ $labels.job }} 服务超过5分钟无法连接"
              description: "IP为 {{ $labels.instance }} 的 {{ $labels.job }} 服务超过5分钟无法连接，请检查服务状态"
    
      # =========================
      # 1) Kubernetes 核心服务（systemd）
      # =========================
      - name: kubernetes核心服务状态
        rules:
    
          - alert: docker服务宕机
            expr: node_systemd_unit_state{name="docker.service",state="active"} == 0
            for: 1m
            labels:
              severity: 严重
            annotations:
              summary: "IP为 {{ $labels.instance }} 的 docker 服务已停止"
              description: "IP为 {{ $labels.instance }} 的 docker 服务当前为非激活状态，请立即检查 Docker 服务状态。"
    
          - alert: containerd服务宕机
            expr: node_systemd_unit_state{name="containerd.service",state="active"} == 0
            for: 1m
            labels:
              severity: 严重
            annotations:
              summary: "IP为 {{ $labels.instance }} 的 containerd 服务已停止"
              description: "IP为 {{ $labels.instance }} 的 containerd 服务当前为非激活状态，请立即检查 containerd 服务状态。"
    
          - alert: etcd服务宕机
            expr: node_systemd_unit_state{name="etcd.service",state="active"} == 0
            for: 1m
            labels:
              severity: 严重
            annotations:
              summary: "IP为 {{ $labels.instance }} 的 etcd 服务已停止"
              description: "IP为 {{ $labels.instance }} 的 etcd 服务当前为非激活状态，请立即检查 etcd 及集群健康，防止数据不一致或集群无法选主。"
    
          - alert: kubeApiserver服务宕机
            expr: node_systemd_unit_state{name="kube-apiserver.service",state="active"} == 0
            for: 1m
            labels:
              severity: 严重
            annotations:
              summary: "IP为 {{ $labels.instance }} 的 kube-apiserver 服务已停止"
              description: "IP为 {{ $labels.instance }} 的 kube-apiserver 服务当前为非激活状态，将导致整个集群 API 不可用，请立即排查。"
    
          - alert: kubeControllerManager服务宕机
            expr: node_systemd_unit_state{name="kube-controller-manager.service",state="active"} == 0
            for: 1m
            labels:
              severity: 严重
            annotations:
              summary: "IP为 {{ $labels.instance }} 的 kube-controller-manager 服务已停止"
              description: "IP为 {{ $labels.instance }} 的 kube-controller-manager 服务当前为非激活状态，将导致副本控制器、节点控制器等无法工作，请立即修复。"
    
          - alert: kubeScheduler服务宕机
            expr: node_systemd_unit_state{name="kube-scheduler.service",state="active"} == 0
            for: 1m
            labels:
              severity: 严重
            annotations:
              summary: "IP为 {{ $labels.instance }} 的 kube-scheduler 服务已停止"
              description: "IP为 {{ $labels.instance }} 的 kube-scheduler 服务当前为非激活状态，将导致 Pod 无法被调度到新节点，请立即检查。"
    
          - alert: kubelet服务宕机
            expr: node_systemd_unit_state{name="kubelet.service",state="active"} == 0
            for: 1m
            labels:
              severity: 严重
            annotations:
              summary: "IP为 {{ $labels.instance }} 的 kubelet 服务已停止"
              description: "IP为 {{ $labels.instance }} 的 kubelet 服务当前为非激活状态，将导致该节点 Pod 生命周期无法管理，请立即恢复 kubelet。"
    
          - alert: kubeProxy服务宕机
            expr: node_systemd_unit_state{name="kube-proxy.service",state="active"} == 0
            for: 1m
            labels:
              severity: 严重
            annotations:
              summary: "IP为 {{ $labels.instance }} 的 kube-proxy 服务已停止"
              description: "IP为 {{ $labels.instance }} 的 kube-proxy 服务当前为非激活状态，将导致该节点服务流量无法转发，请立即检查。"
    
          - alert: chronyd服务宕机
            expr: node_systemd_unit_state{name=~"chronyd.service|chrony.service",state="active"} == 0
            for: 5m
            labels:
              severity: 警告
            annotations:
              summary: "IP为 {{ $labels.instance }} 的时间同步服务已停止"
              description: "时间不同步会引发证书校验、etcd 选主、日志对齐等问题，建议尽快恢复 chrony/ntp。"
    
      # =========================
      # 2) 节点资源与容量（带当前值）
      # =========================
      - name: 节点资源与容量
        rules:
    
          - alert: 节点CPU使用率过高
            expr: (1 - avg by (instance) (rate(node_cpu_seconds_total{mode="idle"}[5m]))) * 100 > 90
            for: 5m
            labels:
              severity: 警告
            annotations:
              summary: 'IP为 {{ $labels.instance }} 的 CPU 使用率过高'
              description: '当前CPU使用率为: {{ printf "%.2f" $value }}%，建议: 排查热点进程/Pod，或扩容节点资源。'
    
          - alert: 节点CPU使用率极高
            expr: (1 - avg by (instance) (rate(node_cpu_seconds_total{mode="idle"}[5m]))) * 100 > 97
            for: 5m
            labels:
              severity: 严重
            annotations:
              summary: 'IP为 {{ $labels.instance }} 的 CPU 使用率极高'
              description: '当前CPU使用率为: {{ printf "%.2f" $value }}%，建议: 立即定位热点，避免 kubelet/关键组件被拖慢。'
    
          - alert: 节点内存使用率过高
            expr: (1 - (node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes)) * 100 > 90
            for: 10m
            labels:
              severity: 警告
            annotations:
              summary: 'IP为 {{ $labels.instance }} 的内存使用率过高'
              description: '当前内存使用率为: {{ printf "%.2f" $value }}%，建议: 排查内存大户进程/Pod，必要时提升内存或调整限额。'
    
          - alert: 节点内存使用率极高
            expr: (1 - (node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes)) * 100 > 97
            for: 5m
            labels:
              severity: 严重
            annotations:
              summary: 'IP为 {{ $labels.instance }} 的内存压力极高'
              description: '当前内存使用率为: {{ printf "%.2f" $value }}%，建议: 高风险 OOM/驱逐，立即处理（释放内存/扩容/降载）。'
    
          - alert: 节点磁盘空间不足
            expr: (1 - node_filesystem_avail_bytes{fstype!~"tmpfs|overlay|squashfs|ramfs",mountpoint!="/media/cdrom"} / node_filesystem_size_bytes{fstype!~"tmpfs|overlay|squashfs|ramfs",mountpoint!="/media/cdrom"}) * 100 > 90
            for: 10m
            labels:
              severity: 警告
            annotations:
              summary: 'IP为 {{ $labels.instance }} 的磁盘使用率过高'
              description: '告警磁盘: {{ $labels.mountpoint }}；当前使用率: {{ printf "%.2f" $value }}%；建议: 清理日志/容器镜像/临时文件，或扩容磁盘。'
    
          - alert: 节点磁盘空间极低
            expr: (1 - node_filesystem_avail_bytes{fstype!~"tmpfs|overlay|squashfs|ramfs",mountpoint!="/media/cdrom"} / node_filesystem_size_bytes{fstype!~"tmpfs|overlay|squashfs|ramfs",mountpoint!="/media/cdrom"}) * 100 > 95
            for: 5m
            labels:
              severity: 严重
            annotations:
              summary: 'IP为 {{ $labels.instance }} 的磁盘使用率极高'
              description: '告警磁盘: {{ $labels.mountpoint }}；当前使用率: {{ printf "%.2f" $value }}%；建议: 立即处理，避免 kubelet/容器运行时写入失败导致节点异常。'
    
          - alert: 节点Inode不足
            expr: (1 - node_filesystem_files_free{fstype!~"tmpfs|overlay|squashfs|ramfs"} / node_filesystem_files{fstype!~"tmpfs|overlay|squashfs|ramfs"}) * 100 > 90
            for: 10m
            labels:
              severity: 警告
            annotations:
              summary: 'IP为 {{ $labels.instance }} 的 Inode 使用率过高'
              description: '告警磁盘: {{ $labels.mountpoint }}；当前Inode使用率: {{ printf "%.2f" $value }}%；建议: 清理小文件（日志/缓存/容器层），避免创建文件失败。'
    
          - alert: 节点负载过高
            expr: (node_load1 / count without(cpu, mode) (node_cpu_seconds_total{mode="idle"})) > 2
            for: 10m
            labels:
              severity: 警告
            annotations:
              summary: 'IP为 {{ $labels.instance }} 的系统负载过高'
              description: '当前 Load1/CPU核数为: {{ printf "%.2f" $value }}；建议: 可能存在 IO/CPU 饱和，排查 top、iostat、容器限流与磁盘问题。'
    
    
      # =========================
      # 3) 节点网络与系统资源（连接、句柄、错误包）
      # =========================
      - name: 节点网络与系统资源
        rules:
    
          - alert: 节点网络接收错误过多
            expr: rate(node_network_receive_errs_total{device!~"lo|veth.*|docker.*|cni.*|flannel.*|cali.*"}[5m]) > 10
            for: 10m
            labels:
              severity: 警告
            annotations:
              summary: 'IP为 {{ $labels.instance }} 的网络接收错误过多'
              description: '网卡: {{ $labels.device }}；当前每秒接收错误: {{ printf "%.2f" $value }}；建议: 排查物理链路/网卡驱动/丢包与交换机端口。'
    
          - alert: 节点网络发送错误过多
            expr: rate(node_network_transmit_errs_total{device!~"lo|veth.*|docker.*|cni.*|flannel.*|cali.*"}[5m]) > 10
            for: 10m
            labels:
              severity: 警告
            annotations:
              summary: 'IP为 {{ $labels.instance }} 的网络发送错误过多'
              description: '网卡: {{ $labels.device }}；当前每秒发送错误: {{ printf "%.2f" $value }}；建议: 排查链路质量/拥塞/驱动与 MTU 配置。'
    
          - alert: 节点conntrack使用率过高
            expr: (node_nf_conntrack_entries / node_nf_conntrack_entries_limit) * 100 > 80
            for: 10m
            labels:
              severity: 警告
            annotations:
              summary: 'IP为 {{ $labels.instance }} 的 conntrack 使用率过高'
              description: '当前使用率: {{ printf "%.2f" $value }}%；建议: 检查连接风暴/异常流量，必要时调大 nf_conntrack_max。'
    
          - alert: 节点文件句柄使用率过高
            expr: (node_filefd_allocated / node_filefd_maximum) * 100 > 80
            for: 10m
            labels:
              severity: 警告
            annotations:
              summary: 'IP为 {{ $labels.instance }} 的文件句柄使用率过高'
              description: '当前使用率: {{ printf "%.2f" $value }}%；建议: 排查打开文件数异常的进程/容器，必要时提升系统限制。'
    
    
      # ==================================================
      # 4) Pod/容器层（需要 kube-state-metrics）
      # ==================================================
      - name: Pod与容器状态
        rules:
    
          - alert: Pod崩溃循环
            expr: kube_pod_container_status_waiting_reason{reason="CrashLoopBackOff"} == 1
            for: 5m
            labels: { severity: 严重 }
            annotations:
              summary: 'Pod CrashLoopBackOff'
              description: 'namespace={{ $labels.namespace }} pod={{ $labels.pod }} container={{ $labels.container }} 发生 CrashLoopBackOff。'
    
          - alert: 镜像拉取失败
            expr: kube_pod_container_status_waiting_reason{reason=~"ImagePullBackOff|ErrImagePull"} == 1
            for: 5m
            labels: { severity: 严重 }
            annotations:
              summary: '镜像拉取失败'
              description: 'namespace={{ $labels.namespace }} pod={{ $labels.pod }} container={{ $labels.container }} 镜像拉取失败。'
    
          - alert: Pod频繁重启
            expr: increase(kube_pod_container_status_restarts_total[30m]) > 3
            for: 5m
            labels: { severity: 警告 }
            annotations:
              summary: 'Pod重启次数过多'
              description: 'namespace={{ $labels.namespace }} pod={{ $labels.pod }} container={{ $labels.container }} 30分钟内重启>3次。'
    
          - alert: Pod未就绪
            expr: kube_pod_status_ready{condition="true"} == 0 and kube_pod_status_phase{phase=~"Running|Pending|Unknown"} == 1
            for: 10m
            labels: { severity: 警告 }
            annotations:
              summary: 'Pod长时间未Ready'
              description: 'namespace={{ $labels.namespace }} pod={{ $labels.pod }} 持续10分钟未Ready，请检查探针/依赖/资源。'
    
    
      # ==================================================
      # 5) Workload 层（Deployment/StatefulSet/DaemonSet）
      # ==================================================
      - name: Workload副本与发布
        rules:
    
          - alert: Deployment副本不足
            expr: kube_deployment_status_replicas_available < kube_deployment_spec_replicas
            for: 10m
            labels: { severity: 警告 }
            annotations:
              summary: 'Deployment副本不足'
              description: 'namespace={{ $labels.namespace }} deployment={{ $labels.deployment }} 可用副本低于期望值。'
    
          - alert: StatefulSet副本不足
            expr: kube_statefulset_status_replicas_ready < kube_statefulset_spec_replicas
            for: 10m
            labels: { severity: 警告 }
            annotations:
              summary: 'StatefulSet副本不足'
              description: 'namespace={{ $labels.namespace }} statefulset={{ $labels.statefulset }} 就绪副本不足。'
    
          - alert: DaemonSet调度异常
            expr: kube_daemonset_status_number_misscheduled > 0 or kube_daemonset_status_desired_number_scheduled != kube_daemonset_status_current_number_scheduled
            for: 10m
            labels: { severity: 警告 }
            annotations:
              summary: 'DaemonSet调度异常'
              description: 'namespace={{ $labels.namespace }} daemonset={{ $labels.daemonset }} 调度数量不一致或存在误调度。'
    
    
      # ==================================================
      # 6) 调度与容量（Pending/资源逼近）
      # ==================================================
      - name: 调度与容量风险
        rules:
    
          - alert: Pod长时间Pending
            expr: kube_pod_status_phase{phase="Pending"} == 1
            for: 10m
            labels: { severity: 警告 }
            annotations:
              summary: 'Pod长时间Pending'
              description: 'namespace={{ $labels.namespace }} pod={{ $labels.pod }} Pending超过10分钟，可能资源不足或约束不满足。'
    
          - alert: 集群CPURequests接近耗尽
            expr: (sum(kube_pod_container_resource_requests{resource="cpu"}) / sum(kube_node_status_allocatable{resource="cpu"})) * 100 > 90
            for: 10m
            labels: { severity: 警告 }
            annotations:
              summary: '集群CPU requests接近耗尽'
              description: '当前CPU requests占比: {{ printf "%.2f" $value }}%，阈值: 90%，持续: 10分钟。'
    
          - alert: 集群内存Requests接近耗尽
            expr: (sum(kube_pod_container_resource_requests{resource="memory"}) / sum(kube_node_status_allocatable{resource="memory"})) * 100 > 90
            for: 10m
            labels: { severity: 警告 }
            annotations:
              summary: '集群内存 requests接近耗尽'
              description: '当前内存 requests占比: {{ printf "%.2f" $value }}%，阈值: 90%，持续: 10分钟。'

```

### 6.1 部署Prometheus的告警规则
* 部署Prometheus的告警规则
```bash
kubectl apply -f kubernetes_rules.yml
```
* 查看告警规则是否部署成功

```bash
kubectl get cm -n monitoring
```
![](https://gcore.jsdelivr.net/gh/liuchenyang0703/blog-images@main/images/20261222134229603.png)



### 6.2 挂载告警规则到Prometheus Deployment中
修改`Prometheus`部署yaml，添加configmap挂载

* `vi prometheus-deploy.yaml`

```yaml
        volumeMounts: 
        - name: prometheus-rules
          mountPath: /etc/prometheus/rules/

########################## 中间内容省略 ###########################

      volumes:
      - name: prometheus-rules
        configMap:
          name: prometheus-kubernetes-rules-configmap
```
![](https://gcore.jsdelivr.net/gh/liuchenyang0703/blog-images@main/images/20261222134231402.png)




### 6.3 更新 Prometheus deployment

```bash
kubectl apply -f prometheus-deploy.yaml
```
等待一会，进行重启服务。。。
### 6.4 进入Prometheus页面进行查看监控指标
> `node ip:30090/alerts`，如下可以查看到指标则没问题

![](https://gcore.jsdelivr.net/gh/liuchenyang0703/blog-images@main/images/20261222134234434.png)
### 6.5 更新监控项

如果是更新监控项，那么就直接更新监控项配置，并重新推送配置，等待一会，重载一下`Prometheus`配置文件。

### 6.6 完成

## 七、总结

### 7.1 相关文章


|文章名称|文章链接  |
|--|--|
|  K8S部署kube-state-metrics + CAdvisor 并使用 Prometheus 监控 Kubernetes 指标（适用于k8s1.20.10版本）| [https://liucy.blog.csdn.net/article/details/157395184](https://liucy.blog.csdn.net/article/details/157395184)  |
|K8S部署kube-state-metrics + CAdvisor 并使用 Prometheus 监控 Kubernetes 指标（适用于k8s1.37.2版本）|[https://liucy.blog.csdn.net/article/details/172790452](https://liucy.blog.csdn.net/article/details/172790452)|

### 7.2 相关网盘链接
> Prometheus 相关镜像包地址：[Prometheus相关包](https://pan.baidu.com/s/1QQPKrqTxQb_zUT1cOAgifg?pwd=prom)




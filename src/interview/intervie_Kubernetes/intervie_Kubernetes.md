---
title: Kubernetes常见面试题
icon: circle-info
order: 1
category:
  - 面试题
tag:
  - Kubernetes常见面试题
  - 运维
date: 2026-02-07
isOriginal: true
pageview: true
article: false
breadcrumb: false
comment: true
---

## 1、Kubernetes 的整体架构和核心组件有哪些？

Kubernetes 采用控制平面（Control Plane）和工作节点（Node）架构。

控制平面组件：

- `kube-apiserver`：集群 API 入口，负责请求认证、授权、准入、校验和资源读写。
- `etcd`：保存 Kubernetes API 对象和集群状态。
- `kube-scheduler`：为尚未绑定节点的 Pod 选择合适节点。
- `kube-controller-manager`：运行各种控制器，持续调谐期望状态和实际状态。

工作节点组件：

- `kubelet`：管理分配到本节点的 Pod，调用容器运行时并上报状态。
- 容器运行时：通过 CRI 运行容器，例如 containerd。
- `kube-proxy`：根据 Service 和 EndpointSlice 设置转发规则；部分网络实现可以替代它。
- CNI 插件：配置 Pod 网络。

用户向 API Server 提交期望状态，控制器和节点组件持续协作，使实际状态趋近于期望状态。

## 2、kube-apiserver、etcd、controller-manager、scheduler 分别负责什么？

- API Server 是集群控制入口，处理 API 请求和资源持久化协调，不直接运行容器。
- etcd 存储 Kubernetes API 对象和集群状态，需保护访问并定期备份。
- Controller Manager 运行 Node、Namespace、Job、ServiceAccount 等控制器，执行调谐循环。
- Scheduler 通过 Filter 过滤不满足条件的节点，再通过 Score 打分并绑定节点。

调度时会考虑 requests、亲和性、污点容忍、卷拓扑、端口冲突和调度策略。调度失败时应先查看 Pod Events。

## 3、kubelet、kube-proxy、CNI 和容器运行时的作用是什么？

- kubelet 监听分配给本节点的 Pod，调用 CRI 创建容器、配置卷和探针，并上报状态。
- kube-proxy 根据 Service 和 EndpointSlice 配置节点转发规则，实现 Service 虚拟 IP 到 Pod 的流量转发。
- CNI 定义容器网络配置接口，为 Pod 分配 IP 并设置路由和策略。
- 容器运行时负责镜像和容器生命周期管理。

常见 CNI 插件包括 Calico、Cilium 和 Flannel。网络异常时应检查 CNI 配置、插件状态、IP 池、路由和 NetworkPolicy。

## 4、Kubernetes 中有哪些常见资源对象？

工作负载：

| 资源 | 简称 | 用途 |
| --- | --- | --- |
| Pod | `po` | 最小部署单元，包含一个或多个容器 |
| Deployment | `deploy` | 管理无状态应用，支持滚动更新和回滚 |
| ReplicaSet | `rs` | 维护指定数量的 Pod 副本 |
| StatefulSet | `sts` | 管理有状态应用，提供稳定身份和存储 |
| DaemonSet | `ds` | 在符合条件的节点上运行 Pod |
| Job | `job` | 一次性任务 |
| CronJob | `cj` | 定时创建 Job |

服务和网络：

| 资源 | 简称 | 用途 |
| --- | --- | --- |
| Service | `svc` | 为一组 Pod 提供稳定访问入口 |
| Ingress | `ing` | 管理外部 HTTP/HTTPS 路由 |
| NetworkPolicy | `netpol` | 限制 Pod 网络通信 |
| EndpointSlice | — | 保存 Service 后端端点信息 |

配置、存储和权限：

| 资源 | 简称 | 用途 |
| --- | --- | --- |
| ConfigMap | `cm` | 存放非敏感配置 |
| Secret | — | 存放密码、令牌、证书等敏感配置 |
| PersistentVolume | `pv` | 集群可用的持久化存储 |
| PersistentVolumeClaim | `pvc` | 用户对存储的申请 |
| StorageClass | `sc` | 定义存储类型和动态供给参数 |
| ServiceAccount | `sa` | 为 Pod 提供 API 身份 |
| Role / ClusterRole | — | 定义命名空间级或集群级权限 |
| RoleBinding / ClusterRoleBinding | — | 将权限角色绑定给用户、组或 ServiceAccount |

其他常见资源还有 Node、Namespace、ResourceQuota、LimitRange、PriorityClass 和 RuntimeClass。

## 5、Label 和 Selector 是什么？有什么作用？

Label 是关联到 Kubernetes 对象的键值对，Selector 用于按标签筛选对象。

常见用途：

- Service 通过 Selector 选择后端 Pod。
- Deployment 通过 Selector 管理 ReplicaSet 和 Pod。
- 调度器通过节点标签和 `nodeSelector` 选择节点。
- 运维命令使用标签批量查询或操作资源。

Selector 应保持唯一且稳定，避免多个控制器意外选择同一组 Pod。

## 6、Pod、ReplicaSet、Deployment 有什么关系？

- Pod 是实际运行容器的最小单元。
- ReplicaSet 确保指定数量的 Pod 副本持续运行。
- Deployment 管理 ReplicaSet，提供声明式更新、扩缩容和回滚能力。

生产环境通常直接管理 Deployment，而不是手工维护 ReplicaSet。

## 7、ReplicationController 和 ReplicaSet 有什么区别？

两者都用于维护指定数量的 Pod 副本。

- ReplicationController 是较早的副本控制器，主要使用等式选择器。
- ReplicaSet 支持更灵活的集合式 Selector。
- Deployment 通常通过 ReplicaSet 管理无状态工作负载。

新应用一般使用 Deployment，不建议新建 ReplicationController。

## 8、Deployment 和 StatefulSet 有什么区别？

| 对比项 | Deployment | StatefulSet |
| --- | --- | --- |
| 适用应用 | 无状态应用 | 有状态应用 |
| Pod 身份 | 可替换，名称不固定 | 稳定序号和网络标识 |
| 存储 | 通常共享或临时存储 | 可为每个副本绑定独立 PVC |
| 更新顺序 | 通常并行或滚动更新 | 支持有序部署和终止 |

StatefulSet 提供稳定身份和存储关联，但不代表应用自动具备数据高可用，仍需应用层复制或备份。

## 9、DaemonSet 适用于什么场景？

DaemonSet 确保每个符合条件的节点运行一个或指定数量的 Pod，常用于：

- 日志采集 Agent。
- 节点监控 Agent。
- CNI、CSI 等节点组件。
- 节点级安全或网络服务。

部分节点未运行 DaemonSet Pod 时，检查 `nodeSelector`、亲和性、污点容忍、资源和镜像拉取状态。

## 10、Service 有哪些类型？各有什么区别？

| 类型 | 访问方式 | 典型场景 |
| --- | --- | --- |
| ClusterIP | 集群内虚拟 IP | 集群内部服务通信，默认类型 |
| NodePort | 节点 IP 加固定端口 | 简单外部访问或测试 |
| LoadBalancer | 外部负载均衡器地址 | 云平台对外提供服务 |
| ExternalName | DNS CNAME 映射 | 访问集群外部域名 |

无头 Service 使用 `clusterIP: None`，常与 StatefulSet 配合，提供 Pod 的 DNS 记录。

Service 通过 Selector 选择 Pod，并将后端信息发布到 EndpointSlice。

## 11、Ingress 和 Service 有什么关系？

典型流量路径：

```text
外部流量 -> Ingress Controller -> Ingress 规则 -> Service -> Pod
```

- Ingress 是描述 HTTP/HTTPS 域名和路径路由规则的 API 资源。
- Ingress Controller 负责实际监听流量并执行规则。
- Service 为一组 Pod 提供稳定的集群内访问入口。

只创建 Ingress 资源但没有可用的 Ingress Controller，通常不会自动提供外部流量入口。

## 12、ConfigMap 和 Secret 有什么区别？

| 对比项 | ConfigMap | Secret |
| --- | --- | --- |
| 用途 | 非敏感配置 | 密码、Token、证书等敏感配置 |
| 数据格式 | 普通文本或键值对 | Base64 编码的数据 |
| 安全性 | 不应存放敏感内容 | Base64 不是加密，仍需保护 |
| 访问控制 | RBAC | 建议更严格的 RBAC 和访问审计 |

Secret 应结合 etcd 静态加密、最小权限 RBAC 和外部密钥管理。避免把明文密钥提交到 Git。

ConfigMap 和 Secret 可以通过环境变量、`envFrom` 或 Volume 挂载给容器。环境变量形式的内容通常不会因资源更新而自动改变，Volume 更新也可能有延迟。

## 13、Pod 如何配置环境变量？

环境变量可以直接定义，也可以从 ConfigMap、Secret 或 Downward API 获取：

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: app
spec:
  containers:
    - name: app
      image: nginx
      env:
        - name: APP_ENV
          value: "production"
        - name: DB_HOST
          valueFrom:
            configMapKeyRef:
              name: app-config
              key: db-host
        - name: DB_PASSWORD
          valueFrom:
            secretKeyRef:
              name: app-secret
              key: password
        - name: POD_NAME
          valueFrom:
            fieldRef:
              fieldPath: metadata.name
      envFrom:
        - configMapRef:
            name: app-config
```

不要在 Pod YAML 中硬编码生产凭证。

## 14、`apiVersion` 字段有什么作用？

`apiVersion` 指定资源使用的 Kubernetes API 组和版本，字段结构和可用能力可能随版本变化。

常见示例：

- `v1`：Pod、Service、ConfigMap。
- `apps/v1`：Deployment、StatefulSet、DaemonSet。
- `batch/v1`：Job、CronJob。

应使用当前集群支持的稳定 API 版本，可通过 `kubectl api-resources` 和 `kubectl explain` 查询。

## 15、ServiceAccount 有什么作用？

ServiceAccount 为 Pod 访问 Kubernetes API 提供身份凭证，通常结合 RBAC 控制权限。

- Pod 未指定时通常使用所在 Namespace 的 `default` ServiceAccount。
- 应为应用创建专用 ServiceAccount，并只授予所需权限。
- 新版本通常使用短期、可轮换的投射 Token。
- 不需要访问 Kubernetes API 的 Pod 可关闭自动挂载 Token。

示例：

```yaml
apiVersion: v1
kind: ServiceAccount
metadata:
  name: app-sa
---
apiVersion: v1
kind: Pod
metadata:
  name: app
spec:
  serviceAccountName: app-sa
  automountServiceAccountToken: false
  containers:
    - name: app
      image: nginx
```

## 16、PV、PVC 和 StorageClass 是什么关系？

- PV 表示集群中的持久化存储资源。
- PVC 是用户对存储容量和访问模式的请求。
- StorageClass 定义存储类型和动态供给参数。
- Pod 通过 PVC 挂载存储。

静态供给由管理员创建 PV；动态供给由 PVC 触发 provisioner 创建 PV。

PV 示例：

```yaml
apiVersion: v1
kind: PersistentVolume
metadata:
  name: nfs-pv
spec:
  capacity:
    storage: 10Gi
  accessModes:
    - ReadWriteMany
  persistentVolumeReclaimPolicy: Retain
  storageClassName: nfs
  nfs:
    server: 192.168.1.100
    path: /data/k8s
```

PVC 示例：

```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: app-data
spec:
  accessModes:
    - ReadWriteMany
  resources:
    requests:
      storage: 5Gi
  storageClassName: nfs
```

PVC 处于 Pending 时，检查容量、访问模式、StorageClass、provisioner 和卷拓扑。

## 17、PV 的生命周期和状态有哪些？

生命周期大致为：

```text
Provisioning -> Binding -> Using -> Releasing -> Reclaiming
```

PV 状态：

| 状态 | 含义 |
| --- | --- |
| Available | 已创建且尚未绑定 |
| Bound | 已绑定到 PVC |
| Released | PVC 已删除，但 PV 仍保留原数据 |
| Failed | 自动回收失败 |

PVC 删除后的行为受 `persistentVolumeReclaimPolicy` 影响，例如 `Retain` 会保留数据，需要管理员评估后处理。

## 18、Kubernetes 如何进行资源限制？requests 和 limits 有什么区别？

`requests` 用于调度和资源保障；`limits` 是容器运行时的资源上限。

```yaml
resources:
  requests:
    cpu: "250m"
    memory: "512Mi"
  limits:
    cpu: "500m"
    memory: "1Gi"
```

- CPU `1000m` 等于 1 个 CPU 核；CPU 超限通常会被限流。
- 内存超过限制可能触发 OOM Kill。
- requests 过高可能导致 Pod Pending。
- requests 过低可能造成节点资源超卖。
- 仅设置 limits 时，Kubernetes 通常会将 requests 默认到 limits。
- 未设置资源限制时，容器可能争用节点资源，影响其他 Pod。

应结合监控和压测设置 requests、limits，并可通过 ResourceQuota 和 LimitRange 进行命名空间级约束。

## 19、Pod 健康检查有哪些探针？有什么区别？

| 探针 | 作用 | 失败影响 |
| --- | --- | --- |
| ReadinessProbe | 判断容器是否可以接收流量 | 从 Service 后端摘除，不重启容器 |
| LivenessProbe | 判断容器是否仍健康 | 失败达到阈值后重启容器 |
| StartupProbe | 判断应用是否完成启动 | 成功前暂缓 liveness/readiness 探测 |

探测方式包括 HTTP GET、TCP Socket 和 Exec 命令：

```yaml
startupProbe:
  httpGet:
    path: /startup
    port: 8080
  failureThreshold: 30
  periodSeconds: 10
readinessProbe:
  httpGet:
    path: /ready
    port: 8080
  periodSeconds: 5
livenessProbe:
  httpGet:
    path: /health
    port: 8080
  periodSeconds: 10
```

探针接口应轻量。StartupProbe 适合启动较慢的应用，避免 LivenessProbe 在初始化期间误杀。

## 20、Pod 生命周期从创建到终止经历什么？

典型流程：

1. 客户端提交 Pod 对象，API Server 校验并保存。
2. Scheduler 为 Pod 选择节点并绑定。
3. 目标节点 kubelet 发现 Pod，准备网络和存储。
4. 容器运行时拉取镜像并创建容器；Init 容器按顺序完成后再启动应用容器。
5. 容器运行 PostStart 生命周期钩子，并按配置执行探针。
6. 删除 Pod 时，执行 PreStop（如配置），向容器发送终止信号。
7. 在 `terminationGracePeriodSeconds` 时间内等待应用退出，超时后强制终止。
8. 清理容器和相关资源。

具体实现细节取决于容器运行时和网络插件。Pod 的状态与容器状态是不同概念，不能简单地把 Ready 等同于 Running。

## 21、Pod 生命周期有哪些主要阶段？

- `Pending`：已创建，等待调度、卷绑定或容器准备。
- `Running`：已绑定节点，至少有一个容器正在运行或启动中。
- `Succeeded`：所有容器正常退出，通常不会再重启。
- `Failed`：所有容器已终止，且至少一个容器异常退出。
- `Unknown`：无法获取 Pod 状态，常见于节点或网络异常。

Pod 处于 `Running` 不代表应用一定可以接收流量，应同时检查 `Ready` 条件。

## 22、如何维护和优雅关闭 Kubernetes 节点？

维护流程：

1. `cordon` 标记节点不可调度。
2. 检查副本容量和 PodDisruptionBudget。
3. `drain` 驱逐可迁移 Pod。
4. 等待应用优雅终止并完成卷卸载。
5. 执行节点维护。
6. 恢复节点后执行 `uncordon`。

```bash
kubectl cordon node-name
kubectl drain node-name --ignore-daemonsets
# 执行维护
kubectl uncordon node-name
```

执行前需评估 DaemonSet、`emptyDir`、本地存储、PDB 和剩余集群容量，避免强制驱逐造成业务或数据风险。

## 23、如何保证 Kubernetes 集群高可用？

- 控制平面多副本，并通过负载均衡提供 API 入口。
- etcd 使用奇数成员集群，启用 TLS 并定期快照。
- 工作负载跨节点和可用区部署。
- 配置反亲和性、PodDisruptionBudget 和健康探针。
- 网络、存储、镜像仓库和 DNS 也应避免单点。
- 定期进行 etcd 和业务数据恢复演练。

## 24、Pod 为什么处于 Pending？

常见原因：

- 没有满足条件的可调度节点。
- CPU 或内存 requests 超出节点可分配资源。
- 节点污点没有对应容忍。
- 节点亲和性或 Selector 不匹配。
- PVC 未绑定或卷拓扑不满足。
- ResourceQuota 或 LimitRange 限制。

排查：

```bash
kubectl describe pod POD_NAME
kubectl get nodes
kubectl describe node NODE_NAME
kubectl get pvc
```

优先根据 Pod Events 定位具体调度失败原因。

## 25、Pod 为什么出现 CrashLoopBackOff？

`CrashLoopBackOff` 表示容器反复退出，Kubernetes 按退避策略延长重启间隔。

排查：

```bash
kubectl describe pod POD_NAME
kubectl logs POD_NAME
kubectl logs POD_NAME --previous
```

检查退出码、启动命令、环境变量、配置、依赖服务、文件权限、探针和 `OOMKilled` 状态。

## 26、ImagePullBackOff 如何排查？

检查 Pod Events 和以下配置：

- 镜像名、标签或 digest 是否正确。
- 节点是否可以解析和访问 Registry。
- Registry 证书和认证信息是否有效。
- `imagePullSecrets` 是否绑定到正确 Namespace 或 ServiceAccount。
- 是否触发仓库限流。
- 镜像拉取策略是否符合预期。

```bash
kubectl describe pod POD_NAME
kubectl get secret
kubectl get events --sort-by=.lastTimestamp
```

## 27、Pod 一直处于 Terminating 如何处理？

先查看 `kubectl describe pod` 和 Events，检查：

- `preStop` 钩子是否卡住。
- `terminationGracePeriodSeconds` 是否过长。
- finalizer 是否未清理。
- 节点 kubelet 或容器运行时是否异常。
- 卷卸载是否被阻塞。
- 节点是否失联。

应先确认业务副本、数据和卷安全，不要一开始就强制删除 Pod。

## 28、Deployment 滚动更新和回滚原理是什么？

Deployment 更新 PodTemplate 后会创建新的 ReplicaSet，并按 `maxSurge` 和 `maxUnavailable` 控制新旧 Pod 数量，逐步扩展新版本、缩减旧版本。

```bash
kubectl rollout status deployment/NAME
kubectl rollout history deployment/NAME
kubectl rollout undo deployment/NAME
kubectl rollout undo deployment/NAME --to-revision=2
```

ReadinessProbe 决定新 Pod 是否可接收流量。使用 GitOps 时应优先回滚 Git 中的声明式配置，避免控制器再次覆盖手工回滚结果。

## 29、如何排查 Kubernetes Service 没有流量？

检查：

1. Service Selector 是否匹配 Pod Labels。
2. Pod 是否 Ready。
3. EndpointSlice 是否包含预期后端。
4. Service 端口、targetPort 和协议是否正确。
5. kube-proxy 或替代数据平面是否正常。
6. CNI、NetworkPolicy、防火墙和路由是否允许流量。

```bash
kubectl describe svc SERVICE_NAME
kubectl get pods --show-labels
kubectl get endpointslice
kubectl get networkpolicy
```

## 30、如何备份和恢复 etcd？

etcd 保存 Kubernetes 集群状态，应使用与集群版本兼容的 `etcdctl` 和快照流程。

基本原则：

- 使用 TLS 证书认证访问 etcd。
- 定期生成快照并安全地异地存储。
- 备份前确认集群健康和快照时间。
- 恢复时按集群恢复流程在隔离环境验证。
- 不要直接修改 etcd 内部数据。

恢复演练应验证 API Server 能读取状态以及关键资源、工作负载和存储关系正确。

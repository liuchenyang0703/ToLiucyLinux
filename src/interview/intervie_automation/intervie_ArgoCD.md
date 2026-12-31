---
title: ArgoCD常见面试题
icon: circle-info
order: 1
category:
  - 面试题
tag:
  - ArgoCD常见面试题
  - 运维
date: 2026-12-31
isOriginal: true
pageview: true
article: false
breadcrumb: false
comment: true
---

## 1、什么是 GitOps？

GitOps 以 Git 仓库作为声明式配置和应用期望状态的可信来源，由控制器持续比较 Git 与集群状态并同步。核心是声明式配置、版本控制、自动化交付和持续协调。

## 2、GitOps 和传统 CI/CD 有什么区别？

传统 CI/CD 常由流水线主动执行部署命令；GitOps 通常由集群内控制器拉取 Git 配置并同步。

两者可以组合：CI 构建镜像并更新配置仓库，Argo CD 拉取配置并部署。

## 3、Argo CD 的工作原理是什么？

Argo CD 连接 Git、Helm 等配置源，读取并渲染期望资源，与集群实际状态比较，显示 Synced/OutOfSync 和 Health 状态。自动同步执行部署，并持续观察资源状态。

## 4、Argo CD 为什么采用 Pull 模式？

集群内控制器主动拉取 Git，不要求 CI 持有集群部署权限，可以减少外部系统凭据暴露并持续检测配置漂移。

仍需保护 Argo CD、Git 凭据、RBAC 权限和仓库访问权限。

## 5、Argo CD 如何连接 GitLab？

可使用 SSH Deploy Key 或 HTTPS Token：

1. 在 GitLab 创建只读 Deploy Key 或访问令牌。
2. 将凭据安全地配置到 Argo CD 仓库凭据中。
3. 配置仓库地址、分支和目标路径。
4. 验证网络可达、证书可信、权限和路径正确。

凭据应使用最小权限并避免写入明文配置文件或 Git 仓库。

## 6、Application 和 ApplicationSet 有什么区别？

- Application 描述一个应用的源仓库、路径、目标集群或 Namespace，以及同步策略。
- ApplicationSet 通过 Generator（如 Git、列表或集群）和模板批量生成 Application。

使用 ApplicationSet 时应设置明确的目录规则和目标集群范围，避免意外部署。

## 7、Git Directory Generator 是什么？

Git Directory Generator 扫描 Git 仓库中符合规则的目录，并将路径等参数传给 ApplicationSet 模板，动态生成 Application。

应配置 include/exclude 规则和目标集群白名单，避免将非目标目录部署到集群。

## 8、Argo CD 的 Auto-Sync、Self-Heal 和 Prune 有什么作用？

- Auto-Sync：发现 Git 与集群状态不一致时自动同步。
- Self-Heal：自动恢复被手工修改、偏离 Git 期望状态的资源。
- Prune：删除 Git 配置中已移除但仍由 Argo CD 管理的资源。

配置漂移指集群实际资源与 Git 声明不一致。启用 Self-Heal 后，直接使用 `kubectl` 修改的内容可能被覆盖；正式变更应提交到 Git。

启用 Prune 前要评估删除风险，尤其保护 PVC、数据库等有状态资源。自动同步应配合审批、权限控制和回滚方案。

## 9、Git 修改 YAML 后，Argo CD 如何完成部署？

1. 变更提交并合并到配置仓库。
2. Argo CD 通过 Webhook 或轮询发现新的 revision。
3. 渲染配置并计算期望状态与实际状态之间的差异。
4. 按同步策略自动同步或等待人工操作。
5. Kubernetes API Server 接收资源变更，控制器和节点组件执行更新。
6. Argo CD 持续观察资源健康状态。

## 10、Argo CD 同步失败如何排查？

查看 Application 状态、Events 和具体资源错误，重点检查：

- 仓库认证、网络和证书。
- 分支、路径及配置格式。
- Helm/Kustomize 渲染错误。
- Argo CD 项目和 RBAC 权限。
- Admission Webhook、CRD 和资源配额。
- 目标集群连通性和 Kubernetes API 状态。

必要时查看 `repo-server` 和 `application-controller` 日志。

## 11、Git 回滚和 Kubernetes 回滚有什么区别？

- Git 回滚恢复声明式配置的历史版本，再由 Argo CD 同步到集群。
- Kubernetes `rollout undo` 直接回退 Deployment 的 ReplicaSet。

GitOps 环境优先通过 Git revert 回滚，使仓库期望状态和集群状态一致。直接在集群回滚可能被 Argo CD 再次同步覆盖。

## 12、如何实现 Dev/Test/Prod 环境隔离？

- 使用独立目录、分支或仓库管理环境差异。
- 为不同环境配置独立 Namespace 或集群。
- 使用 Argo CD Project 限制可访问的仓库、集群和资源。
- 通过 Helm values 或 Kustomize overlays 管理环境配置。
- 分离权限和凭据，保护生产分支并设置审批流程。

## 13、Harbor 在 GitOps 中承担什么角色？

Harbor 用于存储和分发容器镜像，并提供项目权限、镜像复制和漏洞扫描。

典型流程：

1. CI 构建并扫描镜像。
2. 将镜像推送到 Harbor。
3. 更新 GitOps 仓库中的镜像版本。
4. Argo CD 同步配置。
5. Kubernetes 节点从 Harbor 拉取镜像。

## 14、如何保证镜像版本和部署配置一致？

- 使用不可变镜像 tag 或 digest，避免复用 `latest`。
- CI 构建成功后更新 GitOps 配置仓库。
- 通过 Merge Request 审核配置变更。
- 关联代码 commit、镜像元数据和部署记录。
- 部署后检查 Pod 的实际 `imageID` 和应用版本。

确保镜像可追溯、配置可审计，并支持按提交版本回滚。

---
title: Docker常见面试题
icon: circle-info
order: 1
category:
  - 面试题
tag:
  - Docker常见面试题
  - 运维
date: 2026-02-07
isOriginal: true
pageview: true
article: false
breadcrumb: false
comment: true
---

## 1、Docker 是什么？与传统虚拟机有什么区别？

Docker 是容器化平台，用于构建、分发和运行容器。

| 对比项 | Docker 容器 | 传统虚拟机 |
| --- | --- | --- |
| 隔离层 | 进程级隔离，共享宿主机内核 | 每个实例运行完整操作系统 |
| 启动速度 | 秒级 | 分钟级 |
| 资源占用 | MB 级 | GB 级 |
| 性能 | 接近原生 | 虚拟化开销较大 |
| 隔离性 | 相对较弱 | 相对较强 |
| 镜像大小 | 只包含应用和运行依赖 | 包含完整操作系统 |
| 适用场景 | 微服务、CI/CD、快速扩展 | 强隔离、传统应用、多操作系统 |

Docker 容器不是完整虚拟机，仍然依赖宿主机 Linux 内核。

## 2、Docker 的核心概念有哪些？

- 镜像：只读模板，包含应用、依赖和运行环境。
- 容器：镜像的运行实例，具有可写层和独立进程环境。
- 仓库：存储和分发镜像的位置。
- Dockerfile：描述镜像构建步骤的文本文件。
- Volume：由 Docker 管理的持久化存储。
- 网络：容器间通信和宿主机通信的抽象。

三大核心组件是镜像、容器和仓库。

## 3、Docker 使用了哪些 Linux 内核技术？

- Namespace：隔离 PID、网络、挂载、UTS、IPC、用户和 Cgroup 等资源。
- Cgroups：限制 CPU、内存、磁盘 IO 和进程数量。
- UnionFS：实现镜像分层和容器可写层。
- Overlay2：常见的联合文件系统存储驱动。
- Capabilities：细粒度控制进程权限。
- Seccomp：限制容器允许执行的系统调用。

## 4、Docker 和 Kubernetes 有什么关系？

Docker 是容器构建、运行和镜像管理平台；Kubernetes 是跨主机容器编排平台。

| 对比项 | Docker Engine | Kubernetes |
| --- | --- | --- |
| 管理范围 | 单机容器 | 容器集群 |
| 功能 | 构建、运行、网络、数据卷 | 调度、扩缩容、自愈、服务发现 |
| 常见工具 | Docker Compose | Kubernetes Deployment、Service、Helm |

现代 Kubernetes 可以直接使用 containerd 作为容器运行时，不再直接依赖 Docker Engine。

## 5、Docker 的整体架构是什么？

Docker 使用 Client-Server 架构：

1. Docker Client 接收用户命令。
2. Client 通过 REST API 调用 Docker Daemon。
3. Docker Daemon 管理镜像、容器、网络和 Volume。
4. Docker Daemon 通过 containerd 管理容器生命周期。
5. containerd 调用 runc 创建和运行 OCI 容器。
6. 镜像通过 Registry 下载或推送。

客户端和服务端可以运行在同一台机器，也可以通过 Docker API 和远程主机通信。

## 6、Docker 镜像和容器有什么区别？

- 镜像是只读模板，不包含运行中的进程。
- 容器是镜像的运行实例，拥有进程、网络视图和可写层。
- 一个镜像可以创建多个容器。
- 容器删除后，可写层数据通常会丢失。
- 持久数据应使用 Volume 或 Bind Mount。

## 7、Docker 容器的生命周期有哪些状态？

常见状态：

- `Created`：已创建但未运行。
- `Running`：正在运行。
- `Paused`：进程暂停。
- `Restarting`：正在重启。
- `Exited`：进程退出。
- `Dead`：异常终止或无法正常运行。

查看：

```bash
docker ps
docker ps -a
docker inspect 容器名
```

## 8、创建容器时 Docker 会做哪些事情？

执行 `docker run nginx` 时：

1. Docker Client 解析镜像名、端口、卷和资源参数。
2. Docker Daemon 检查本地镜像，不存在时拉取。
3. 创建容器配置和唯一 ID。
4. 创建镜像只读层和容器可写层。
5. 通过 Namespace 创建进程、网络、挂载和主机名隔离。
6. 通过 Cgroups 设置 CPU、内存和 IO 限制。
7. 启动 `ENTRYPOINT` 和 `CMD` 指定的前台进程。
8. 容器运行时监控进程状态。

## 9、为什么基础镜像看起来很小？

基础镜像只包含 Rootfs，不包含宿主机内核。

Linux 系统由：

- Bootfs：通常由宿主机内核提供。
- Rootfs：由镜像提供基本目录、库和用户空间工具。

容器共享宿主机内核，因此基础镜像通常比完整虚拟机体积小。

## 10、Docker 镜像分层和 Copy-on-Write 是什么？

Docker 镜像由多个只读层组成。Dockerfile 指令会生成或复用镜像层，多个镜像和容器可以共享相同的只读层。

容器启动时会增加一个可写层：

- 读取时共享镜像层。
- 修改文件时复制到容器可写层。
- 删除镜像中的文件时，在可写层标记为隐藏。

这种机制可以减少磁盘占用并加快容器启动。

## 11、Docker 的网络模式有哪些？

| 模式 | 特点 | 常见场景 |
| --- | --- | --- |
| `bridge` | 通过 docker0 网桥通信，并使用 NAT 访问外网 | 单机容器通信 |
| `host` | 共享宿主机网络命名空间 | 高性能或主机网络场景 |
| `none` | 不配置外部网络 | 完全隔离 |
| `container` | 共享另一个容器的网络命名空间 | Sidecar |
| 自定义 bridge | 支持容器名称 DNS解析 | Compose、多容器应用 |
| `overlay` | 跨主机容器网络 | Swarm 或多主机网络 |
| `macvlan` | 容器拥有独立 MAC 地址和二层身份 | 需要直接接入物理网络 |

查看网络：

```bash
docker network ls
docker network inspect 网络名
```

## 12、Docker 容器如何互相通信？

容器通常连接到同一个自定义 Bridge 网络，通过容器名称、别名或 IP 通信：

```bash
docker network create app-net
docker run -d --name db --network app-net mysql:8
docker run -d --name app --network app-net nginx
```

应用可以使用 `db` 作为主机名访问数据库。跨主机通信可以使用 Overlay 网络或外部负载均衡。

## 13、Docker Volume 和 Bind Mount 有什么区别？

Volume：

- 由 Docker 管理。
- 可以通过名称创建和管理。
- 适合数据库数据、持久化应用数据。

Bind Mount：

- 挂载宿主机指定路径或文件。
- 适合配置文件、开发目录和明确的宿主机目录。
- 宿主机路径不存在时可能由 Docker 自动创建目录。

示例：

```bash
docker volume create mysql-data
docker run -d -v mysql-data:/var/lib/mysql mysql:8

docker run -d -v /data/mysql:/var/lib/mysql mysql:8
docker run -d --mount type=bind,src=/data/config,dst=/app/config nginx
```

容器重启不会删除 Volume 数据；删除容器时默认不会删除无引用 Volume，删除容器后应结合备份和生命周期策略管理数据。

## 14、Dockerfile 中常见指令有什么作用？

```dockerfile
FROM ubuntu:20.04
LABEL maintainer="admin@example.com"
ENV APP_HOME=/app
WORKDIR $APP_HOME
COPY target/app.jar ./
ADD application.tar /opt/
RUN apt-get update && apt-get install -y openjdk-11-jdk \
    && rm -rf /var/lib/apt/lists/*
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
CMD ["--server.port=8080"]
```

常见指令：

- `FROM`：指定基础镜像。
- `LABEL`：添加元数据。
- `ENV`：设置环境变量。
- `WORKDIR`：设置工作目录。
- `COPY`：复制构建上下文文件。
- `ADD`：复制文件，还支持本地归档解压和 URL。
- `RUN`：构建镜像时执行命令。
- `EXPOSE`：声明端口，不会自动映射。
- `ENTRYPOINT`：设置固定入口。
- `CMD`：设置默认命令或参数。

## 15、CMD、ENTRYPOINT 和 RUN 有什么区别？

- `RUN`：镜像构建时执行命令，并形成镜像层。
- `CMD`：容器启动时的默认命令或参数，可被 `docker run` 参数覆盖。
- `ENTRYPOINT`：容器固定入口程序，可与 `CMD` 组合。

组合示例：

```dockerfile
ENTRYPOINT ["python", "app.py"]
CMD ["--port=8080"]
```

运行时传入参数通常会替换 `CMD` 并追加到 `ENTRYPOINT`。

优先使用 exec 形式：

```dockerfile
CMD ["nginx", "-g", "daemon off;"]
ENTRYPOINT ["nginx"]
```

## 16、COPY 和 ADD 有什么区别？

- `COPY`：复制构建上下文中的本地文件或目录。
- `ADD`：除了复制，还支持本地 tar 自动解压和部分远程 URL 下载。

没有特殊需求时优先使用 `COPY`，语义明确、可复现性更好。远程文件下载应优先使用 `RUN curl` 并校验 checksum。

查看镜像构建历史：

```bash
docker history nginx:latest
```

## 17、Docker 如何优化镜像体积？

- 使用精简基础镜像，如 Alpine 或 distroless。
- 使用多阶段构建，只保留运行时文件。
- 合并合理的 `RUN` 指令并清理缓存。
- 使用 `.dockerignore` 排除无关文件。
- 不把源码、编译工具、日志和密钥打入最终镜像。
- 固定依赖版本并及时更新安全补丁。

多阶段构建示例：

```dockerfile
FROM golang:1.22 AS builder
WORKDIR /src
COPY . .
RUN go build -o app

FROM alpine:3.20
COPY --from=builder /src/app /app
ENTRYPOINT ["/app"]
```

## 18、如何进入容器和查看容器日志？

进入容器：

```bash
docker exec -it 容器名 bash
docker exec -it 容器名 sh
docker exec 容器名 ps aux
```

查看日志：

```bash
docker logs 容器名
docker logs -f 容器名
docker logs --tail 100 容器名
docker logs --since 1h 容器名
```

## 19、容器启动后立即退出如何排查？

查看状态和退出码：

```bash
docker ps -a
docker inspect 容器名
docker logs 容器名
```

重点检查：

- `ENTRYPOINT`、`CMD` 和主进程是否正确。
- 主进程是否在后台运行后立即退出。
- 环境变量、配置文件和依赖是否完整。
- 挂载目录和文件权限是否正确。
- 内存是否不足。
- 启动脚本是否把前台进程意外转为后台进程。

容器主进程退出后，容器通常也会退出。

## 20、Docker 如何限制容器 CPU 和内存？

```bash
docker run -d \
  --name nginx \
  --cpus=2 \
  --cpu-shares=512 \
  --cpuset-cpus=0,1 \
  --memory=2g \
  --memory-swap=2g \
  nginx
```

参数含义：

- `--cpus`：限制 CPU 使用量。
- `--cpu-shares`：设置相对权重。
- `--cpuset-cpus`：限制允许使用的 CPU 核。
- `--memory`：限制内存。
- `--memory-swap`：限制内存加交换区总量。

查看资源：

```bash
docker stats
docker inspect 容器名
```

底层依赖 Cgroups。

## 21、容器频繁重启如何排查？

查看重启次数、退出码和 OOM 状态：

```bash
docker ps -a
docker inspect 容器名
docker logs 容器名
docker logs --since 10m 容器名
```

常见原因：

- 应用主进程异常退出。
- 未处理的配置或环境变量错误。
- 宿主机压力或内存不足。
- `restart` 策略掩盖了业务异常。
- 健康检查失败。
- 依赖服务未就绪。

先修复应用根因，再调整重启策略。

## 22、容器内存不足或 OOM 如何处理？

检查：

```bash
docker stats
docker inspect 容器名
dmesg -T | grep -i oom
```

处理：

- 增加合适的内存限制。
- 优化应用内存使用。
- 清理应用缓存和临时对象。
- 排查内存泄漏。
- 不要长期依赖大量 Swap。
- 调整 JVM、Node.js 或其他运行时堆参数。

`-m` 限制内存只是防护手段，不应代替优化应用本身。

## 23、Docker 容器日志如何配置轮转？

单容器配置：

```bash
docker run -d \
  --log-driver=json-file \
  --log-opt max-size=100m \
  --log-opt max-file=5 \
  nginx
```

全局配置 `/etc/docker/daemon.json`：

```json
{
  "log-driver": "json-file",
  "log-opts": {
    "max-size": "100m",
    "max-file": "5"
  }
}
```

修改全局配置后需要重载 Docker Daemon，配置通常只对新创建的容器生效。

## 24、Docker 容器网络不通如何排查？

容器内部：

```bash
ip addr
ip route
cat /etc/resolv.conf
ping 宿主机网关
curl -v http://目标地址
```

宿主机：

```bash
docker inspect 容器名
docker exec 容器名 ip route
docker network inspect bridge
iptables -t nat -L -n
sysctl net.ipv4.ip_forward
```

检查顺序：

1. 网络模式和容器是否加入目标网络。
2. 容器 IP、网关和路由。
3. DNS 配置。
4. 端口是否监听及端口映射是否正确。
5. 防火墙、安全组和宿主机转发。
6. 上游网络和目标服务状态。

端口映射示例：

```bash
docker run -d -p 8080:80 nginx
```

## 25、Docker 容器内无法访问外网如何排查？

1. 检查容器默认路由。
2. 检查容器 DNS。
3. 检查宿主机是否开启 IP 转发。
4. 检查 NAT 和 iptables 或 nftables。
5. 检查代理和环境变量。
6. 检查宿主机出口网络。

```bash
docker exec 容器名 cat /etc/resolv.conf
docker exec 容器名 getent hosts baidu.com
docker exec 容器名 curl -v https://baidu.com
```

## 26、如何清理 Docker 未使用的资源？

```bash
docker container prune
docker image prune
docker image prune -a
docker volume prune
docker network prune
docker system prune
docker builder prune
```

清理前应确认是否存在未使用但需要保留的镜像、卷和构建缓存。不要直接清理有数据的 Volume。

查看磁盘占用：

```bash
docker system df
docker system df -v
```

## 27、Docker 如何配置私有镜像仓库？

常见方案是使用 Harbor：

1. 部署 Harbor。
2. 配置 HTTPS 和证书。
3. 创建项目。
4. 创建用户和访问策略。
5. 登录仓库。
6. 推送和拉取镜像。

```bash
docker login harbor.example.com
docker tag nginx:latest harbor.example.com/library/nginx:latest
docker push harbor.example.com/library/nginx:latest
docker pull harbor.example.com/library/nginx:latest
```

生产环境应配置证书信任、镜像扫描、权限控制和保留策略。

## 28、Docker Compose 如何使用？

启动：

```bash
docker compose up -d
docker compose -f custom-compose.yml up -d
```

查看状态和日志：

```bash
docker compose ps
docker compose logs
docker compose logs -f
docker compose logs --tail 100 service_name
```

停止和重建：

```bash
docker compose stop
docker compose down
docker compose up -d --build
```

旧版本可以使用 `docker-compose` 命令。

## 29、Docker 与 containerd、runc 有什么区别？

- Docker Engine：面向用户的容器平台，包含构建、CLI、网络、Volume 和守护进程。
- containerd：容器运行时守护进程，负责镜像、容器生命周期和 snapshot。
- runc：OCI runtime，负责根据配置创建和运行容器。
- CRI：Kubernetes 与容器运行时通信的接口。

Docker 可以通过 containerd 管理容器；Kubernetes 通常通过 containerd 的 CRI 插件管理容器。

## 30、Docker 如何构建多架构镜像？

使用 Docker Buildx：

```bash
docker buildx create --use
docker buildx build \
  --platform linux/amd64,linux/arm64 \
  -t registry.example.com/app:v1 \
  --push .
```

构建后检查 Manifest：

```bash
docker buildx imagetools inspect registry.example.com/app:v1
```

基础镜像和第三方依赖也必须支持目标架构。

## 31、Docker 数据目录如何修改？

在 `/etc/docker/daemon.json` 中配置：

```json
{
  "data-root": "/data/docker"
}
```

迁移步骤：

1. 停止 Docker 和容器。
2. 拷贝或同步原数据目录。
3. 检查权限和 SELinux 上下文。
4. 更新 daemon 配置。
5. 启动并验证镜像、容器和卷。

Docker 的 `data-root` 和 containerd 的独立运行时目录是不同配置，应根据实际运行架构分别处理。

## 32、镜像已经存在为什么还会重新拉取？

常见原因：

- 镜像 tag 对应的内容发生变化。
- 配置了 `always pull` 或容器平台的镜像拉取策略。
- 镜像名、digest 或命名空间不一致。
- containerd 缓存与 Docker Engine 缓存不共享。
- CRI 环境中当前节点没有镜像。

查看：

```bash
docker pull 镜像名
docker inspect 镜像名
crictl images
crictl inspecti 镜像名
```

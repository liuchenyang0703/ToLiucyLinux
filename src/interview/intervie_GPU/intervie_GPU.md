---
title: GPU常见面试题
icon: circle-info
order: 1
category:
  - 面试题
tag:
  - GPU常见面试题
  - 运维
date: 2026-12-31
isOriginal: true
pageview: true
article: false
breadcrumb: false
comment: true
---

### 1. NVIDIA GPU 容器化需要哪些组件？Container Toolkit 有什么作用？

通常需要宿主机 NVIDIA 驱动、NVIDIA Container Toolkit 和支持 GPU 的容器镜像。Toolkit 将宿主机 GPU 设备、驱动库和相关配置注入容器，使容器进程能访问 GPU；它不等同于驱动，也不负责应用的 CUDA 代码。

验证宿主机和容器内的 `nvidia-smi`，并确认容器运行时已按要求配置。Kubernetes 环境还需要 NVIDIA device plugin 或 GPU Operator。

### 2. Docker 和 Kubernetes 如何向容器分配 GPU？

Docker 可通过 `--gpus` 参数请求 GPU。Kubernetes 使用 NVIDIA device plugin 向节点发布 `nvidia.com/gpu` 资源，Pod 在资源 requests/limits 中申请 GPU。

验证时检查设备节点、驱动库注入、容器权限，以及 Kubernetes 节点可分配资源和 Pod 调度结果。

### 3. CUDA、宿主机驱动和容器镜像之间有什么版本关系？

容器镜像通常包含 CUDA Runtime/cuDNN，宿主机提供 NVIDIA 内核驱动。驱动需满足镜像所用 CUDA 版本的兼容要求；在容器内安装 CUDA 不能弥补宿主机缺少驱动的问题。

应依据 NVIDIA 官方兼容矩阵检查驱动、CUDA、框架和镜像版本组合，并在目标环境验证。

### 4. 昇腾 NPU 和海光 DCU 容器化需要注意什么？

不同厂商的设备驱动、固件、运行时、计算软件栈、框架和 Kubernetes device plugin 都不同：

- 昇腾环境需匹配对应型号的驱动、固件、CANN 和框架版本。
- 海光 DCU 环境需匹配其驱动和计算软件栈，以及对应框架支持。

按厂商要求配置设备映射、驱动库、权限和环境变量。具体兼容关系以硬件型号及厂商版本矩阵为准，不能直接套用 NVIDIA CUDA 的容器方案。

### 5. 容器内提示动态链接库缺失，如何排查？

使用 `ldd` 或 `readelf -d` 检查二进制依赖，确认库文件的架构和版本；再检查 `LD_LIBRARY_PATH`、动态链接器缓存、容器挂载路径及厂商运行时配置。

使用适配当前驱动和软件栈的镜像或软件包，不要随意从其他环境复制不匹配的 `.so` 文件。构建后应在实际目标环境验证。

### 6. 宿主机 GPU 正常但容器无法识别，如何排查？

依次检查：

1. 宿主机驱动和设备状态。
2. Container Toolkit、Docker/containerd 运行时及 GPU 启动参数。
3. 容器内的设备节点、驱动库和访问权限。
4. CUDA/驱动/框架版本兼容性。
5. Kubernetes 场景下的 device plugin、节点资源和 Pod 资源申请。

查看容器运行时和 device plugin 日志，根据具体错误定位，不要仅凭容器内 `nvidia-smi` 失败就直接重装驱动。

### 7. 如何解决国产化环境中的软件依赖兼容问题？

盘点 CPU 架构、操作系统、内核、glibc、编程语言运行时、数据库、中间件、驱动和授权要求，建立版本兼容矩阵。优先使用厂商认证的软件包和镜像，准备可复现的离线依赖，并执行安装、启动、接口、功能和性能测试。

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


## 59、Shell 中 `$?`、`$!`、`$$` 分别代表什么？

`$?` 是上一条命令退出状态，应在目标命令后立即判断，因为下一条命令会覆盖它；
`$!` 是最近一个后台任务 PID；
`$$` 是当前Shell PID。

## 32、shell中什么时候会用到break和continue命令？并且这两个命令的作用是什么？  
> 答：在循环过程中，有时候需要在未达到循环结束条件时强制跳出循环，Shell使用 break 和 continue 来跳出循环。break命令 允许跳出所有循环（终止执行后面的所有循环）。continue命令 不会跳出所有循环，仅仅跳出当前符合条件的循环。



## 36、如何检查文件或目录是否存在？  
> 在 shell 脚本中使用`if`判断：检查文件：-f；检查目录：-d；

## 37、如何在出现异常时退出shell脚本？  
> 使用 $? ，进行判断

## 38、如何调试 Shell 脚本？  
> 使用 -x 参数运行脚本，打印每条命令及其结果；例如：`sh -x test.sh`

## 39、如何定义和调用函数？  
* 定义函数
```bash
green() {
  echo "Hello,$1!"
}
```
* 调用函数
```bash
green "小张"
```
```bash
sh test.sh 小张
```
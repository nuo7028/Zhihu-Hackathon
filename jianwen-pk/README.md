# 见闻 · 观点 PK

面向知乎黑客松的网页原型。辩题页并列展示正反方观点和出处，支持按辩题投票、讨论、发帖与分享。当前版本的投票和发帖记录保存在浏览器，站内搜索通过服务端访问知乎开放接口。

## 目录

- `dist/` 包含网页、样式和前端脚本。
- `worker/service.mjs` 提供搜索服务和演示数据接口。
- `worker/build.mjs` 将网页资源与服务代码打包为 Worker。

## 构建

在 `jianwen-pk/` 目录下使用 Node.js 运行：

```sh
node worker/build.mjs
```

生成的 Worker 入口是 `dist/server/index.js`。在 Worker 环境中通过名为 `ZHIHU_ACCESS_SECRET` 的运行时密钥启用知乎搜索。密钥由部署方配置。

# 知乎接口验证

验证日期为 2026-11-26。使用本机 Access Secret 向知乎官方接口发出真实 HTTPS 请求。搜索词为「如何减少信息茧房」，请求 5 条。直答使用同一查询和 `zhida-fast-1p5` 非流式模式。记录仅包含状态、样本数和字段统计。

| 接口 | 带凭证实测结果 | 凭证或权限 |
| --- | --- | --- |
| 知乎搜索 `GET /api/v1/content/zhihu_search` | HTTP 200，业务码 0，返回 5 条 | Access Secret，当前账号实测可用 |
| 知乎直答 `POST /v1/chat/completions` | HTTP 200，`choices[0].message.content` 有内容 | Access Secret，当前账号实测可用 |
| 近期收藏 `GET /api/v1/user/collections` | HTTP 200，业务码 0，返回 1 条，含 `Title`、`Url`、`CreatedAt`、`FavTime` | 本人使用 Access Secret。其他用户需用户 OAuth Token 和应用对应访问权限，尚未联调 |
| 本人创作列表 `GET /api/v1/user/contents` | HTTP 200，业务码 0，按 `ContentType=all`、`Limit=3` 查询返回 0 条 | 本人使用 Access Secret，当前账号实测可调用 |
| 本人全文 `GET /api/v1/user/content_detail` | 缺少本人作品样本，未发起请求 | 需要本人作品链接和 `user_content_detail` 权限 |
| 本人单篇统计 `GET /api/v1/user/creator_content_stats` | 缺少本人作品样本，未发起请求 | 需要本人作品链接和 `creator_content_stats` 权限 |

空凭证对照请求中，搜索为 HTTP 200、业务码 20001，直答为 HTTP 401。

| 数据 | 线上观测 | 可用范围与权限 |
| --- | --- | --- |
| 标题 | 搜索 `Title` 5/5；近期收藏 `Title` 1/1 | 搜索权限或相应收藏访问权限 |
| 正文 | 搜索样本的 `Body` 0/5；本人全文待测 | 官方文档列出 `Data.Body`，限本人创作并需全文接口权限 |
| 摘要 | 搜索 `ContentText` 5/5 | 搜索权限 |
| 作者 | 搜索 `AuthorName` 5/5 | 搜索权限，字段为昵称 |
| 发布时间 | 搜索 `EditTime` 5/5，`PublishTime`、`CreatedAt` 均为 0/5；近期收藏的内容 `CreatedAt` 1/1 | 搜索时间可能是发布时间或更新时间。收藏样本另含内容创建时间，适用于返回的收藏条目 |
| 点赞量 | 搜索 `VoteUpCount` 5/5 | 搜索权限，字段语义为赞同数 |
| 评论量 | 搜索 `CommentCount` 5/5 | 搜索权限 |
| 浏览量 | 搜索样本的 `ViewCount`、`ReadCount` 均为 0/5；本人统计待测 | 官方文档说明本人创作统计可提供浏览量，实际字段待本人作品样本验证 |
| 曝光量 | 搜索样本的 `ImpressionCount`、`ExposureCount` 均为 0/5 | 本人统计是否返回曝光量及其条件待确认 |
| 原文链接 | 搜索 `Url` 5/5；近期收藏 `Url` 1/1 | 搜索权限或相应收藏访问权限。搜索链接带溯源参数 |
| 历史浏览记录 | 已读官方 Skill 未列出对应端点 | 暂无已确认的开放接口或授权路径 |
| 收藏记录 | 本人近期收藏 1 条，含 `FavTime` | 本人近期收藏已实测。文档还列出收藏夹列表与内容接口。其他用户需 OAuth 授权，接口限定公开范围，近期接口仅返回最近一批 |
| 直答生成结果 | `choices[0].message.content` 非空 | 当前账号的直答权限可用，返回生成式回答 |

覆盖数表示字段在样本中存在且非空，数值 0 计为有效值。样本中未观察到的字段仍受接口和样本范围限制。

来源见官方 Skill 的 [HTTP API](../zhihu-cli-skill/zhihu/references/http-api.md)、[用户数据 API](../zhihu-cli-skill/zhihu/references/user-api.md)、[本人创作能力](../zhihu-cli-skill/zhihu/references/creator.md) 和 [黑客松 OAuth](../zhihu-cli-skill/zhihu/references/hackathon-oauth.md)。

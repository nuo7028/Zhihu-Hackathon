# 知乎接口验证

验证日期为 2026-11-26。已向官方搜索和直答端点发送不带凭证的真实 HTTPS 请求。

| 接口 | 线上结果 | 需要的凭证或权限 |
| --- | --- | --- |
| 知乎搜索 `GET /api/v1/content/zhihu_search` | HTTP 200，业务码 20001，未返回数据 | Access Secret，以及账号的搜索调用权限和额度 |
| 知乎直答 `POST /v1/chat/completions` | HTTP 401 | Access Secret，以及账号的直答调用权限和额度 |
| 近期收藏 `GET /api/v1/user/collections` | 待授权样本复测 | 本人使用 Access Secret。其他用户需要用户 OAuth Token 和应用的对应访问权限 |
| 本人全文与单篇统计 | 待权限和本人内容样本复测 | Access Secret 所属账号本人内容，并开通 `user_content_detail` 或 `creator_content_stats` |

下表按官方 Skill 所述标明数据可用范围。搜索和直答的成功响应尚待本机 Access Secret 验证。

| 数据 | 官方接口与字段 | 可用范围与权限 |
| --- | --- | --- |
| 标题 | 搜索 `Title` | 搜索权限 |
| 正文 | 本人全文 `Data.Body` | 本人内容且需全文接口权限。公开搜索结果仅提供摘要 |
| 摘要 | 搜索 `ContentText` | 搜索权限 |
| 作者 | 搜索 `AuthorName` | 搜索权限，字段为昵称 |
| 发布时间 | 搜索 `EditTime`，用户创作列表或收藏项 `CreatedAt` | 搜索时间可能是更新时间。用户数据中的创建时间受接口与授权范围限制 |
| 点赞量 | 搜索 `VoteUpCount` | 搜索权限，字段语义为赞同数 |
| 评论量 | 搜索 `CommentCount` | 搜索权限 |
| 浏览量 | 本人单篇统计 `Metrics` | 文档说明本人创作统计可提供浏览量，具体响应字段待测。搜索文档未列出 |
| 曝光量 | 搜索及已读统计文档未列出已确认字段 | 待官方确认本人统计是否提供及适用条件 |
| 原文链接 | 搜索 `Url` | 搜索权限，带溯源参数 |
| 历史浏览记录 | 已读官方 Skill 未列出开放接口 | 暂无已确认权限路径 |
| 收藏记录 | 收藏夹列表、收藏夹内容、近期收藏，近期条目含 `FavTime` | 本人使用 Access Secret。其他用户需额外 OAuth 授权，接口限定公开范围。近期接口只返回最近一批 |
| 直答生成结果 | `choices[0].message.content` | 直答权限，为生成式回答 |

来源见官方 Skill 的 [HTTP API](../zhihu-cli-skill/zhihu/references/http-api.md)、[用户数据 API](../zhihu-cli-skill/zhihu/references/user-api.md)、[本人创作能力](../zhihu-cli-skill/zhihu/references/creator.md) 和 [黑客松 OAuth](../zhihu-cli-skill/zhihu/references/hackathon-oauth.md)。

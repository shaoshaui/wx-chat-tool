# 用 Vue 3 + uni-app 做了个免费工具箱，图片和视频去水印、趣味测评、证件排版都能用

做「工具箱掉落了」时，我在首页给去水印留了两个入口。手里已经有张图，点「图片去水印」。手里只有一段从短视频 App 复制出来的分享文案，点「视频去水印」。名字就差几个字，点进去后的事情却完全不同。把两种操作塞到一页里，光是让用户先弄明白该传什么，就够绕一圈了。

后来首页还放上了趣味测评和证件排版。一个是做完就想发给朋友看看，一个是线上办事真能省几步。「工具箱掉落了」现在有微信小程序、手机网页和 PC 端，常用工具可以免费体验。做这几页时，最花心思的地方是同一个按钮点下去，浏览器和微信各自该怎么接住。

## 图片要上传，视频从分享链接开始

![图片去水印页面](https://raw.githubusercontent.com/shaoshaui/wx-chat-tool/217d113a5100bc8a3a7f07a7c4e517a0e8674440/readme-images/image-remove-watermark.webp)

图片去水印这页，选一张照片 → 开始处理 → 预览并保存。网页端用 `FormData` 和 `fetch` 上传，小程序走 `uni.uploadFile`。两边使用同一个响应格式。拿到结果就展示预览，请求出错就提示重试，没识别到明显水印也有单独的提示。

这里容易踩的坑是把 HTTP 200 当成处理成功。接口返回 `detected: false` 时，前端会提示没识别到明显水印。真正有结果时，才检查图片内容和文件名，显示预览和保存入口。 [查看图片上传与结果处理](https://github.com/shaoshaui/wx-chat-tool/blob/217d113a5100bc8a3a7f07a7c4e517a0e8674440/src/utils/watermark-service.ts)

![视频去水印页面](https://raw.githubusercontent.com/shaoshaui/wx-chat-tool/217d113a5100bc8a3a7f07a7c4e517a0e8674440/readme-images/video-watermark.webp)

视频这页让用户直接粘贴整段分享文案。服务读取其中的链接，再把结果按视频或图片返回。前端遇到视频就显示播放器，遇到图集就给出图片预览。没有找到可用媒体时，页面会把解析失败说明白。来源页只提供带水印版本时，结果页会标出来。对前端来说，能告诉用户卡在哪一步，比统一弹一个「处理失败」更管用。 [查看媒体结果的处理逻辑](https://github.com/shaoshaui/wx-chat-tool/blob/217d113a5100bc8a3a7f07a7c4e517a0e8674440/src/packages/watermark/media.ts)

## 测完想「叫朋友来测」，链接得跳对地方

![E 人 I 人浓度测试页面](https://raw.githubusercontent.com/shaoshaui/wx-chat-tool/217d113a5100bc8a3a7f07a7c4e517a0e8674440/readme-images/social-energy.webp)

做 E 人 I 人浓度测试时，我更在意答完那一刻。看到结果，通常最想说的是「你也做一下，看咱俩会不会一样」。如果朋友点开分享卡片却回到首页，还要再搜一遍测评名称，这份兴趣多半就在路上耗完了。

所以微信分享路径会带上当前测评的 `mode`，好友点开直接进入那套题。网页端做的是复制题目标题、邀请文案和页面链接，发到聊天里就能用。

这里还有一个可以复用的小做法。页面用本地题库算出结果，先展示报告，再提交记录。保存遇到网络问题时，答题结果仍然可看，存档失败会单独提示。 [查看答题、分享与存档](https://github.com/shaoshaui/wx-chat-tool/blob/217d113a5100bc8a3a7f07a7c4e517a0e8674440/src/packages/daily/assessment.vue)

## 两张证件图排成 A4，最容易弄混的是尺寸

![证件材料复印排版页面](https://raw.githubusercontent.com/shaoshaui/wx-chat-tool/217d113a5100bc8a3a7f07a7c4e517a0e8674440/readme-images/document-copy.webp)

身份证正反面放在同一张 A4 上，手机里看着挺简单，开发时得分清三件事。A4 纸是 **210 × 297 毫米**，导出图片按 **200 DPI** 计算像素，PDF 用 **pt** 定页面大小。预览可以随着窗口变窄，导出照样按纸张规格走。

裁切、旋转和摆放位置由排版逻辑算好。画布负责画出整页，pdf-lib 再把这张 JPG 放进单页 A4 PDF。网页端使用独立的导出 Canvas，避免页面画布自带的像素比缩放裁掉输出。小程序端获取页面 Canvas 节点，再把结果写成文件。 [查看 A4 排版逻辑](https://github.com/shaoshaui/wx-chat-tool/blob/217d113a5100bc8a3a7f07a7c4e517a0e8674440/src/packages/document-copy/index/index.logic.ts)

## 这套前端怎么组织

项目用 **Vue 3、uni-app、TypeScript、Vite 和 Sass**。首页、分类和搜索共用工具目录，目录里放工具 ID、关键词和页面路径。PC 单独做了宽屏首页，工具页还能继续用原来的逻辑。

微信侧把办公、测评和去水印等工具放进业务分包。构建时会检查入口页面、组件文件和同步跨分包引用。网页端证件排版在生成 PDF 时才导入 pdf-lib。要了解这个项目的跨端实现，可以从首页、工具页和构建脚本这三处看起。 [查看小程序构建校验](https://github.com/shaoshaui/wx-chat-tool/blob/217d113a5100bc8a3a7f07a7c4e517a0e8674440/scripts/build-mp.mjs)

除此之外，还有图片压缩、长图拼接、证件照换底色、PDF 合并和 BMI。处理手头的文件时用搜索找功能，测评可以直接从首页点进去。

## 在线体验与前端源码

![工具箱掉落了 PC 首页](https://raw.githubusercontent.com/shaoshaui/wx-chat-tool/217d113a5100bc8a3a7f07a7c4e517a0e8674440/readme-images/desktop-home.webp)

电脑上可以先试图片去水印，手里有分享文案也可以试试视频入口。 [PC端工具箱掉落了官网](https://wanwans.bond/)

GitHub 上公开了前端源码。在线去水印和测评存档需要服务接口，体验完整流程可以用官网或微信小程序。 [GitHub 前端仓库](https://github.com/shaoshaui/wx-chat-tool/tree/main)

微信搜索 **工具箱掉落了**，或扫一扫下方小程序码。

![工具箱掉落了小程序码](https://raw.githubusercontent.com/shaoshaui/wx-chat-tool/217d113a5100bc8a3a7f07a7c4e517a0e8674440/readme-images/mini-program.png)

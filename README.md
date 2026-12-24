# 工具箱掉落了

一个集合图片、视频、文档、生活计算、健康管理、趣味测评和民生服务的在线工具平台。

支持微信小程序、H5 和 PC 网页端。

<p align="center"><b>打开网页或微信小程序，快速找到需要的工具</b></p>

<p align="center">
  <img src="readme-images/mini-program.png" width="360" alt="工具箱掉落了微信小程序码" />
</p>
<p align="center"><b>微信扫一扫，即可打开工具箱掉落了小程序</b></p>

<p align="center"><img src="readme-images/desktop-home.webp" width="560" alt="PC 首页" /></p>
<p align="center"><a href="https://wanwans.bond/">PC端工具箱掉落了官网</a></p>

## 亮点

- **工具丰富**：覆盖图片、视频、PDF、Word、生活计算、健康管理、趣味娱乐和趣味测评。
- **三端适配**：同一套 uni-app 前端适配微信小程序、H5 和 PC。
- **本地处理**：图片压缩、图片改尺寸、图片拼接、视频压缩、视频裁剪和 GIF 生成支持本地处理。
- **证件照工具**：支持去背、换底色、规格选择、查看大图和排版打印。
- **去水印工具**：支持视频分享链接解析和图片去水印。
- **分包加载**：微信小程序按工具模块拆分，进入工具时按需加载。

## 界面预览

<p align="center">
  <img src="readme-images/mobile-home.webp" width="280" alt="小程序首页" />
  <img src="readme-images/mobile-category.webp" width="280" alt="分类页面" />
  <img src="readme-images/mobile-search.webp" width="280" alt="搜索页面" />
</p>

<p align="center">
  <img src="readme-images/video-watermark.webp" width="220" alt="视频去水印页面" />
  <img src="readme-images/image-remove-watermark.webp" width="220" alt="图片去水印页面" />
  <img src="readme-images/bmi.webp" width="220" alt="BMI 页面" />
</p>

<p align="center">
  <img src="readme-images/id-photo.webp" width="220" alt="证件照页面" />
  <img src="readme-images/social-energy.webp" width="220" alt="E 人 I 人浓度测试页面" />
</p>

## 工具目录

| 分类 | 工具 |
| --- | --- |
| 图片处理 | 证件材料复印排版、图片格式转换、证件照制作、图片拼接、拼豆、图片压缩、长图拼接、图片改尺寸、九宫格切图、二维码生成、图片加水印、图片去水印 |
| 文件工具 | Word 转 PDF、PDF 转图片、图片转 PDF、PDF 合并、PDF 拆分、PDF 转 Word、OCR 图片识字、文件压缩 |
| 视频处理 | 去水印、视频压缩、视频裁剪、视频转 GIF |
| 生活计算 | 房贷、工资、养老金、退休年龄、单位换算、校准尺子、比价、日期间隔、保质期、年终奖、个税、公积金、餐饮投资 |
| 日常工具 | 亲戚关系计算器、选择困难助手、万年历、倒计时 |
| 健康助手 | BMI 计算、基础代谢率、盆底肌训练 |
| 理财 / 股市 | 复利 / 定投、随便算算、做 T 收益、补仓成本、减仓成本、涨跌板推演 |
| 趣味娱乐 | 打牌记账、星座计算器、幸运大转盘、九宫格抽奖 |
| 民生服务 | 国家政务服务平台、电子社保卡、12333 |
| 趣味测评 | 过年聚会人格、性格主导色、E 人 I 人浓度、荣格心理原型、恋爱脑浓度 |

## 技术栈

- Vue 3、uni-app、TypeScript、Vite、Sass
- Canvas、PDF-LIB、FFlate、GIF 编码工具、Lunar TypeScript
- 微信小程序分包和按需加载

## 前端架构

微信小程序、H5 和 PC 共用 uni-app 前端工程。页面层包含首页、分类、搜索和个人中心。工具层按日常、文档、办公、股市、图片、视频和去水印模块组织。微信小程序使用分包加载，H5 和 PC 使用响应式页面与桌面布局。

## 目录结构

    wx-chat-tool/
    ├── src/
    │   ├── pages/               # 首页、分类、搜索、个人中心
    │   ├── packages/            # 日常、文档、办公、股市、工具和去水印分包
    │   ├── components/          # 导航、工具列表、推荐和测评组件
    │   ├── utils/               # 工具目录、分享、埋点和文件处理
    │   └── styles/              # 全局样式和主题变量
    ├── scripts/                 # H5 和小程序构建脚本
    ├── public/                  # Web 公共资源
    ├── project.config.json      # 微信开发者工具配置
    ├── src/manifest.json        # uni-app 应用配置
    ├── src/pages.json           # 页面和分包配置
    └── package.json

## 开发

需要 Node.js 20 或更高版本。

        npm ci
    npm run typecheck
    npm run dev:h5

微信小程序开发使用 `npm run build:mp:dev`，微信开发者工具打开 `dist/dev/mp-weixin`。

生产构建使用 `npm run build:h5` 和 `npm run build:mp`，产物位于 `dist/build/h5` 和 `dist/build/mp-weixin`。

## 在线体验

完整体验图片处理、视频工具、证件照、PDF、趣味测评和抽奖功能，请访问 [工具箱掉落了官网](https://wanwans.bond/)。

> 今天收藏，明天少搜一遍。

## 关于

👋 欢迎来到工具箱掉落了！

📦 一个集合生活、办公、图片、视频、文档和金融计算等多种实用功能的在线工具平台。

✨ 去水印、证件照制作、图片压缩、PDF 转 Word、长图拼接、二维码生成……

💰 房贷计算、工资计算、股市辅助工具，生活中常用的计算和查询功能也一应俱全。

🎯 无需安装多个软件，打开网站或小程序，就能快速找到需要的工具。

🚀 持续更新，不断解锁更多实用功能。

❤️ 让每一个小工具，都能解决一个小问题。

喜欢的话可以打赏一下作者！

<p align="center">
  <img src="readme-images/about-wechat-pay.jpg" width="220" alt="微信支付支持二维码" />
  <img src="readme-images/about-alipay.jpg" width="220" alt="支付宝支持二维码" />
  <img src="readme-images/about-wechat-official.jpg" width="260" alt="微信公众号二维码" />
</p>

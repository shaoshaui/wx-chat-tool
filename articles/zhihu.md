# 我做了个免费工具箱，能给图片和视频去水印，还能测 E 人 I 人、排证件

想把一张自己做的图重新用在别处，翻到的却是带角标的旧版本。想整理之前发过的视频，手机里剩下的又只有一条分享链接。遇到这种事，我最烦的是工具还没用上，已经先开了三四个网页。

所以我做了「工具箱掉落了」。去水印放在首页能找到的地方，图片和视频各有一个入口。还顺手把平时会用到的证件排版也放进去了。至于 E 人 I 人浓度测试，是我想留一个能发给朋友一起玩的东西。常用工具免费体验，有微信小程序，也能直接在手机或电脑浏览器打开。

![工具箱掉落了小程序首页](https://raw.githubusercontent.com/shaoshaui/wx-chat-tool/217d113a5100bc8a3a7f07a7c4e517a0e8674440/readme-images/mobile-home.webp)

## 有图就选图，有链接就粘贴

如果手里是图片，打开「图片去水印」，选一张自己有权处理的图，处理完先看结果，觉得合适再保存。我做这个页面时，希望打开就知道下一步点哪儿，选完图就能开始处理。像水印刚好压在脸、头发或一排小字上，修出来的细节会受原图影响，保存前可以放大看一下。

![图片去水印页面](https://raw.githubusercontent.com/shaoshaui/wx-chat-tool/217d113a5100bc8a3a7f07a7c4e517a0e8674440/readme-images/image-remove-watermark.webp)

手里只有视频分享内容的话，就打开「视频去水印」。从原 App 复制出来的那一整段文案可以直接粘贴，里面有标题和口令也不用自己删。能解析的视频和图集会在结果页里预览。遇到失效链接，或者来源只给带水印的版本，页面会告诉你这次拿到了什么。

![视频去水印页面](https://raw.githubusercontent.com/shaoshaui/wx-chat-tool/217d113a5100bc8a3a7f07a7c4e517a0e8674440/readme-images/video-watermark.webp)

## 一个人做题挺快，发到朋友群里才有意思

E 人 I 人测试里有两道题挨得很近，一道问「在聚会上，我常是活跃气氛的人」，另一道问「我平时话不多」。我挺喜欢把这两句放在一起。平时话少的人，碰到熟人也可能聊得停不下来。把题发给朋友，聊着聊着就容易冒出一句「这不就是你吗」。

工具箱里可以测 **E 人 I 人浓度、性格主导色、恋爱脑浓度**，还有荣格心理原型和过年聚会人格。答完会有结果页，可以发给朋友做同一套题，也可以从「我的」里翻之前的测评记录。

![E 人 I 人浓度测试页面](https://raw.githubusercontent.com/shaoshaui/wx-chat-tool/217d113a5100bc8a3a7f07a7c4e517a0e8674440/readme-images/social-energy.webp)

## 办材料那天，证件排版值得留着

身份证正反面两张图，窗口要的是同一张 A4。可以用「证件材料复印排版」把两张图摆好，加一句用途说明，再导出 JPG 或 PDF 发去打印。要的是蓝底或白底证件照，就去「证件照制作」换底色、选尺寸、放大看一下边缘，再排到相纸上。

![证件材料复印排版页面](https://raw.githubusercontent.com/shaoshaui/wx-chat-tool/217d113a5100bc8a3a7f07a7c4e517a0e8674440/readme-images/document-copy.webp)

![证件照制作页面](https://raw.githubusercontent.com/shaoshaui/wx-chat-tool/217d113a5100bc8a3a7f07a7c4e517a0e8674440/readme-images/id-photo.webp)

其余的小功能可以到用时再找。报名系统嫌图片太大就搜「图片压缩」，手里有几份 PDF 就搜「PDF 合并」，想算 BMI 或日期间隔，直接输这几个字就能找到。

## 在哪儿打开

电脑上可以直接打开网页。我更习惯在电脑上做证件排版、核对 PDF，屏幕大一点，调整起来顺手。 [PC端工具箱掉落了官网](https://wanwans.bond/)

![工具箱掉落了 PC 首页](https://raw.githubusercontent.com/shaoshaui/wx-chat-tool/217d113a5100bc8a3a7f07a7c4e517a0e8674440/readme-images/desktop-home.webp)

微信搜 **工具箱掉落了**，也可以扫一扫下面的小程序码。

![工具箱掉落了小程序码](https://raw.githubusercontent.com/shaoshaui/wx-chat-tool/217d113a5100bc8a3a7f07a7c4e517a0e8674440/readme-images/mini-program.png)

如果你也在做工具类小程序，我把 Vue 3 + uni-app 的前端源码放到了 GitHub，能看到页面、文件处理和三端适配的写法。 [GitHub 前端仓库](https://github.com/shaoshaui/wx-chat-tool/tree/main)

你最想在微信里随手解决的事是什么？我想看看，大伙儿平时都在哪些小事上折腾了太久。

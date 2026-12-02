# 第三方材料

项目代码当前为 private，未声明开源授权。第三方依赖保留各自 license，
正式分发前由项目所有者决定自身许可并检查依赖授权。

项目技能：
- vercel-labs/agent-skills / react-best-practices：SKILL.md 标注 MIT；
  固定快照未找到独立 LICENSE 文件，保留其原始 metadata、来源与 commit。
- openai/skills / security-best-practices：保留技能自带 LICENSE.txt，
  同时归档至 .agents/licenses/security-best-practices.txt。
- supabase/agent-skills：保留上游 LICENSE 至 .agents/licenses/supabase-postgres-best-practices.txt。
- heroui-inc/heroui / react 技能：Apache License 2.0，保留技能自带 LICENSE.txt，
  同时归档至 .agents/licenses/heroui-react.txt。

来源和准确 SHA 见 .agents/skills-lock.json，未经审查不变更原始材料。
公开素材 R2 中的工作台样例图由内置 image_gen 生成，不代表真实客户商品或生成结果。参考站研究不构成品牌素材授权。

官网工具菜单沿用工作台所用的 Tabler Icons 3.52.0 线形图标，MIT 许可随[菜单图标文件](../apps/site/public/home/navigation-icons.svg)保留。

页脚的社媒图标取自项目已安装的 Tabler Icons 3.51.0。MIT 许可原文随 [SVG](../apps/web/public/brand/lycobo-footer-socials.svg) 保留。

全局加载动画使用 [react-spinners](https://github.com/davidhu2000/react-spinners) 0.17.1 的 `HashLoader`，依赖遵循 MIT 许可。

## DesignBookmark Command button

灵感库的搜索按钮使用 [DesignBookmark Command button](https://designbookmark.com/motion-src/react/command-button.tsx) 标注为 MIT 的动效参数。组件位于 `apps/web/src/components/command-button.tsx`，使用项目控件和文案重新实现。

## 首页展示素材与历史参考

2026-12-02，松绿冲锋衣、香柠黄手提包两组商品图由同级 `gen-image` CLI 生成。先以项目原有示例图生成冲锋衣平铺照与手袋棚拍照，再分别以新图为参考生成上身照和包扣特写。白底主图和深孔雀绿手提广告照以手袋棚拍与搭扣特写为参考生成。首屏左侧的正面与侧面图分别取自白底照和侧光棚拍照，均以透明底 WebP 展示。手握提手特写裁自深孔雀绿广告照，连接环和包侧走线取自棚拍原片。这组图片用于演示同款商品的上架素材。

首页收尾区的深绿空棚光影横幅（`closing-studio-light.webp`）使用同级 `gen-image` CLI 通过文生图生成，作为装饰背景随页面提供。

工作台「主图制作」封面由同级 `gen-image` CLI 以项目香柠黄手提包为参考生成。表单横幅和工具菜单缩略图取自同一张钴蓝棚拍图。

商品与家纺工作流的七张 WebP 由同级 `gen-image` CLI 以项目运动鞋宣传图和鼠尾草绿床品场景图为参考生成。鞋履组包含灰底参考图、棚拍侧面、鞋面细节和以新主图为参考单独生成的上脚照。床品组包含卧室、包边和套件叠放三张画面。图片用于官网功能演示。

2026-11-29 新分支 `feat/claid-landing-redesign` 参考 `claid.ai` 视觉结构重构首页，全部 16 张展示图（原图白底小卡、自然光棚拍、街拍穿搭、家纺铺床、微距材质与运动鞋广告）均由同级 `gen-image` CLI 生成并转为 WebP，存放于 `apps/web/public/landing/claid/`。同款商品的原图与场景图使用参考图模式生成以保持形态一致，图片仅用于功能示例。

2026-11-25 历史暗色首页素材发布于 R2 的 `site-20261125/landing/`。

登录页图片发布于 R2 的 `site-20261125/auth/`。暖光模特图以用户提供的截图为布光参考，猫咪油画为原创，两张都由同级 `gen-image` CLI 生成。梵高 1889 年《星空》使用 Wikimedia Commons 标记为公有领域的 Google Arts & Culture 数字复本，转换为 WebP 后在页面内裁切。[Wikimedia Commons 文件与授权](https://commons.wikimedia.org/wiki/File:Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg)

## 阿里巴巴普惠体 3.0

用户于2026-11-10确认主站中英文统一使用阿里巴巴普惠体3.0，替换思源黑体。官方字体文件版本3.01，使用55 Regular、65 Medium、75 SemiBold、85 Bold，对应400／500／600／700。源文件从[阿里巴巴字体官网](https://www.alibabafonts.com/)提供的字体地址获取，SHA256固定在 `scripts/fonts/subsets.json`；四个字重均保留源字体版权与排版元数据，转换为同源加载的字符切片WOFF2，不附带完整TTF，不依赖字体CDN。来源及[官方法律声明](https://www.yuque.com/yiguang-wkqc2/hgpff0/nus9wiinq4aeiegy)见 `apps/web/public/fonts/alibaba-puhuiti-3/NOTICE.txt`，生成与验证见[字体维护](heroui-components.md#自托管字体)。

## Logo 图形与定制字标

Lycobo 使用由 C 形与圆点组成的图形标志和独立绘制的几何字标。c／o／b 共用圆角矩形构造。登录页、浏览器图标、安装图标与通知图标使用同一 C 形标志。Logo 使用自有向量轮廓，正文使用上述普惠体自托管切片。已发出的验证码邮件使用的旧图片地址由静态资源规则返回新图标。

## React Bits 许可原文

Astro 首页商品／家纺展板的鼠标透镜改编自 [React Bits Dot Field](https://www.reactbits.dev/backgrounds/dot-field)。官网构建产物随附 [许可声明](../apps/site/public/home/dot-field-notice.txt)。

Astro 首屏的素材滑轨参考 [React Bits Flex Carousel](https://reactbits.dev/components/flex-carousel) 的横向过渡与边缘收拢效果，使用 Astro、CSS 和浏览器原生事件实现。

首屏下方的电商标志滚动参考 [React Bits Logo Loop](https://www.reactbits.dev/animations/logo-loop) 的无缝循环，在 Astro 中用 CSS 实现。标志保存在 [平台素材目录](../apps/site/public/home/platforms)，用于识别电商平台，商标归各品牌所有。来源如下。

- TikTok Shop 使用 [LogoTeka 的深底版本](https://logo-teka.com/es/tiktok-shop/)。
- Amazon、Temu、Walmart、Shopee、Etsy、Lazada 使用 Wikimedia Commons 文件页保存的版本。[Amazon](https://commons.wikimedia.org/wiki/File:Amazon_logo.svg) · [Temu](https://commons.wikimedia.org/wiki/File:Temu_logo.svg) · [Walmart](https://commons.wikimedia.org/wiki/File:Walmart_logo_(2025;_Alt).svg) · [Shopee](https://commons.wikimedia.org/wiki/File:Shopee.svg) · [Etsy](https://commons.wikimedia.org/wiki/File:Etsy_logo.svg) · [Lazada](https://commons.wikimedia.org/wiki/File:Lazada_(2019).svg)
- Shopify、eBay、AliExpress 使用 [SVGL 素材库快照](https://github.com/pheralb/svgl/tree/d11faf16e695c805b87920c496a1746401e23e4b/static/library)。

```text
MIT + Commons Clause License Condition v1.0

Copyright (c) 2026 David Haz

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, and distribute the Software **as part of an application, website, or product**, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

## Commons Clause Restriction

You may use this Software, including for any commercial purpose, **so long as you do not sell, sublicense, or redistribute the components themselves-whether alone, in a bundle, or as a ported version.**

The same restriction covers the React Bits tools (Background Studio, Texture Lab, Shape Magic, Center Stage, Sound Lab and any tools added later) and the sounds in the sound library. **You may not sell, sublicense, or redistribute the tools or the sounds themselves, or offer the tools or a substantially similar copy of them as a hosted service-whether alone, in a bundle, or as a ported version.**

What you make with the tools is yours to use. You can use exported code, images, videos, and audio files in any personal or commercial application, website, or product, including paid ones. **You may not sell or redistribute the exports on their own, either individually or as the product itself, such as a sound, texture, background, or template pack.**

## No Warranty

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

灵感库的九张模型入口示例于 2026-10-21 由 image_gen 分格生成。六张商品样图于 2026-11-10 从 image_gen 示例图集切出，图集仅供浏览器测试使用。两组均为示例素材。

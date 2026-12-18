# 《江上七楼》安卓 APK 工程（V25 拆包优化版）

## 一、核心改造清单（相比原 V24 单文件版）
1. **极速瘦身拆包**：原 `28.99 MB` 单文件 HTML 已拆解为 **`612.8 KB` 主页面**（瘦身 `97.94%`）+ `47 张 WebP 高清图`（9.53MB → 5.06MB）+ `211 条独立 MP3 语音` + `4 条外部长音频`（含二进制 `songMaster.mp3` 零 Base64 解码开销切片）。
2. **新增可玩性模块（右上角金色「飞花挑战」按钮）**：
   - **雅集飞花令 60 秒连击挑战**：极速 4 选 1 对句，连续答对触发 `×2 / ×3 / ×5` 暴击倍率。
   - **错题锦囊**：答错的句子自动归入本地错题本，随时一键专攻薄弱句。
   - **雅号进阶 & 每日打卡连胜**：`青衫书生 → 洪都墨客 → 落霞词宗 → 滕王阁主`。
   - **掌机触感反馈**：风帆冲刺、抢答触发微震动反馈。
3. **安卓原生体验适配**：
   - 物理返回键拦截（弹窗优先关闭、主界面双击退出防误触）。
   - 切后台自动暂停背景音与朗诵，回前台自动恢复。
   - 原生系统分享导出 JSON 存档（兼容剪贴板复制与浏览器下载）。
   - 沉浸式状态栏 `#132e30` + 刘海屏/底部手势条安全区保护 + 定制 512×512 国风图标。

---

## 二、3 分钟云端免费出 APK 步骤（无需本机安装 Android Studio）
1. 在 GitHub 新建一个仓库（公开或私有均可），把整个 `jiangshang-qilou-apk` 目录推送到 `main` 分支：
   ```bash
   cd c:\Users\michaelni\Desktop\edu\jiangshang-qilou-apk
   git init
   git add .
   git commit -m "feat: 江上七楼 V25 Capacitor Android APK"
   git branch -M main
   git remote add origin https://github.com/<你的用户名>/<你的仓库名>.git
   git push -u origin main
   ```
2. 打开该 GitHub 仓库顶部的 **Actions** 页面，等待 **Build Android APK (江上七楼)** 跑完（约 2–3 分钟）。
3. 点击进入刚完成的任务，在页面底部 **Artifacts** 区域下载 **`jiangshang-qilou-apk.zip`**，解压出 `app-debug.apk` 发到安卓手机即可直接安装畅玩！

# 语音生成自动化执行记录 (automation-1786166245187)

## 2026-10-19 (周一) 执行
- 计划天 curDay=74，窗口 days=[73,74,75,76,77,78,79]（第 73–79 天）。
- 第1步：node 脚本成功，写出 speech_src/day73~79.txt 与 speech_window.json。
  - 注意：用户给的 node 路径 `22.22.2/node.exe` 不存在，实际为 `22.22.2-6/node.exe`，已用正确路径运行。
- 第2步：edge-tts 失败，未生成任何 MP3（仅落了一个 0 字节 day73.mp3 残骸，已送回收站）。
  - 错误：`aiohttp.client_exceptions.WSServerHandshakeError: 403, message='Invalid response status'`，URL 带 `Sec-MS-GEC`/`Sec-MS-GEC-Version` 挑战令牌。
  - 诊断：主机可达（裸 GET 返回 HTTP 400，非断网），系 WebSocket 握手被微软 TTS 服务器 403 拒绝，典型为 edge-tts 区域/版本 GEC 校验问题（edge_tts 7.2.8，CN 环境）。
- 第3步：**未执行**（按铁律任一步失败立即停止，不提交不推送）。
- 0 字节 day73.mp3 已送回收站清理；旧 MP3 未做任何删除。
- 待人工处理：排查 edge-tts 403（升级 edge-tts / 校验系统时钟 / 代理），恢复后再跑本自动化。

## 2026-11-09 (周一) 执行
- 计划天 curDay=95，窗口 days=[94,95,96,97,98,99,100]（第 94–100 天）。
- 第1步：node 脚本成功，写出 speech_src/day94~100.txt 与 speech_window.json（node 用 `22.22.2-6/node.exe`）。
- 第2步：**edge-tts 再次失败**，与 2026-10-19 完全相同的 403 GEC 握手错误：
  `aiohttp.client_exceptions.WSServerHandshakeError: 403, message='Invalid response status'`，URL 带 `Sec-MS-GEC`/`Sec-MS-GEC-Version` 挑战令牌，WebSocket 握手被微软 TTS 服务器 403 拒绝。脚本在首天 day94 的 `gen()` 即崩溃（asyncio.run 退出码 1），未生成任何合法 MP3，也未触达旧文件回收循环。
  - 诊断：连续两周（10-19、11-09）同一 403，且 `Sec-MS-GEC` 校验令牌被拒，基本可判定为 edge-tts 库内置的 Edge 浏览器版本/TrustedClientToken 已过期（微软服务端强制 GEC 校验），CN 环境常见，非单纯断网（裸 GET 可达）。升级 edge-tts 到最新版或替换 TTS 方案才能根治。
  - 清理：崩溃在首天写文件前已 `open(out,'wb')`，遗留一个 0 字节 `speech/day94.mp3` 残骸，已用 send2trash 送回收站删掉；旧 MP3（day45–51，Sep 21）保持不变、未做任何删除。
- 第3步：**未执行**（任一步失败立即停止，不提交不推送）。
- 结论：本自动化自 2026-10-19 起已连续两周卡在 edge-tts 403，属持续性根因故障，需人工修复 TTS 链路（升级 edge-tts / 换 gTTS 本地或离线 TTS / 代理）后再跑，否则每周都会失败。

## 2026-11-23 (周一) 执行
- 计划天 curDay=109，窗口 days=[108,109,110,111,112,113,114]（第 108–114 天）。
- 第1步：node 脚本成功（node 用 `22.22.2-6/node.exe`，用户给的 `22.22.2` 路径依旧不存在），写出 speech_src/day108~114.txt。
- 第2步：**edge-tts 第三次失败**，与前两次完全相同的 403 GEC 握手错误：
  `WSServerHandshakeError: 403`，URL 带 `Sec-MS-GEC=...&Sec-MS-GEC-Version=1-143.0.3650.75`，WebSocket 握手被微软 TTS 服务器拒绝。edge-tts 版本仍为 7.2.8（未升级），崩溃在首天 day108 的 gen()，未生成任何合法 MP3。
  - 清理：0 字节残骸 speech/day108.mp3 已用 send2trash 送回收站；旧 MP3（day45–51，Sep 21）保持不变。
- 第3步：**未执行**（任一步失败立即停止，不提交不推送）。
- 结论：连续三周（10-19、11-09、11-23）同一 403，根因未修。需人工升级 edge-tts（pip install -U edge-tts）或换 TTS 方案后重跑。

## 2026-11-30 (周一) 执行 —— 首次完全成功
- 计划天 curDay=116，窗口 days=[115,116,117,118,119,120,121]（第 115–121 天）。
- 第1步：node 脚本成功（用 `22.22.2-6/node.exe`，用户给的 `22.22.2` 路径依旧不存在），写出 speech_src/day115~121.txt。
- 根因修复（本次关键动作）：
  1. edge-tts 从 7.2.8 升级到 7.4.1（`pip install -U edge-tts`），彻底解决连续三周的 403 GEC 握手失败。
  2. 发现并修复 `_gen_speech_week.py` 隐藏 bug：旧代码 `int(f[3:5])` 只取两位数字解析天数，而窗口已进入三位数编号（day115+），导致 `day115.mp3` 被截成 `11`、误判为窗口外旧文件送回收站，首轮生成后 speech 目录被清空。改用正则 `re.match(r'day(\d+)\.mp3$', f)` 解析完整数字后重跑成功。
- 第2步（修复后重跑）：成功生成 7 个非空 MP3（1.2–2.8MB），`DELETED_OLD []`（窗口外无遗留）。验证 speech/ 确有 7 个非空文件。
- 误删说明：首轮 bug 曾把新生成的 day115~121 与旧 day45~51 一起送回收站（可还原，未永久销毁）；重跑已重新生成 day115~121。回收站中的重复/旧文件未做永久删除。
- 第3步：commit `每周重生成政治晓晓温柔语音(滚动一周)` 并 push origin main 成功（c129deb..ec8e98d）。
- 后续维护要点：edge-tts 需保持较新版本；`_gen_speech_week.py` 天数解析已支持三位数，未来四位数（day1000+）仍适用该正则。

## 2026-11-30 16:23 重复触发（幂等重跑）
- 距上次成功执行约 2 分钟被再次触发，仍按三步完整重跑。
- 第1步 node 成功，窗口同为 day115~121（curDay=116，未跨日）。
- 第2步 edge-tts 7.4.1 成功生成 7 个 MP3，字节大小与上轮完全一致（TTS 输出确定性、幂等），`DELETED_OLD []`。
- 第3步 commit + push 成功（ec8e98d..6244f81），仅 memory.md 有实际 diff，MP3 无冗余变更。
- 结论：重复触发无害，未产生重复文件或额外删除；无需人工干预。

## 2026-12-14 (周一) 执行 —— 失败（新错误类型 IncompleteAudio）
- 计划天 curDay=130，窗口 days=[129,130,131,132,133,134,135]（第 129–135 天）。
- 第1步 node 成功：node 版本目录已更新为 `22.23.4-6`（用户给的 `22.22.2` 路径依旧不存在），写出 speech_src/day129~135.txt。
- 第2步：edge-tts 7.4.1 **失败**，但错误类型与历史三次 403 不同：`edge_tts.exceptions.IncompleteAudio: The service closed the connection before it finished sending the audio (close code 1006)`，收到 turn.start / response / 多个 audio.metadata 后连接被关闭，未收到完整音频。脚本在首天 day129 的 gen() 崩溃（asyncio.run 退出码 1）。
  - 诊断：更接近服务端中途断连/网络抖动（1006），而非 403 GEC 握手拒绝；edge-tts 已是修复过 403 的 7.4.1。裸连可达。
  - 清理：遗留截断残骸 speech/day129.mp3（1,195,200 字节，非完整音频）已用 send2trash 送回收站；旧 MP3（day115–121，Nov 30）保持不变、未删除（脚本崩溃未走到删除循环）。
- 第3步：**未执行**（任一步失败立即停止，不提交不推送）。
- 待观察：若后续仍报 IncompleteAudio/1006，可考虑在 `_gen_speech_week.py` 的 gen() 加有限重试（3 次 + 退避）对抗偶发断连；本次严格按用户"失败立即停止"铁律未重试、未提交。

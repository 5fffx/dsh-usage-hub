# DSH Usage Hub · 用量中心

在 DeepSeek Harness 的 **设置 → 用量中心** 里查看本机 Token 统计，按服务商对照用量和账户余额。公开版基于 [helloxkk/dsh-scope](https://github.com/helloxkk/dsh-scope) 0.3.0，插件名、接口和统计缓存都已分开。

**适配范围**　DSH 0.4.0-rc.1。前端已构建，普通安装不需要运行构建脚本。其他版本尚未验证。

## 安装与卸载

使用桌面端内置的 DSH CLI（Windows 为安装目录中的 `resources/runtime/cli/bin/dsh.cmd`），或在桌面端插件管理界面安装 GitHub 上的版本。独立安装包名为 `dsh-usage-hub-5fffx`，仓库与显示名称保持不变。

如果先前已经安装本仓库的旧版（包名 `dsh-usage-hub`），请先确认来源确实为 `5fffx/dsh-usage-hub`，卸载它并重启，再安装新版。原本地统计缓存及可选窗口数据路径保持不变；请勿将旧版与新版同时启用。其他作者发布的同名包不属于本项目。

先启动桌面端一次以初始化配置，再从托盘完整退出。对于命令行，使用桌面端自带的 `dsh`（而非 npm 安装的 CLI）；详见 [DSH 0.4.0-rc.1 桌面端文档](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.4.0-rc.1/apps/desktop/README.md#bundled-command-runtime)。

```sh
dsh plugin --profile desktop add github:5fffx/dsh-usage-hub --ignore-scripts
```

安装后从托盘完整退出 DSH，再重新打开。也可以先下载仓库，把下面的绝对路径换成本机仓库路径，使用本地链接安装。两种方式选一种即可。

```sh
dsh plugin --profile desktop add "dsh-usage-hub-5fffx@link:/absolute/path/to/dsh-usage-hub" --ignore-scripts
```

原版也提供会话上下文按钮。若看到两个类似的按钮，可在插件设置中停用其中一个插件。卸载用量中心后重启 DSH。

```sh
dsh plugin --profile desktop remove dsh-usage-hub-5fffx
```

网页端（npm 安装的 DSH CLI）请使用 `--profile web`，例如：

```sh
dsh plugin --profile web add github:5fffx/dsh-usage-hub --ignore-scripts
```

## 两个页面各看什么

**应用用量** 显示本地会话的累计 Token、52 周热力图、每日模型趋势和模型占比。会话标题栏的按钮可以查看当前上下文，需要宿主提供 token-meter。

**服务商** 可切换今日、本月和累计视图。这里按 DSH 记录的服务商 ID 归类，合计只覆盖下表四个 ID。自定义别名、其他模型和来源未知的记录可能只出现在应用用量页。

| 服务商 | 统计标识 | 余额查询来源 |
| --- | --- | --- |
| DeepSeek | `deepseek-account` | DSH 已登录账户，按币种合计钱包与赠金 |
| Kimi | `moonshotai-cn` | `MOONSHOTAI_CN_API_KEY`，请求 `api.moonshot.cn` |
| 阶跃星辰 | `stepfun` | `STEPFUN_API_KEY`，请求 `api.stepfun.com` |
| MiniMax | `minimax-cn` | `MINIMAX_CN_API_KEY`，请求 `api.minimaxi.com` |

在 DSH 里配置相应凭据。点击 **向已配置的服务商查询余额** 后，插件才会发起余额请求。在本次页面内点刷新会重新查询。缺少密钥或查询权限时，仍能查看本地用量。MiniMax 未返回钱包金额时会尝试查询套餐，显示接口返回的一个模型的当前周期计数。套餐、额度单位和账单以服务商控制台为准。

Token 按本地日期统计，含非缓存输入、输出、缓存读取和写入。余额可能计入其他设备或应用的消费，不能按本机 Token 总量直接推算。**官网充值** 链接会打开服务商网站，付款前请自行核对域名、账号和金额。

## 数据与权限

- 插件读取当前 DSH 的会话记录，在本机按会话缓存累计结果，不向余额接口发送聊天内容。缓存含会话 ID、时间、模型名和统计数据。
- 主机接口要求 DSH 身份验证，只接受本机回环访问。服务商密钥从 DSH 凭据服务读取，仅由主机端向对应的固定 HTTPS 接口发送，前端不接收密钥。
- 缓存位置为 `<DSH_HOME>/storages/dsh-usage-hub-cache.json`。没有设置 `DSH_HOME` 时，默认根目录为 `~/.dsh`。卸载插件不会自动清掉这个文件。如需清除，请先退出 DSH，只删除这个插件的缓存文件。
- 默认使用官网链接。可选的 Windows 独立窗口需要自行编译，使用单独的 WebView2 用户目录，可能保存登录状态。请勿分享该目录、真实余额截图或凭据。

## 开发与测试

使用 Node.js 24 和 pnpm 11，在仓库根目录执行以下命令。

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm run build
pnpm run check
pnpm pack
```

编辑 `src/client.cjs` 后重新构建 `lib/client.js`。主机端入口是 `lib/index.js`。测试使用合成会话和模拟余额响应，不需要真实 API 密钥。测试不代表所有账户类型都有查询权限。

### 可选的 Windows 独立窗口

只适用于 Windows x64 的本地链接安装。需要 .NET Framework 4.8、WebView2 Runtime 和已解压的 [Microsoft.Web.WebView2 SDK 1.0.4402.50](https://www.nuget.org/packages/Microsoft.Web.WebView2/1.0.4402.50)。在仓库根目录用 PowerShell 执行，参数指向解压后含有 `lib` 和 `runtimes` 的目录。

```powershell
.\windows\build.ps1 -SdkPath 'D:\WebView2SDK'
```

在启动 DSH 的环境里设置 `DSH_USAGE_HUB_WEBVIEW=1`，完整重启后才会显示独立窗口按钮。关闭窗口会刷新余额。要停用该功能，移除变量后重启。独立窗口的数据保存在 `<DSH_HOME>/storages/dsh-usage-hub-webview/`。删除该目录会清除独立窗口的登录状态。发行包不包含可执行文件、WebView2 库或个人数据。

## 许可与来源

本项目使用 [MIT 许可证](LICENSE)。感谢 helloxkk 的 dsh-scope，以及 ZCode 和 Recharts 的贡献。原项目声明及修改说明见 [NOTICE.md](NOTICE.md)，前端打包依赖的许可证见 [THIRD-PARTY.txt](THIRD-PARTY.txt)。本项目由社区维护，与 DeepSeek 及其他服务商无官方隶属关系。

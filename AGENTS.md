# Physics Lab 项目协作与自动部署规则

## 改动后自动推送部署
在本仓库完成代码、实验或题库改动并通过本地验证后，**无需再次询问确认**，直接提交并推送到 `origin/main`，由 `.github/workflows/deploy-cloudflare.yml` 自动完成云端全量校验并发布至 `https://huang-physics.top`。

### 执行要求
1. **推送前同步检查**：提交或推送前确认已基于最新 `origin/main`（必要时先 `git fetch origin`），严禁使用 `--force` 覆盖远程历史。
2. **先验证再提交**：
   - 修改 JS/MJS 或 Worker 代码：运行对应 `node --check` 及相关单测；
   - 修改页面或静态资源：运行 `node scripts/check-content.mjs`；涉及交互或导出逻辑时补充本地 Playwright 验证。
3. **精准暂存**：仅提交本次业务改动，绝不提交 `artifacts/`、`.dev.vars`、临时脚本或未确认的无关修改。
4. **提交者身份**：若本机未配置全局 Git 用户名/邮箱，使用 `-c user.name="HSL" -c user.email="hsl1122@mail.ustc.edu.cn"`。
5. **反馈结果**：推送成功后给出 commit hash、改动文件清单与 GitHub Actions 查看链接（`https://github.com/asuayu/physic-lab/actions`）。

### 例外（必须暂停并告知用户）
- 用户明确说明「先不上线」「仅本地测试」或仅做分析咨询；
- 校验失败、存在 Git 合并冲突，或涉及不可逆/不向后兼容的 D1 数据库迁移。

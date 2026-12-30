import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile, readdir, stat, mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, join, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { allExperiments, visibleExperiments } from "../src/data/experiments.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const dist = resolve(root, process.env.BROWSER_TEST_DIST || "dist");
const mime = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2", ".ico": "image/x-icon" };
const experimentPaths = new Set(allExperiments.map(item => item.link));
let server;
let browser;
async function checkRingControlPlacement(page) {
    const layout = await page.locator(".demo-controls").evaluate((toolbar) => {
        toolbar.scrollIntoView({ block: "start", behavior: "instant" });
        const play = toolbar.querySelector("#play-btn").getBoundingClientRect();
        const diagram = document.querySelector("#circle-svg").getBoundingClientRect();
        const chart = document.querySelector(".circle-panel").getBoundingClientRect();
        return { playTop: play.top, diagramBottom: diagram.bottom, height: innerHeight,
            gap: chart.top - toolbar.getBoundingClientRect().bottom };
    });
    assert.ok(layout.playTop >= 0 && layout.diagramBottom <= layout.height + 1,
        "The play button and complete ring diagram must fit together in one viewport");
    assert.ok(layout.gap >= 0 && layout.gap <= 16,
        "The ring diagram must sit directly below the playback controls");
}
async function htmlPaths(dir, prefix = "") {
    const result = [];
    for (const entry of await readdir(dir, { withFileTypes: true })) {
        const path = `${prefix}/${entry.name}`;
        if (entry.isDirectory()) result.push(...await htmlPaths(join(dir, entry.name), path));
        else if (entry.name.endsWith(".html")) result.push(path);
    }
    return result;
}
try {
    let baseUrl = process.env.BROWSER_TEST_URL;
    if (!baseUrl) {
        await stat(join(dist, "index.html"));
        server = createServer(async (request, response) => {
            try {
                const pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
                const file = resolve(dist, "." + (pathname.endsWith("/") ? pathname + "index.html" : pathname));
                if (!file.startsWith(dist + sep)) { response.writeHead(403).end(); return; }
                const body = await readFile(file);
                response.writeHead(200, { "content-type": `${mime[extname(file)] || "application/octet-stream"}; charset=utf-8` });
                response.end(body);
            } catch { response.writeHead(404).end(); }
        });
        await new Promise((done) => server.listen(0, "127.0.0.1", done));
        baseUrl = `http://127.0.0.1:${server.address().port}`;
    }
    browser = await chromium.launch({ headless: true, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"], ...(process.env.BROWSER_TEST_CHANNEL ? { channel: process.env.BROWSER_TEST_CHANNEL } : {}) });
    const pages = await htmlPaths(join(root, "public"));
    for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
        const context = await browser.newContext({ viewport });
        await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: new URL(baseUrl).origin });
        async function copyParameters() {
            await page.locator(".lab-tools summary").click();
            await page.getByRole("button", { name: "复制参数链接", exact: true }).click();
            return page.evaluate(() => navigator.clipboard.readText());
        }
        let commentsFixture = false;
        const sampleReply = (id) => ({ id, nickname: "测试回复", content: `分页回复 ${id}`, createdAt: 1700000000, deleted: false });
        // Browser checks exercise static pages; the real Worker/D1 API has its own isolated test suite.
        await context.route("**/api/comments**", (route) => {
            const url = new URL(route.request().url());
            if (commentsFixture && url.pathname === "/api/comments/42/replies") {
                return route.fulfill({ json: { replies: [sampleReply(48)], hasMore: false, nextCursor: null } });
            }
            return route.fulfill({ json: {
                ok: true, total: commentsFixture ? 7 : 0, hasMore: false, turnstileRequired: false, turnstileSiteKey: null,
                comments: commentsFixture ? [{ id: 42, nickname: "测试主留言", content: "回复分页测试", createdAt: 1700000000, deleted: false,
                    replies: [43, 44, 45, 46, 47].map(sampleReply), replyCount: 6, hasMoreReplies: true, nextReplyCursor: 47 }] : [],
            } });
        });
        const page = await context.newPage();
        const pageErrors = [];
        const assetFailures = [];
        page.on("pageerror", (error) => pageErrors.push(error.message));
        page.on("response", (response) => {
            if (response.status() >= 400 && new URL(response.url()).origin === new URL(baseUrl).origin) assetFailures.push(`${response.status()} ${response.url()}`);
        });
        for (const path of pages) {
            pageErrors.length = 0;
            assetFailures.length = 0;
            await page.goto(new URL(path, baseUrl).href, { waitUntil: "networkidle" });
            if (experimentPaths.has(path)) {
                if (path === "/浙江2026运动学大题.html") {
                    assert.equal(await page.locator("#paperView").isVisible(), true, `${path} should open on the exam paper view`);
                    assert.equal(await page.locator("#labView").isHidden(), true, `${path} should not auto-jump to 3D lab view`);
                    await page.locator("#enterLabBtn").click();
                    await page.locator("#labView").waitFor({ state: "visible" });
                }
                await page.waitForFunction(() => [...document.querySelectorAll("canvas, svg[data-lab-export]")].some((surface) => {
                    const box = surface.getBoundingClientRect();
                    return box.width > 0 && box.height > 0 && (surface.localName === "svg"
                        ? surface.viewBox.baseVal.width > 0 && surface.viewBox.baseVal.height > 0
                        : surface.width > 0 && surface.height > 0);
                }));
                const launcherBox = await page.locator(".pl-comments-launcher").boundingBox();
                assert.ok(launcherBox.width < 180, `${path} comment launcher must not inherit full-width page buttons`);
                const malformedSteps = await page.locator('input[type="range"][id]:not([step="any"]):not([data-lab-step="off"])').evaluateAll(ranges => ranges.filter(input => {
                    const row = input.closest(".lab-range-steps, .range-steps");
                    if (!row || row.children.length !== 3 || row.children[1] !== input
                        || row.firstElementChild.tagName !== "BUTTON" || row.lastElementChild.tagName !== "BUTTON") return true;
                    if (!input.getClientRects().length) return false;
                    const [less, slider, more] = [...row.children].map(el => el.getBoundingClientRect());
                    return less.right > slider.left + 1 || slider.right > more.left + 1 || slider.width < 24;
                }).map(input => input.id));
                assert.deepEqual(malformedSteps, [], `${path} slider buttons must flank the native slider`);

            }
            assert.deepEqual(pageErrors, [], `${path} (${viewport.width}px) pageerror`);
            assert.deepEqual(assetFailures, [], `${path} (${viewport.width}px) missing resources`);
        }
        await page.goto(new URL("/追及相遇.html", baseUrl).href);
        await page.getByRole("button", { name: "跳到速度相等" }).click();
        assert.equal(await page.locator("#time").textContent(), "2.00 s");
        assert.equal(await page.locator("#distance").textContent(), "12.00 m");
        assert.match(await page.locator("#status").textContent(), /距离最大临界时刻/);
        await page.getByRole("button", { name: "跳到两车相遇" }).click();
        assert.equal(await page.locator("#time").textContent(), "6.90 s");
        assert.equal(await page.locator("#distance").textContent(), "0.00 m");
        assert.equal(await page.locator("#star").getAttribute("visibility"), "visible");
        await page.locator("#forward").click();
        assert.match(await page.locator("#status").textContent(), /甲已超过乙/);
        await page.locator("#reset").click();
        assert.equal(await page.locator("#distance").textContent(), "10.00 m");
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "Pursuit must fit mobile width");

        await page.goto(new URL("/电场电势分布.html", baseUrl).href);
        await page.locator("#bisector").click();
        await page.waitForFunction(() => document.querySelector("#readout").textContent.includes("φ(A) 0.0 V · φ(B) 0.0 V"));
        const flat = await page.locator("#profile-trace").getAttribute("d");
        assert.ok([...flat.matchAll(/[ML][0-9.]+ ([0-9.]+)/g)].every(([, y]) => Number(y) === 119));
        await page.locator("#axis").click();
        await page.waitForFunction(() => document.querySelector("#readout").textContent.includes("穿过点电荷"));
        const split = await page.locator("#profile-trace").getAttribute("d");
        assert.equal((split.match(/M/g) || []).length, 3);
        await page.locator('[data-step="q1:1"]').click();
        await page.waitForFunction(() => document.querySelector("#charge1").textContent === "+3.1 nC");
        await page.locator("#pickA").click();
        await page.locator("#map").press("ArrowUp");
        await page.waitForFunction(() => document.querySelector("#points").textContent.includes("A (-3.00, 0.10)"));
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "Potential must fit mobile width");
        console.log(`页面加载与资源检查通过：${pages.length} 页，${viewport.width}px。`);
        await page.goto(baseUrl, { waitUntil: "networkidle" });
        const search = page.locator("#experiment-search");
        await search.fill("科里奥利");
        assert.equal(await page.locator(".anim-card:visible").count(), 1);
        assert.equal(new URL(page.url()).searchParams.get("q"), "科里奥利");
        await page.reload({ waitUntil: "networkidle" });
        assert.equal(await search.inputValue(), "科里奥利");
        await page.locator('[data-filter="optics"]').click();
        assert.equal(await page.locator(".anim-card:visible").count(), 0);
        assert.equal(await page.locator("#empty-state").isVisible(), true);
        assert.equal(new URL(page.url()).searchParams.get("category"), "optics");
        await page.locator("#clear-filters").click();
        const mathCount = visibleExperiments.filter(item => item.categoryId === "math").length;
        const mathCards = page.locator('.anim-card[data-category="math"]:visible');
        assert.equal(await mathCards.count(), 0);
        assert.equal(await page.locator(".anim-card:visible").count(), visibleExperiments.length - mathCount);
        await search.fill("数学探究");
        assert.equal(await mathCards.count(), 0);
        await page.locator('[data-filter="math"]').click();
        assert.equal(await mathCards.count(), mathCount);
        await page.reload({ waitUntil: "networkidle" });
        assert.equal(await mathCards.count(), mathCount);
        await page.locator("#clear-filters").click();
        assert.equal(await mathCards.count(), 0);
        assert.equal(new URL(page.url()).search, "");
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true, "Homepage must fit mobile width");
        assert.deepEqual(pageErrors, [], `Homepage (${viewport.width}px)`);
        assert.deepEqual(assetFailures, [], `Homepage resources (${viewport.width}px)`);
        if (process.env.BROWSER_SCREENSHOTS === "1") {
            const output = join(root, "artifacts", "browser");
            await mkdir(output, { recursive: true });
            await page.screenshot({ path: join(output, `gallery-${viewport.width}.png`) });
        }

        assert.equal(await page.locator("#daily-gallery .daily-card").count(), 0, "Daily cards must not mount on the homepage");
        await search.fill("拍频");
        assert.equal(await page.locator("#daily-gallery .daily-card").count(), 0, "Homepage search must not mount daily cards");
        await page.locator('[data-filter="community-tools"]').click();
        const beatCard = page.locator('#daily-gallery a.daily-card[href="/daily-lab/2026-12-17.html"]');
        await beatCard.waitFor({ state: "visible" });
        await beatCard.scrollIntoViewIfNeeded();
        await beatCard.locator("img").evaluate(img => img.decode());
        assert.equal(await page.locator("#daily-gallery iframe, #daily-gallery details").count(), 0);
        assert.equal(await page.locator(".anim-card:visible").count(), 0, "Search still filters tool cards separately");
        await Promise.all([page.waitForURL("**/daily-lab/2026-12-17.html"), beatCard.press("Enter")]);
        await page.locator("#beat-zero").click();
        assert.match(await page.locator("#beat-result").textContent(), /没有拍频|无拍频|同频/);
        await page.getByRole("link", { name: "返回留言工具区分类" }).click();
        await beatCard.waitFor({ state: "visible" });
        assert.equal(new URL(page.url()).hash, "#daily-gallery");
        await page.locator('[data-filter="all"]').click();
        assert.equal(await page.locator("#daily-gallery .daily-card").count(), 0);
        await page.goto(baseUrl, { waitUntil: "networkidle" });

        const practiceFilter = page.getByRole("button", { name: "练习题演示", exact: true });
        const bankLink = page.getByRole("link", { name: "高考题库", exact: true });
        const [practiceBox, bankBox] = await Promise.all([practiceFilter.boundingBox(), bankLink.boundingBox()]);
        assert.ok(practiceBox && bankBox && Math.abs(practiceBox.y - bankBox.y) < 1
            && bankBox.x >= practiceBox.x + practiceBox.width, "Gaokao bank must sit next to the practice demos");
        const conclusions = page.getByRole("link", { name: "常用二级结论", exact: true });
        const conclusionsBox = await conclusions.boundingBox();
        assert.ok(conclusionsBox && Math.abs(conclusionsBox.y - bankBox.y) < 1
            && conclusionsBox.x >= bankBox.x + bankBox.width, "Conclusion cards must sit next to the question bank");
        await conclusions.click();
        await page.getByRole("heading", { name: "目录与使用说明" }).waitFor();
        assert.equal(await page.locator(".chapter").count(), 14);
        await page.locator('.toc a[href="#c01"]').click();
        await page.locator('#k01-01 button[title="放大阅读"]').click();
        await page.locator("#focus[open]").waitFor();
        await page.keyboard.press("Escape");
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "Conclusion cards must fit the viewport");
        await page.locator("#home").click();
        await practiceFilter.click();
        assert.equal(new URL(page.url()).searchParams.get("category"), "exercise-demo");
        await bankLink.click();
        const yearButtons = page.locator("#year-list button");
        const addQuestion = page.locator("#question-list").getByRole("button", { name: "加入题目栏" }).first();
        await addQuestion.waitFor();
        const years = await yearButtons.evaluateAll(buttons => buttons.map(button => Number(button.dataset.year)));
        assert.ok(years.length > 1 && years.every((year, index) => index === 0 || year < years[index - 1]), "Gaokao years must be newest first");
        await addQuestion.click();
        await yearButtons.nth(1).click();
        await addQuestion.click();
        await page.reload();
        await yearButtons.first().waitFor();
        const mobileBasket = page.locator("#open-basket");
        if (await mobileBasket.isVisible()) await mobileBasket.click();
        const word = page.locator("#export-word");
        await word.waitFor();
        await page.waitForFunction(() => !document.querySelector("#export-word").disabled);
        const selectedTitles = page.locator("#basket-list .basket-item-title");
        const savedOrder = await selectedTitles.allTextContents();
        assert.equal(savedOrder.length, 2, "Gaokao basket must persist questions from both years");
        await page.locator('#basket-list [data-basket-action="down"]').first().click();
        assert.deepEqual(await selectedTitles.allTextContents(), savedOrder.toReversed());
        const downloadPromise = page.waitForEvent("download");
        await word.click();
        assert.match((await downloadPromise).suggestedFilename(), /（学生版）\.docx$/i);
        await page.evaluate(() => { window.print = () => { window.document.body.dataset.printed = "true"; }; });
        await page.locator("#export-pdf").click();
        await page.waitForFunction(() => document.body.dataset.printed === "true");
        assert.equal(await page.locator(".gaokao-print-question").count(), 2);
        assert.equal(await page.locator(".gaokao-print-solution").count(), 0);
        await page.locator(".gaokao-print-close").click();

        if (await mobileBasket.isVisible()) await mobileBasket.click();
        await page.locator("#basket-mode-solution").click();
        const solutionWordPromise = page.waitForEvent("download");
        await word.click();
        assert.match((await solutionWordPromise).suggestedFilename(), /（解析版）\.docx$/i);
        await page.evaluate(() => { delete window.document.body.dataset.printed; });
        await page.locator("#export-pdf").click();
        await page.waitForFunction(() => document.body.dataset.printed === "true");
        assert.equal(await page.locator(".gaokao-print-solution").count(), 2);
        await page.locator(".gaokao-print-close").click();

        const firstPaperItem = page.locator("#paper-export-list .paper-export-item").first();
        await firstPaperItem.waitFor();
        const paperWordPromise = page.waitForEvent("download");
        await firstPaperItem.locator('[data-export-mode="student"][data-export-format="word"]').click();
        assert.match((await paperWordPromise).suggestedFilename(), /（学生版）\.docx$/i);
        await page.evaluate(() => { delete window.document.body.dataset.printed; });
        await firstPaperItem.locator('[data-export-mode="solution"][data-export-format="pdf"]').click();
        await page.waitForFunction(() => document.body.dataset.printed === "true");
        assert.match(await page.locator("#gaokao-print-title").innerText(), /解析版/);
        assert.ok(await page.locator(".gaokao-print-solution").count() > 0);
        await page.locator(".gaokao-print-close").click();
        assert.equal(await page.locator(".question-demo").count(), 0, "Unrelated exam questions must not show a demo");
        await yearButtons.filter({ hasText: "2024 年" }).click();
        const paperFilter = page.locator("#paper-filter");
        await paperFilter.locator('option[value="2024/湖南"]').waitFor({ state: "attached" });
        await paperFilter.selectOption("2024/湖南");
        await page.locator("#type-filter").selectOption("计算题");
        const question15 = page.locator('[data-question-id="q_7075c6fa480954d394b55d4231be62f2"]');
        const demoLink = question15.getByRole("link", { name: "看第（3）问演示", exact: true });
        await demoLink.waitFor();
        assert.equal(await page.locator(".question-demo").count(), 1);
        const [demoTab] = await Promise.all([page.waitForEvent("popup"), demoLink.click()]);
        await demoTab.locator("#circle-svg").waitFor();
        assert.equal(decodeURIComponent(new URL(demoTab.url()).pathname), "/圆环碰撞.html");
        await demoTab.close();
        assert.equal(await paperFilter.inputValue(), "2024/湖南", "Opening the demo must leave the exam selection intact");
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "Gaokao question bank must fit mobile width");
        assert.deepEqual(pageErrors, [], `Gaokao bank (${viewport.width}px)`);
        assert.deepEqual(assetFailures, [], `Gaokao bank resources (${viewport.width}px)`);

        await page.goto(new URL("/科里奥利效应.html", baseUrl).href, { waitUntil: "networkidle" });
        const play = page.locator("#play");
        await play.click();
        assert.match(await play.innerText(), /播放|开始|继续/);
        await play.click();
        assert.match(await play.innerText(), /暂停/);
        await page.locator("#reset").click();
        await page.locator("#latitude").focus();
        await page.keyboard.press("Home");
        await page.waitForFunction(() => document.querySelector("#latitudeText").textContent.includes("S"));
        assert.match(await page.locator("#latitudeText").innerText(), /S/);

        commentsFixture = true;
        const launcher = page.locator(".pl-comments-launcher");
        await launcher.focus();
        await page.keyboard.press("Tab");
        assert.equal(await page.evaluate(() => document.querySelector(".pl-comments-drawer").contains(document.activeElement)), false, "Closed dialog must be outside the tab sequence");
        await launcher.click();
        await page.getByRole("button", { name: /加载更多回复/ }).click();
        await page.getByText("分页回复 48", { exact: true }).waitFor();
        assert.equal(await page.getByRole("button", { name: /加载更多回复/ }).count(), 0);
        assert.equal(await page.evaluate(() => document.querySelector(".pl-comments-drawer").contains(document.activeElement)), true, "Reply pagination retains keyboard focus");
        await page.keyboard.press("Escape");
        assert.equal(await page.locator(".pl-comments-drawer").isVisible(), false);
        assert.equal(await launcher.evaluate((element) => element === document.activeElement), true, "Closing the dialog restores focus");
        commentsFixture = false;

        await page.goto(new URL("/半波损失.html", baseUrl).href, { waitUntil: "networkidle" });
        await page.locator('[data-scene="film"]').click();
        const filmStep = direction => page.locator(`.lab-range-steps:has(#nFilm) [data-lab-step="${direction}"]`);
        await filmStep("up").click();
        assert.equal(await page.locator("#nFilmValue").textContent(), "1.34");
        await filmStep("down").click();
        assert.equal(await page.locator("#nFilmValue").textContent(), "1.33");
        const precisionTrigger = page.getByRole("button", { name: "参数微调", exact: true });
        await precisionTrigger.click();
        const precision = page.getByRole("dialog", { name: "参数微调", exact: true });
        const precisionParameter = precision.getByRole("combobox", { name: "选择参数" });
        const precisionValue = precision.getByRole("textbox", { name: "参数数值" });
        assert.equal(await precisionParameter.locator('option[value="nFrom"]').count(), 0, "Hidden scene sliders are excluded");
        await precisionParameter.selectOption("nFilm");
        assert.equal(await precisionValue.inputValue(), "1.33", "Scaled sliders use the displayed physical value");
        await precision.getByRole("button", { name: "加一个步长" }).click();
        assert.equal(await page.locator("#nFilmValue").textContent(), "1.34", "Nudge drives the original simulation listener");
        await precisionValue.fill("1.506");
        await precisionValue.press("Enter");
        assert.equal(await page.locator("#nFilm").inputValue(), "151", "Direct entry snaps to the native range grid");
        assert.match(await precision.getByRole("status").textContent(), /1.51/);
        await precisionValue.fill("4");
        await precisionValue.press("Enter");
        assert.equal(await precisionValue.getAttribute("aria-invalid"), "true");
        assert.equal(await page.locator("#nFilm").inputValue(), "151", "Out-of-range values do not modify the experiment");
        await page.keyboard.press("Escape");
        assert.equal(await precision.isVisible(), false);
        assert.equal(await precisionTrigger.evaluate((element) => element === document.activeElement), true);
        for (const id of ["nTop", "nFilm", "nSub"]) {
            await page.locator(`#${id}`).focus();
            await page.keyboard.press("Home");
        }
        await page.waitForFunction(() => document.querySelector("#readout").textContent.includes("R=0.00%"));
        for (const scene of ["rings", "interface", "film"]) {
            await page.locator(`[data-scene="${scene}"]`).click();
            assert.equal(await page.locator(`[data-pane="${scene}"]`).isVisible(), true);
        }
        await page.locator("#animateLight").uncheck();
        await page.locator("#animateLight").check();

        await page.goto(new URL("/有界磁场旋转圆.html", baseUrl).href, { waitUntil: "networkidle" });
        const magneticCanvas = page.locator("#simCanvas");
        const magneticLayout = await page.locator(".transport").evaluate(transport => {
            transport.scrollIntoView({ block: "start", behavior: "instant" });
            const controls = transport.getBoundingClientRect();
            const stage = document.querySelector("#stage").getBoundingClientRect();
            return { gap: stage.top - controls.bottom, canvasBottom: stage.bottom, height: innerHeight };
        });
        assert.ok(magneticLayout.gap >= 0 && magneticLayout.gap <= 12, "Playback sits directly above magnetic canvas");
        assert.ok(magneticLayout.canvasBottom <= magneticLayout.height + 1, "Playback and full magnetic canvas fit together");
        for (const mode of ["straight", "strip", "circular", "square", "triangle", "translate", "scale", "focus", "diverge", "confinement", "coverage", "rotate"]) {
            await page.locator(`[data-mode="${mode}"]`).click();
            assert.equal(await page.locator(`[data-mode="${mode}"]`).getAttribute("aria-pressed"), "true");
            assert.equal(await page.locator("#angle").isDisabled(), mode !== "rotate");
            assert.equal(await page.locator("#rotationControls").isVisible(), mode === "rotate");
            assert.equal((await page.locator("#modeExplanation").innerText()).length > 10, true);
        }
        const stepButton = (inputId, direction) => page.locator(
            `.range-steps:has(#${inputId}) [data-step-direction="${direction}"]`
        );
        const magneticProgress = page.locator("#sceneTimeline");
        assert.ok(await magneticProgress.isVisible(), "Rotation mode exposes the timeline too");
        assert.equal(await stepButton("sceneTimeline", "down").getAttribute("aria-disabled"), "true");
        await stepButton("sceneTimeline", "up").click();
        assert.equal(await magneticProgress.inputValue(), "1");
        assert.equal(await page.locator("#sceneProgress").innerText(), "0.1%");
        await stepButton("sceneTimeline", "down").click();
        assert.equal(await magneticProgress.inputValue(), "0");
        await stepButton("angle", "up").click();
        assert.equal(await page.locator("#angle").inputValue(), "62.1");
        assert.equal(await magneticProgress.inputValue(), "0");
        await page.locator('[data-mode="scale"]').click();
        await page.locator('#group-scale [data-scene-preset="1"]').click();
        await page.waitForFunction(() => document.querySelector("#stateText").textContent.includes("180°"));
        assert.equal(await page.locator("#scale-r").inputValue(), "0.5");
        await stepButton("scale-r", "down").click();
        assert.equal(await page.locator("#scale-r").inputValue(), "0.49");
        await stepButton("scale-r", "up").click();
        assert.equal(await page.locator("#scale-r").inputValue(), "0.5");
        await page.getByRole("button", { name: "参数微调", exact: true }).click();
        const scalePrecision = page.getByRole("dialog", { name: "参数微调" });
        assert.deepEqual(await scalePrecision.locator("option").evaluateAll(options => options.map(option => option.value)), ["scale-r"]);
        await scalePrecision.getByRole("button", { name: "加一个步长" }).click();
        assert.equal(await page.locator("#scale-r").inputValue(), "0.51");
        await scalePrecision.getByRole("button", { name: "关闭" }).click();
        await page.locator("#sceneTimeline").evaluate(input => {
            input.value = "500";
            input.dispatchEvent(new Event("input", { bubbles: true }));
        });
        await stepButton("sceneTimeline", "up").click();
        assert.equal(await magneticProgress.inputValue(), "501");
        assert.equal(await page.locator("#sceneProgress").innerText(), "50.1%");
        await magneticProgress.press("End");
        assert.equal(await magneticProgress.inputValue(), "1000");
        assert.equal(await stepButton("sceneTimeline", "up").getAttribute("aria-disabled"), "true");
        await stepButton("sceneTimeline", "down").click();
        assert.equal(await magneticProgress.inputValue(), "999");
        assert.equal(await page.locator("#playbackStatus").innerText(), "已暂停");
        await page.locator('[data-mode="translate"]').click();
        await page.waitForFunction(() => document.querySelector("#stateText").textContent.includes("BC 相切"));
        await page.locator('[data-mode="focus"]').click();
        await page.waitForFunction(() => document.querySelector("#stateText").textContent.includes("会聚"));
        await page.locator('[data-mode="diverge"]').click();
        assert.equal(await page.locator("#diverge-spreadDeg").inputValue(), "50");
        await page.locator('[data-mode="confinement"]').click();
        await page.waitForFunction(() => document.querySelector("#stateText").textContent.includes("临界相切"));
        await page.locator('[data-mode="coverage"]').click();
        await page.waitForFunction(() => document.querySelector("#stateText").textContent.includes("3πr²/2"));
        await page.locator('[data-mode="rotate"]').click();
        const waitMagneticStatus = (expected) => page.waitForFunction(value => document.querySelector("#stateText").textContent === value, expected);
        await page.locator("#reachable").click();
        await waitMagneticStatus("轨迹与上板相交");
        await page.locator("#tangent").click();
        await waitMagneticStatus("临界相切");
        assert.match(await page.locator("#positionLabel").innerText(), /切点/);
        await page.locator("#unreachable").click();
        await waitMagneticStatus("轨迹与上板不相交");
        await page.locator('#chargeGroup [data-sign="-1"]').click();
        await page.locator("#tangent").click();
        await waitMagneticStatus("临界相切");
        await page.locator("#speed").selectOption("0.5");
        await page.locator("#launch").click();
        await page.waitForFunction(() => document.querySelector("#playbackStatus").textContent === "播放中");
        await page.waitForTimeout(80);
        await page.locator("#launch").click();
        await page.waitForFunction(() => document.querySelector("#playbackStatus").textContent === "已暂停");
        await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
        const pausedMagneticFrame = await magneticCanvas.evaluate(canvas => canvas.toDataURL());
        await page.waitForTimeout(120);
        assert.equal(await magneticCanvas.evaluate(canvas => canvas.toDataURL()), pausedMagneticFrame);
        await page.locator("#reset").click();
        assert.equal(await page.locator("#angle").inputValue(), "62");
        assert.equal(await page.locator("#height").inputValue(), "1.2");
        assert.equal(await page.locator("#speed").inputValue(), "1");
        assert.equal(await page.locator('#chargeGroup [data-sign="1"]').getAttribute("aria-pressed"), "true");
        await page.locator("#angle").evaluate(input => {
            input.value = "101.5";
            input.dispatchEvent(new Event("input", { bubbles: true }));
        });
        assert.equal(await page.locator("#angleValue").innerText(), "101.5°", "An exact manual angle must not snap silently");
        const shareMagnetic = new URL("/有界磁场旋转圆.html", baseUrl);
        shareMagnetic.searchParams.set("lab-state", JSON.stringify({ angle: "101.5", height: "1.2", exactTangent: true }));
        await page.goto(shareMagnetic.href, { waitUntil: "networkidle" });
        await waitMagneticStatus("临界相切");
        await page.locator("#reset").click();
        if (process.env.BROWSER_SCREENSHOTS === "1") {
            const output = join(root, "artifacts", "browser");
            await mkdir(output, { recursive: true });
            await page.locator(".demo").screenshot({ path: join(output, `magnetic-circle-${viewport.width}.png`) });
        }

        await page.goto(new URL("/镜像法感应电荷.html", baseUrl).href, { waitUntil: "networkidle" });
        await page.locator("#negative").click();
        assert.equal(await page.locator("#negative").getAttribute("class"), "active");
        await page.locator("#play").click();
        assert.match(await page.locator("#play").innerText(), /继续|播放/);
        await page.locator("#play").click();
        await page.locator("#potential").uncheck();
        await page.locator("#showSphereImages").uncheck();

        for (const [path, button, startsPaused] of [
            ["/配速v1.html", "#btnPause", false],
            ["/小船渡河v1.html", "#btnPlay", true],
            ["/波的干涉v1.html", "#btn_pause", false],
        ]) {
            await page.goto(new URL(path, baseUrl).href, { waitUntil: "networkidle" });
            if (startsPaused) await page.locator(button).click();
            await page.locator(button).click();
            assert.match(await page.locator(button).innerText(), /继续/);
            const canvas = page.locator("#simCanvas");
            await canvas.scrollIntoViewIfNeeded();
            await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
            const paused = await canvas.evaluate((element) => element.toDataURL());
            await page.waitForTimeout(150);
            assert.equal(await canvas.evaluate((element) => element.toDataURL()), paused, `${path} must remain visually stationary when paused`);
            await page.locator(button).click();
            await canvas.scrollIntoViewIfNeeded();
            await page.waitForTimeout(150);
            assert.notEqual(await canvas.evaluate((element) => element.toDataURL()), paused, `${path} must resume after play`);
        }

        await page.goto(new URL("/双凸透镜组合成像.html?access_token=test-secret#test-private", baseUrl).href, { waitUntil: "networkidle" });
        await page.locator("#spacedLens").click();
        await page.locator('[data-step="2"]').click();
        const lensLink = await copyParameters();
        assert.equal(new URL(lensLink).hash, "");
        assert.equal(lensLink.includes("test-secret"), false);
        assert.equal(new URL(lensLink).searchParams.has("access_token"), false);
        await page.goto(lensLink, { waitUntil: "networkidle" });
        assert.equal(await page.locator("#spacedLens").evaluate((button) => button.classList.contains("active")), true);
        assert.equal(await page.locator('[data-step="2"]').evaluate((button) => button.classList.contains("active")), true);
        assert.equal(await page.locator("#gap").isEnabled(), true);

        await page.goto(new URL("/镜像法感应电荷.html", baseUrl).href, { waitUntil: "networkidle" });
        await page.locator("#negative").click();
        const chargeLink = await copyParameters();
        await page.goto(chargeLink, { waitUntil: "networkidle" });
        assert.equal(await page.locator("#negative").evaluate((button) => button.classList.contains("active")), true);

        await page.goto(new URL("/配速v1.html", baseUrl).href, { waitUntil: "networkidle" });
        await page.locator("#scenarioSelect").selectOption("eq_v1");
        const presetLink = await copyParameters();
        await page.goto(presetLink, { waitUntil: "networkidle" });
        assert.equal(await page.locator("#scenarioSelect").inputValue(), "eq_v1");
        assert.equal(await page.locator("#input_v0_mag").inputValue(), "1");

        await page.goto(new URL("/向量叉乘.html", baseUrl).href, { waitUntil: "networkidle" });
        await page.locator("#reverse").click();
        await page.locator("#areaToggle").click();
        const vectorLink = await copyParameters();
        await page.goto(vectorLink, { waitUntil: "networkidle" });
        assert.equal(await page.locator("#reverse").getAttribute("aria-pressed"), "true");
        assert.equal(await page.locator("#areaToggle").getAttribute("aria-pressed"), "false");

        if (pages.includes("/圆环碰撞.html")) {
            await page.goto(new URL("/圆环碰撞.html", baseUrl).href, { waitUntil: "networkidle" });
            assert.equal(await page.locator("svg[data-lab-export]").count(), 3);
            assert.equal(await page.locator("canvas").count(), 0, "The ring experiment retains native SVG rendering");
            assert.equal(await page.locator("#event-rows tr").count(), 3);
            assert.equal(Number(await page.locator("#va-value").innerText()), 1.5);
            assert.equal(Number(await page.locator("#vb-value").innerText()), 3);
            assert.equal(Number(await page.locator("#vq-value").innerText()), 2);
            assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true, "Ring page must fit mobile width");
            await checkRingControlPlacement(page);
            await page.locator("#play-btn").click();
            await page.waitForFunction(() => Number(document.querySelector("#collision-fraction").value) > 0);
            await page.locator("#play-btn").click();
            assert.equal(await page.locator("#play-btn").getAttribute("aria-pressed"), "false");
            const pausedFraction = await page.locator("#collision-fraction").inputValue();
            await page.waitForTimeout(120);
            assert.equal(await page.locator("#collision-fraction").inputValue(), pausedFraction);
            await page.locator("#reset-btn").click();
            await page.locator("#next-btn").click();
            assert.equal(await page.locator("#current-event").innerText(), "2");
            await page.locator("#prev-btn").click();
            assert.equal(await page.locator("#current-event").innerText(), "1");
            await page.locator("#end-btn").click();
            assert.equal(await page.locator("#current-event").innerText(), "3");
            assert.equal(await page.locator("#sa-value").innerText(), await page.locator("#sb-value").innerText());
            if (process.env.BROWSER_SCREENSHOTS === "1") {
                const output = join(root, "artifacts", "browser");
                await mkdir(output, { recursive: true });
                await page.screenshot({ path: join(output, `ring-${viewport.width}.png`), fullPage: true });
            }

            await page.locator('[data-before="2"]').click();
            const beforeLink = await copyParameters();
            await page.goto(beforeLink, { waitUntil: "networkidle" });
            assert.equal(await page.locator("#collision-before").inputValue(), "2", "Shared links preserve the pre-collision state");
            await page.locator("#restitution").focus();
            await page.keyboard.press("Home");
            await page.locator("#pairs").fill("40");
            await page.locator("#pairs").press("Tab");
            assert.equal(await page.locator("#event-rows tr").count(), 81);
            await page.locator("#end-btn").click();
            assert.equal(await page.locator("#current-event").innerText(), "81");
            await page.locator("#prev-btn").click();
            assert.equal(await page.locator("#current-event").innerText(), "80");
            await page.locator("#segment-timeline").evaluate((input) => {
                input.value = "5000";
                input.dispatchEvent(new Event("input", { bubbles: true }));
            });
            const lateState = await page.locator("#collision-lab").evaluate((element) => ({
                gap: Number(element.dataset.gap), relative: Number(element.dataset.relative),
            }));
            assert.ok(Math.abs(lateState.gap - Math.PI) < 1e-10, "At n=40/e=0.2 the final segment preserves its half-circle gap");
            assert.notEqual(lateState.relative, 0, "Late relative velocity must not disappear through cancellation");
            await page.locator("#reset-btn").click();
            await page.locator("#next-btn").click();
            await page.locator("#segment-timeline").focus();
            await page.keyboard.press("Home");
            await page.keyboard.press("ArrowRight");
            const ringPosition = await page.evaluate(() => Object.fromEntries(
                ["collision-offset", "collision-fraction", "collision-before", "pairs", "restitution"].map((id) => [id, document.getElementById(id).value]),
            ));
            assert.equal(ringPosition["collision-offset"], "1");
            assert.ok(Number(ringPosition["collision-fraction"]) > 0 && Number(ringPosition["collision-fraction"]) < 0.01);
            const ringLink = await copyParameters();
            await page.goto(ringLink, { waitUntil: "networkidle" });
            const restoredPosition = await page.evaluate(() => Object.fromEntries(
                ["collision-offset", "collision-fraction", "collision-before", "pairs", "restitution"].map((id) => [id, document.getElementById(id).value]),
            ));
            assert.deepEqual(restoredPosition, ringPosition, "Shared links preserve early collision segments even when n=40 and e=0.2");

            await page.locator(".lab-tools summary").click();
            const options = [["0", 620, 450], ["1", 780, 450], ["2", 780, 150]];
            for (const [option, width, height] of options) {
                await page.getByRole("combobox", { name: "选择导出图形", exact: true }).selectOption(option);
                const downloaded = page.waitForEvent("download");
                await page.getByRole("button", { name: "导出图形 PNG", exact: true }).click();
                const download = await downloaded;
                assert.equal(await download.failure(), null);
                const png = await readFile(await download.path());
                assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
                assert.equal(png.readUInt32BE(16), width, "SVG export uses viewBox width");
                assert.equal(png.readUInt32BE(20), height, "SVG export uses viewBox height");
                const pixels = await page.evaluate(async (base64) => {
                    const image = new Image();
                    image.src = `data:image/png;base64,${base64}`;
                    await image.decode();
                    const canvas = document.createElement("canvas");
                    canvas.width = image.width;
                    canvas.height = image.height;
                    const ctx = canvas.getContext("2d");
                    ctx.drawImage(image, 0, 0);
                    const data = ctx.getImageData(0, 0, image.width, image.height).data;
                    let colored = 0;
                    for (let i = 0; i < data.length; i += 16) if (data[i] < 245 || data[i + 1] < 245 || data[i + 2] < 245) colored++;
                    return { corner: [...data.slice(0, 4)], colored };
                }, png.toString("base64"));
                assert.deepEqual(pixels.corner, [255, 255, 255, 255], "SVG export has an opaque white background");
                assert.ok(pixels.colored > 100, "SVG export contains the plotted diagram");
            }
            await page.locator(".pl-comments-launcher").click();
            await page.locator(".pl-comments-drawer[open]").waitFor();
            await page.getByRole("button", { name: "关闭留言", exact: true }).click();
            const offlineDownload = page.waitForEvent("download");
            await page.locator("#download-offline").click();
            const offlineFile = await offlineDownload;
            assert.match(offlineFile.suggestedFilename(), /离线版\.html$/);
            const offlineDir = await mkdtemp(join(tmpdir(), "ring-collision-"));
            const offlinePage = await context.newPage();
            try {
                const offlinePath = join(offlineDir, "ring-collision.html");
                await offlineFile.saveAs(offlinePath);
                await offlinePage.goto(pathToFileURL(offlinePath).href);
                await checkRingControlPlacement(offlinePage);
                assert.equal(await offlinePage.locator("#download-offline").count(), 0);
                const ringOfflinePlus = offlinePage.locator('.lab-range-steps:has(#restitution) [data-lab-step="up"]');
                assert.equal(await ringOfflinePlus.count(), 1, "Offline export rebinds one set of step buttons");
                const initialOfflineRestitution = Number(await offlinePage.locator("#restitution").inputValue());
                await ringOfflinePlus.click();
                assert.equal(Number(await offlinePage.locator("#restitution").inputValue()), Number((initialOfflineRestitution + 0.01).toFixed(2)));

                const offlinePrecisionTrigger = offlinePage.getByRole("button", { name: "参数微调", exact: true });
                assert.equal(await offlinePrecisionTrigger.count(), 1, "Offline export recreates exactly one precision editor");
                await offlinePrecisionTrigger.click();
                const offlinePrecision = offlinePage.getByRole("dialog", { name: "参数微调", exact: true });
                const offlineParameter = offlinePrecision.getByRole("combobox", { name: "选择参数" });
                assert.equal(await offlineParameter.locator('option[value$="timeline"]').count(), 0);
                await offlineParameter.selectOption("restitution");
                const previousRestitution = Number(await offlinePage.locator("#restitution").inputValue());
                await offlinePrecision.getByRole("button", { name: "加一个步长" }).click();
                assert.equal(Number(await offlinePage.locator("#restitution").inputValue()), Number((previousRestitution + 0.01).toFixed(2)));
                await offlinePrecision.getByRole("button", { name: "关闭" }).click();
                await offlinePage.locator("#play-btn").click();
                await offlinePage.waitForFunction(() => Number(document.querySelector("#collision-fraction").value) > 0);
                await offlinePage.locator("#reset-btn").click();
                assert.equal(await offlinePage.locator("#collision-fraction").inputValue(), "0");
            } finally {
                await offlinePage.close();
                await rm(offlineDir, { recursive: true, force: true });
            }
            console.log(`圆环播放布局、精确分享、PNG 与离线导出通过：${viewport.width}px。`);
        }

        await page.goto(new URL("/留言工具区.html", baseUrl).href);
        await page.getByRole("link", { name: /3D 演示.*追及相遇/ }).click();
        await page.locator("#pursuit-3d canvas").waitFor();
        await page.getByRole("button", { name: "跳到两车相遇" }).click();
        assert.equal(await page.locator("#distance").textContent(), "0.00 m");
        await page.locator("#view-3d").click();
        assert.equal(await page.locator("#pursuit-3d").isVisible(), false, "2D mode remains available");

        await page.goto(new URL("/留言工具区.html", baseUrl).href);
        await page.getByRole("link", { name: /3D 演示.*电场电势分布/ }).click();
        const surfaceCanvas = page.locator("#surface-stage canvas");
        await surfaceCanvas.waitFor();
        const canvasBox = await surfaceCanvas.boundingBox();
        assert.ok(canvasBox.width <= viewport.width && canvasBox.height > 0, "3D potential fits the viewport");
        await page.locator("#bisector").click();
        await page.waitForFunction(() => document.querySelector("#readout").textContent.includes("φ(A) 0.0 V · φ(B) 0.0 V"));
        assert.deepEqual(pageErrors, [], `Three.js views (${viewport.width}px)`);
        assert.deepEqual(assetFailures, [], `Three.js resources (${viewport.width}px)`);
        if (viewport.width <= 390) {
            const fallback = await browser.newContext({ viewport });
            try {
                await fallback.addInitScript(() => {
                    const getContext = HTMLCanvasElement.prototype.getContext;
                    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
                        if (kind.startsWith("webgl")) return null;
                        return getContext.call(this, kind, ...args);
                    };
                });
                const flat = await fallback.newPage();
                await flat.goto(new URL("/留言工具区.html", baseUrl).href);
                await flat.getByRole("link", { name: /3D 演示.*追及相遇/ }).click();
                await flat.getByText("此浏览器未能加载 3D，仍可完整使用 2D 演示。").waitFor();
                await flat.getByRole("button", { name: "跳到两车相遇" }).click();
                assert.equal(await flat.locator("#distance").textContent(), "0.00 m");
                await flat.goto(new URL("/留言工具区.html", baseUrl).href);
                await flat.getByRole("link", { name: /3D 演示.*电场电势分布/ }).click();
                await flat.getByRole("button", { name: "2D 兼容模式" }).waitFor();
                await flat.locator("#bisector").click();
                await flat.waitForFunction(() => document.querySelector("#readout").textContent.includes("φ(A) 0.0 V · φ(B) 0.0 V"));
            } finally { await fallback.close(); }
        }


        await page.goto(new URL("/课堂点名系统.html", baseUrl).href, { waitUntil: "networkidle" });
        await page.locator("#rosterInput").fill("ONLY_BROWSER_TEST_PERSON");
        assert.equal((await copyParameters()).includes("ONLY_BROWSER_TEST_PERSON"), false, "Shared links exclude the student roster");
        assert.deepEqual(pageErrors, [], `Interactive controls (${viewport.width}px)`);
        if (process.env.BROWSER_SCREENSHOTS === "1") {
            const output = join(root, "artifacts", "browser");
            await mkdir(output, { recursive: true });
            await page.screenshot({ path: join(output, `examples-${viewport.width}.png`), fullPage: true });
        }
        await context.close();
    }
    console.log(`浏览器冒烟通过：${pages.length} 个页面，桌面/手机 Canvas 或显式 SVG、页面异常、资源、搜索、分享/导出和播放导航。`);
} finally {
    await browser?.close();
    if (server) await new Promise((done) => server.close(done));
}

const address = /^[^\s<>,@]+@[^\s<>,@]+\.[^\s<>,@]+$/;
const knownRejections = new Set([
    "E_VALIDATION_ERROR", "E_RECIPIENT_NOT_ALLOWED", "E_SENDER_NOT_VERIFIED",
    "E_DOMAIN_NOT_VERIFIED", "E_DOMAIN_NOT_CONFIGURED", "E_RECIPIENT_NOT_VERIFIED",
]);
const mainSite = "https://huang-physics.top";

export function mailEnabled(env) {
    return typeof env.COMMENTS_MAILER?.send === "function"
        && address.test(env.COMMENTS_NOTIFY_FROM || "")
        && address.test(env.COMMENTS_NOTIFY_TO || "");
}

function message(env, row) {
    // Never use a visitor's input as an email header or a link host.
    const path = row.page_key.split("/").map(encodeURIComponent).join("/");
    const source = new URL(path === "/" ? "/" : path + ".html", mainSite).href;
    return {
        from: env.COMMENTS_NOTIFY_FROM,
        to: env.COMMENTS_NOTIFY_TO,
        subject: `[物理实验室] 新${row.parent_id ? "回复" : "留言"} #${row.id}`,
        text: [
            `来源页面：${source}`,
            `留言编号：${row.id}${row.parent_id ? `（回复 #${row.parent_id}）` : ""}`,
            `时间：${new Date(row.created_at * 1000).toISOString()}`,
            `昵称：${row.nickname.replace(/[\r\n\t]+/g, " ")}`,
            "",
            "访客留言（仅供阅读）：",
            ...row.content.split("\n").map(line => "> " + line),
        ].join("\n"),
    };
}

export async function deliverCommentMail(env, id) {
    if (!mailEnabled(env)) return;
    // The insert or the scheduled drain may run first; exactly one obtains the row.
    const row = await env.COMMENTS_DB.prepare(`
        UPDATE comments SET mail_state = 'sending'
        WHERE id = ? AND mail_state = 'pending' AND status = 'visible'
        RETURNING id, page_key, parent_id, nickname, content, created_at
    `).bind(id).first();
    if (!row) return;
    let result;
    try {
        result = await env.COMMENTS_MAILER.send(message(env, row));
    } catch (error) {
        const code = typeof error?.code === "string" && /^E_[A-Z0-9_]{1,48}$/.test(error.code) ? error.code : "UNKNOWN";
        // A timeout might already have delivered. Do not resend an ambiguous attempt.
        const state = knownRejections.has(code) ? "failed" : "uncertain";
        await env.COMMENTS_DB.prepare("UPDATE comments SET mail_state = ? WHERE id = ? AND mail_state = 'sending'").bind(state, row.id).run();
        console.warn("comment-mail", row.id, state, code);
        return;
    }
    const messageId = typeof result?.messageId === "string" ? result.messageId.slice(0, 160) : null;
    await env.COMMENTS_DB.prepare("UPDATE comments SET mail_state = ?, mail_message_id = ? WHERE id = ? AND mail_state = 'sending'")
        .bind(messageId ? "sent" : "uncertain", messageId, row.id).run();
}

export async function drainCommentMail(env) {
    if (!mailEnabled(env) || !env.COMMENTS_DB) return;
    const { results } = await env.COMMENTS_DB.prepare(
        "SELECT id FROM comments WHERE mail_state = 'pending' AND status = 'visible' ORDER BY id LIMIT 12"
    ).all();
    for (const row of results) {
        try { await deliverCommentMail(env, row.id); }
        catch { console.warn("comment-mail database error", row.id); }
    }
}

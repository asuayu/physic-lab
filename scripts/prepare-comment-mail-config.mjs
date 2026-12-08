import { readFileSync, writeFileSync } from "node:fs";

const from = (process.env.COMMENTS_NOTIFY_FROM || "").trim();
const to = (process.env.COMMENTS_NOTIFY_TO || "").trim();
const destination = "wrangler.comment-mail.generated.json";
const validAddress = /^[^\s<>,@]+@[^\s<>,@]+\.[^\s<>,@]+$/;
if (!from || !to || !validAddress.test(from) || !validAddress.test(to)) {
    console.error("Set valid COMMENTS_NOTIFY_FROM and COMMENTS_NOTIFY_TO values together.");
    process.exit(1);
}
const config = JSON.parse(readFileSync("wrangler.jsonc", "utf8"));
config.vars = { ...config.vars, COMMENTS_NOTIFY_FROM: from, COMMENTS_NOTIFY_TO: to };
config.send_email = [{ name: "COMMENTS_MAILER", destination_address: to, allowed_sender_addresses: [from] }];
config.triggers = { ...config.triggers, crons: ["*/5 * * * *"] };
writeFileSync(destination, JSON.stringify(config, null, 2) + "\n", { mode: 0o600, flag: "wx" });

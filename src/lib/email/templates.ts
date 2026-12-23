import { APP_NAME, APP_TAGLINE, PUBLIC_URL } from "@/lib/config";

// Every email is built from the same few blocks, so the HTML and the plain
// text always say the same thing. The HTML is written the way mail apps need
// it: tables for layout and styles on each element, with a small <style>
// block only for what can't be done inline (dark mode, narrow screens).

type Block =
  | { p: string }
  /** Smaller, quieter text for the fine print. */
  | { note: string }
  /** A heading inside the email, with a line above it. */
  | { heading: string }
  | { list: string[] }
  /** A numbered list. */
  | { steps: string[] }
  /** The main thing to do. `showLink` also prints the address, for when the button doesn't work. */
  | { button: { label: string; href: string; showLink?: boolean } }
  /** A second, quieter thing to do. */
  | { link: { label: string; href: string } }
  /** A one-time code, set large so it is easy to read and copy. */
  | { code: string }
  /** Text written by a person: blank lines split paragraphs, web addresses become links. */
  | { written: string }
  /** The same, set apart as something a person said. */
  | { quote: string };

type Content = {
  /** The heading at the top of the email. */
  title: string;
  /** The line mail apps show after the subject in the inbox. */
  preview: string;
  blocks: Block[];
  footer: string[];
  unsubscribe?: string;
};

// The site's own colours (src/app/globals.css). Light by default; mail apps
// that support it switch to the dark set.
const LIGHT = {
  page: "#f9f9f9",
  surface: "#ffffff",
  ink: "#191919",
  ink2: "#666666",
  line: "#e7e7e7",
  accent: "#257de0",
  box: "#eef5fd",
  boxLine: "#cfe2f8",
  quote: "#f6f6f6",
  button: "#191919",
  buttonInk: "#ffffff",
};
const DARK = {
  page: "#0b0b0b",
  surface: "#191919",
  ink: "#efefef",
  ink2: "#9c9c9c",
  line: "#303030",
  accent: "#338ced",
  box: "#1c2a3b",
  boxLine: "#2b4666",
  quote: "#222222",
  button: "#efefef",
  buttonInk: "#191919",
};

const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const MONO = "ui-monospace,SFMono-Regular,Menlo,Consolas,'Liberation Mono',monospace";
const TEXT = `font-family:${FONT};font-size:15px;line-height:1.65;color:${LIGHT.ink}`;
const SMALL = `font-family:${FONT};font-size:13px;line-height:1.6;color:${LIGHT.ink2}`;
const TABLE = 'role="presentation" cellpadding="0" cellspacing="0" border="0"';

/**
 * The logo: the app icon every deployment serves. Mail apps fetch it from the
 * public address, because they can't reach a development machine. It is one
 * file, the same for everybody, so it can't tell who opened an email.
 */
const LOGO_URL = `${PUBLIC_URL}/apple-icon.png`;

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function anchor(href: string, label: string, style = ""): string {
  return `<a class="ff-link" href="${escapeHtml(href)}" style="color:${LIGHT.accent};${style}">${label}</a>`;
}

/** Escapes text and turns the http(s) addresses in it into links. */
function linkify(value: string): string {
  return value
    .split(/(https?:\/\/[^\s<>"]+[^\s<>".,;:!?)])/g)
    .map((part, i) => (i % 2 ? anchor(part, escapeHtml(part)) : escapeHtml(part)))
    .join("");
}

function paragraphs(written: string): string[] {
  return written
    .replace(/\r\n?/g, "\n")
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean);
}

/** The start of some text as one short line, for the inbox preview. */
function oneLine(value: string, max = 120): string {
  const flat = value.replace(/\s+/g, " ").trim();
  return flat.length > max ? `${flat.slice(0, max - 1).trimEnd()}…` : flat;
}

function writtenHtml(written: string, lastMargin: number): string {
  const parts = paragraphs(written);
  return parts
    .map((part, i) => {
      const margin = i === parts.length - 1 ? lastMargin : 16;
      return `<p class="ff-ink" style="margin:0 0 ${margin}px;${TEXT}">${linkify(part).replaceAll("\n", "<br>")}</p>`;
    })
    .join("\n");
}

function blockHtml(block: Block): string {
  if ("p" in block) return `<p class="ff-ink" style="margin:0 0 16px;${TEXT}">${escapeHtml(block.p)}</p>`;
  if ("note" in block) return `<p class="ff-ink2" style="margin:0 0 16px;${SMALL}">${escapeHtml(block.note)}</p>`;
  if ("heading" in block) {
    return `<h2 class="ff-ink ff-line" style="margin:28px 0 14px;padding:24px 0 0;border-top:1px solid ${LIGHT.line};font-family:${FONT};font-size:16px;line-height:1.4;font-weight:700;color:${LIGHT.ink}">${escapeHtml(block.heading)}</h2>`;
  }
  if ("list" in block || "steps" in block) {
    const [tag, entries] = "steps" in block ? ["ol", block.steps] : ["ul", block.list];
    const items = entries.map((item) => `<li style="margin:0 0 8px;padding-left:2px">${escapeHtml(item)}</li>`);
    return `<${tag} class="ff-ink" style="margin:0 0 16px;padding:0 0 0 22px;${TEXT}">${items.join("")}</${tag}>`;
  }
  if ("button" in block) {
    const { label, href, showLink } = block.button;
    // The colour sits on the cell as well as the link, so Outlook still draws a button.
    const button = `<table ${TABLE} style="margin:8px 0 ${showLink ? 16 : 24}px"><tr><td class="ff-button" bgcolor="${LIGHT.button}" style="background:${LIGHT.button};border-radius:8px;mso-padding-alt:12px 22px"><a href="${escapeHtml(href)}" style="display:inline-block;padding:12px 22px;font-family:${FONT};font-size:15px;line-height:1.2;font-weight:600;color:${LIGHT.buttonInk};text-decoration:none;border-radius:8px">${escapeHtml(label)}</a></td></tr></table>`;
    if (!showLink) return button;
    return `${button}\n<p class="ff-ink2" style="margin:0 0 24px;${SMALL}">Button not working? Copy this address into your browser:<br>${anchor(href, escapeHtml(href), "word-break:break-all")}</p>`;
  }
  if ("link" in block) {
    const { label, href } = block.link;
    return `<p style="margin:0 0 16px;${TEXT}">${anchor(href, `${escapeHtml(label)}&nbsp;&rarr;`, "font-weight:600;text-decoration:none")}</p>`;
  }
  if ("code" in block) {
    // Extra space on the left balances the gap that letter-spacing leaves after the last digit.
    return `<table ${TABLE} width="100%" style="margin:8px 0 20px"><tr><td class="ff-box ff-ink ff-code" align="center" style="background:${LIGHT.box};border:1px solid ${LIGHT.boxLine};border-radius:12px;padding:20px 8px 20px 16px;font-family:${MONO};font-size:34px;line-height:1.2;font-weight:700;letter-spacing:8px;color:${LIGHT.ink}">${escapeHtml(block.code)}</td></tr></table>`;
  }
  if ("quote" in block) {
    return `<table ${TABLE} width="100%" style="margin:4px 0 20px"><tr><td class="ff-quote" style="background:${LIGHT.quote};border-left:3px solid ${LIGHT.accent};border-radius:0 8px 8px 0;padding:14px 18px">\n${writtenHtml(block.quote, 0)}\n</td></tr></table>`;
  }
  return writtenHtml(block.written, 16);
}

function blockText(block: Block): string {
  if ("p" in block) return block.p;
  if ("note" in block) return block.note;
  if ("heading" in block) return `${block.heading}:`;
  if ("list" in block) return block.list.map((item) => `- ${item}`).join("\n");
  if ("steps" in block) return block.steps.map((item, i) => `${i + 1}. ${item}`).join("\n");
  if ("button" in block) return `${block.button.label}: ${block.button.href}`;
  if ("link" in block) return `${block.link.label}: ${block.link.href}`;
  if ("code" in block) return block.code;
  return paragraphs("quote" in block ? block.quote : block.written).join("\n\n");
}

// What can't be set on the elements themselves. Mail apps that drop this
// block still get the light design, which is complete without it.
const STYLES = `
:root{color-scheme:light dark;supported-color-schemes:light dark}
@media (max-width:600px){
.ff-card{padding:28px 22px 12px!important}
.ff-code{font-size:30px!important;letter-spacing:6px!important}
}
@media (prefers-color-scheme:dark){
.ff-page{background:${DARK.page}!important}
.ff-card{background:${DARK.surface}!important;border-color:${DARK.line}!important}
.ff-ink{color:${DARK.ink}!important}
.ff-ink2{color:${DARK.ink2}!important}
.ff-line{border-color:${DARK.line}!important}
.ff-link{color:${DARK.accent}!important}
.ff-box{background:${DARK.box}!important;border-color:${DARK.boxLine}!important}
.ff-quote{background:${DARK.quote}!important;border-left-color:${DARK.accent}!important}
.ff-button{background:${DARK.button}!important}
.ff-button a{color:${DARK.buttonInk}!important}
}`.trim();

// Blank characters after the preview line, so mail apps don't fill the rest
// of the inbox preview with the start of the email.
const PREVIEW_PADDING = "&#847;&zwnj;&nbsp;".repeat(60);

function render({ title, preview, blocks, footer, unsubscribe }: Content): { html: string; text: string } {
  const name = escapeHtml(APP_NAME);
  const home = escapeHtml(PUBLIC_URL);
  const muted = `class="ff-ink2" style="color:${LIGHT.ink2}"`;
  const footerLines = [
    ...footer.map(escapeHtml),
    ...(unsubscribe ? [`<a href="${escapeHtml(unsubscribe)}" ${muted}>Stop these emails</a>`] : []),
  ];
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<meta name="format-detection" content="telephone=no,date=no,address=no,email=no">
<meta name="x-apple-disable-message-reformatting">
<title>${escapeHtml(title)}</title>
<style>${STYLES}</style>
</head>
<body class="ff-page" style="margin:0;padding:0;background:${LIGHT.page};-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%">
<div style="display:none;max-height:0;max-width:0;overflow:hidden;opacity:0;mso-hide:all;font-size:1px;line-height:1px;color:${LIGHT.page}">${escapeHtml(preview)}${PREVIEW_PADDING}</div>
<table ${TABLE} class="ff-page" width="100%" style="background:${LIGHT.page}"><tr><td align="center" style="padding:32px 12px 40px">
<table ${TABLE} width="560" style="width:100%;max-width:560px">
<tr><td style="padding:0 4px 20px">
<table ${TABLE}><tr>
<td style="padding:0 10px 0 0"><a href="${home}"><img src="${escapeHtml(LOGO_URL)}" width="32" height="32" alt="" style="display:block;width:32px;height:32px;border:0;border-radius:8px"></a></td>
<td><a href="${home}" class="ff-ink" style="font-family:${FONT};font-size:18px;line-height:32px;font-weight:700;letter-spacing:-0.2px;color:${LIGHT.ink};text-decoration:none">${name}</a></td>
</tr></table>
</td></tr>
<tr><td class="ff-card" style="background:${LIGHT.surface};border:1px solid ${LIGHT.line};border-radius:14px;padding:36px 36px 20px">
<h1 class="ff-ink" style="margin:0 0 16px;font-family:${FONT};font-size:22px;line-height:1.3;font-weight:700;letter-spacing:-0.3px;color:${LIGHT.ink}">${escapeHtml(title)}</h1>
${blocks.map(blockHtml).join("\n")}
</td></tr>
<tr><td class="ff-ink2" style="padding:20px 4px 0;${SMALL};font-size:12px">
${footerLines.join("<br>")}
<p class="ff-ink2" style="margin:14px 0 0;${SMALL};font-size:12px"><a href="${home}" ${muted.replace('style="', 'style="font-weight:600;text-decoration:none;')}>${name}</a> &middot; ${escapeHtml(APP_TAGLINE)}</p>
</td></tr>
</table>
</td></tr></table>
</body>
</html>`;
  const text = [
    ...blocks.map(blockText),
    "--",
    ...footer,
    ...(unsubscribe ? [`Stop these emails: ${unsubscribe}`] : []),
  ].join("\n\n");
  return { html, text };
}

/** The code that confirms an email address during sign-up. */
export function verificationEmail({ code, minutes, appUrl }: { code: string; minutes: number; appUrl: string }) {
  return {
    // The code leads the subject, so it can be read from the notification alone.
    subject: `${code} is your ${APP_NAME} code`,
    ...render({
      title: "Confirm your email",
      preview: `Enter it to finish creating your account. It works for ${minutes} minutes.`,
      blocks: [
        { p: `Enter this code to finish creating your ${APP_NAME} account:` },
        { code },
        { note: `It works for ${minutes} minutes. Don't share it: nobody from ${APP_NAME} will ever ask you for it.` },
      ],
      footer: [
        `Someone entered this address to create a ${APP_NAME} account at ${appUrl}. If that wasn't you, ignore this email and no account is created.`,
      ],
    }),
  };
}

/** The link that lets someone who forgot their password choose a new one. */
export function resetEmail({ url, minutes, appUrl }: { url: string; minutes: number; appUrl: string }) {
  return {
    subject: `Reset your ${APP_NAME} password`,
    ...render({
      title: "Reset your password",
      preview: `Choose a new password. The link works once, for ${minutes} minutes.`,
      blocks: [
        { p: `Someone asked to reset the password of your ${APP_NAME} account. If that was you, choose a new one here:` },
        { button: { label: "Choose a new password", href: url, showLink: true } },
        { p: `The link works once, for ${minutes} minutes.` },
        { p: "If you didn't ask for this, ignore this email. Your password stays as it is." },
      ],
      footer: [`Sent because a password reset was asked for at ${appUrl}.`],
    }),
  };
}

/** Sent once, when a new account is ready: what Footfall does and the first step. */
export function welcomeEmail({ appUrl }: { appUrl: string }) {
  return {
    subject: `Welcome to ${APP_NAME}`,
    ...render({
      title: `Welcome to ${APP_NAME}`,
      preview: "Add your site and see your first visits in about a minute.",
      blocks: [
        { p: `Thanks for creating a ${APP_NAME} account. Getting your first numbers takes about a minute:` },
        {
          steps: [
            "Add your site: its domain, a name and your time zone.",
            "Paste the one-line script we show you into your site.",
            "Open the dashboard. Visits appear within seconds.",
          ],
        },
        { button: { label: "Add your site", href: `${appUrl}/sites/new` } },
        { heading: "What you can do once visits are coming in" },
        {
          list: [
            "See visitors, visits, pageviews, bounce rate and visit duration, with the change from the previous period.",
            "See where people come from: sources, campaign tags, countries, browsers and devices.",
            "Click any row to filter the whole dashboard by it.",
            "Count the things that matter, such as sign-ups, downloads and outbound clicks, as goals.",
            "Share a read-only public dashboard with anyone, no account needed.",
          ],
        },
        { p: "No cookies and no personal data are involved, so your site needs no consent banner for it." },
        { link: { label: "Read the docs", href: `${appUrl}/docs` } },
        { p: "Stuck, or missing something? Reply to this email and a person will read it." },
      ],
      footer: [`You're getting this one email because you created a ${APP_NAME} account at ${appUrl}.`],
    }),
  };
}

/** A contact-form message, sent to the people who run this Footfall. */
export function contactEmail(message: { name: string | null; email: string; body: string; adminUrl: string }) {
  const from = message.name ? `${message.name} (${message.email})` : message.email;
  return {
    subject: `Message from ${message.name || message.email}`,
    ...render({
      title: "New message",
      preview: oneLine(message.body),
      blocks: [
        { p: `${from} wrote through the contact form:` },
        { quote: message.body },
        { p: "Reply to this email to answer them directly." },
        { button: { label: "Open messages", href: message.adminUrl } },
      ],
      footer: [`Sent by the contact form of your ${APP_NAME}.`],
    }),
  };
}

/** A product update, sent to people who asked for them. */
export function updateEmail(update: { subject: string; body: string; appUrl: string; unsubscribeUrl: string }) {
  return {
    subject: update.subject,
    ...render({
      title: update.subject,
      preview: oneLine(update.body),
      blocks: [{ written: update.body }],
      footer: [`You're getting this because you asked for ${APP_NAME} product updates at ${update.appUrl}.`],
      unsubscribe: update.unsubscribeUrl,
    }),
  };
}

/** The one-line install snippet for a site. Plain module: usable on server and client. */
export function trackingSnippet(origin: string, domain: string) {
  return `<script defer data-site="${domain}" src="${origin}/script.js"></script>`;
}

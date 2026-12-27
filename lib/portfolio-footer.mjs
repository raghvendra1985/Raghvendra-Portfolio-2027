import {readFileSync} from 'node:fs';

const template = readFileSync(new URL('./portfolio-footer.partial', import.meta.url), 'utf8').trim();
const legacyFooter = /<footer\s+class="centered-footer"\s*>[\s\S]*?<\/footer\s*>/i;
const assets = '<link rel="stylesheet" href="/portfolio-footer.v1.css?v=audit-v10">\n<link rel="stylesheet" href="/basement-chrome.css?v=audit-v10">\n<script src="/portfolio-footer.v1.js?v=audit-v10" defer></script>';

/** Replace only portfolio-shell footers; standalone apps, downloads and design previews
 * retain their own chrome. Rendering is static, so navigation does not depend on JS. */
export function renderPortfolioFooter(html) {
  const legacy = html.match(legacyFooter);
  if (!legacy || !/<\/head\s*>/i.test(html)) return html;
  const motion = legacy[0].match(/<button\b[^>]*\bid="motion-toggle"[^>]*>[\s\S]*?<\/button>/i)?.[0] || '';
  const teaching = /\bteaching-page\b/.test(html);
  const footer = teaching
    ? template
      .replace('Hiring a Principal Product Designer? Let\'s talk.', 'Invite a module, workshop, or critique.')
      .replace('<a class="bs-cv" href="/cv.pdf">Download CV (PDF)</a>', '<a class="bs-cv" href="/downloads/raghvendra-singh-faculty-profile.pdf">Faculty profile (PDF)</a>')
      .replace('mailto:hello@raghvendrasingh.com?subject=Product%20design%20role', 'mailto:hello@raghvendrasingh.com?subject=Teaching%20or%20workshop%20enquiry')
    : template;
  let next = html.replace(legacyFooter, () => footer.replace('<!-- portfolio-motion-control -->', () => motion));
  if (!/\bid=["']top["']/i.test(next)) {
    next = next.replace(/<body\b[^>]*>/i, body => body + '<span id="top"></span>');
  }
  next = next.replace(/<\/head\s*>/i, headEnd => assets + '\n' + headEnd);
  return next.replace(/\bsrc=(["'])\/studio-closer\.js\1/g, 'src="/studio-closer.js?v=portfolio-footer-1"');
}

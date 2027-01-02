/** The public Markdown is also bundled verbatim on Windows checkouts. */
export function privacyPages(markdown: string, language: string): string[] {
  const sections = markdown.replace(/\r\n?/g, '\n').split(/^# .+$/m);
  return sections[language === 'en' ? 2 : 1].trim()
    .split(/^---[ \t]*$/m)
    .map(page => page.trim().replace(/\n\n/g, '\n'));
}

type FooterProps = {
  lang: "zh" | "en";
  admin?: boolean;
  authenticated?: boolean;
  currentIssue?: boolean;
};

export function SiteFooter({lang, admin = false, authenticated = false, currentIssue = false}: FooterProps) {
  const t = (zh: string, en: string) => lang === "zh" ? zh : en;
  const research = `/?page=research&lang=${lang}`;
  // In the article, use native fragments so query order cannot trigger a full reload.
  const overview = currentIssue ? `#${lang}-1` : research;
  const methods = currentIssue ? `#${lang}-3` : `${research}#research-methods`;

  return (
    <footer className="app-footer">
      <span>© 2026 {t("工作语言观察站", "Work Language Observatory")}</span>
      <span className="footer-links">
        {authenticated && !admin && <a className="mobile-account" href="/auth/signout" target="_top">{t("退出账号", "Sign out")}</a>}
        {admin && <a href={`/?lang=${lang}`}>{t("返回阅读端", "Back to reader")}</a>}
        <a href={overview}>{t("研究观察", "Research notes")}</a>
        <a href={methods}>{t("数据与方法", "Data and methods")}</a>
        <a href="https://github.com/Zhenguo-RUI/work-language-observatory/issues" target="_blank" rel="noreferrer"
           aria-label={t("联系与反馈（GitHub）", "Contact and feedback (GitHub)")}>
          {t("联系与反馈", "Contact and feedback")}
        </a>
      </span>
    </footer>
  );
}

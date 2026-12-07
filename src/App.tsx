import { useEffect, useState } from "react";
import { calculateShiftMinutes } from "./shift-preview";
import { getDictionary, isSupportedLanguage } from "../i18n";

export function App() {
  const requestedLanguage = new URLSearchParams(window.location.search).get("lang") ?? undefined;
  const language = isSupportedLanguage(requestedLanguage) ? requestedLanguage : "es";
  const t = getDictionary(language);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [breakMinutes, setBreakMinutes] = useState("0");
  const shift = calculateShiftMinutes(start, end, breakMinutes);
  const number = new Intl.NumberFormat(language, { minimumIntegerDigits: 2, useGrouping: false });
  const duration = (minutes: number) => number.format(Math.floor(minutes / 60)) + ":" + number.format(minutes % 60);


  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return (
    <main>
      <section className="foundation-card" aria-labelledby="page-title">
        <div className="brand-mark" aria-hidden="true">CH</div>
        <p className="eyebrow">{t.foundation.phase}</p>
        <h1 id="page-title">{t.app.name}</h1>
        <p className="lede">{t.foundation.summary}</p>
        <dl className="status-grid">
          <div><dt>{t.foundation.database}</dt><dd>{t.foundation.ready}</dd></div>
          <div><dt>{t.foundation.security}</dt><dd>{t.foundation.ready}</dd></div>
          <div><dt>{t.foundation.languages}</dt><dd>ES · PL · EN</dd></div>
          <div><dt>{t.foundation.next}</dt><dd>{t.foundation.schedules}</dd></div>
        </dl>
        <section className="shift-preview" aria-labelledby="shift-preview-title">
          <h2 id="shift-preview-title">{t.shiftPreview.title}</h2>
          <p>{t.shiftPreview.note}</p>
          <div className="shift-preview-fields">
            <label>{t.shiftPreview.start}<input type="time" value={start} onChange={(event) => setStart(event.target.value)} /></label>
            <label>{t.shiftPreview.end}<input type="time" value={end} onChange={(event) => setEnd(event.target.value)} /></label>
            <label>{t.shiftPreview.breaks}<input type="number" min="0" max="1440" step="1" value={breakMinutes} onChange={(event) => setBreakMinutes(event.target.value)} /></label>
          </div>
          <div className="shift-preview-result" aria-live="polite">
            {shift ? <><span>{t.shiftPreview.gross}: {duration(shift.grossMinutes)}</span><strong>{t.shiftPreview.net}: {duration(shift.netMinutes)}</strong>{shift.overnight && <small>{t.shiftPreview.overnight}</small>}</> :
              <span>{!start || !end ? t.shiftPreview.prompt : t.shiftPreview.invalid}</span>}
          </div>
        </section>
        <nav aria-label={t.language.label} className="language-switcher">
          <a href="/?lang=es" aria-current={language === "es" ? "page" : undefined}>ES</a>
          <a href="/?lang=pl" aria-current={language === "pl" ? "page" : undefined}>PL</a>
          <a href="/?lang=en" aria-current={language === "en" ? "page" : undefined}>EN</a>
        </nav>
      </section>
    </main>
  );
}

import { LANGUAGES, t } from '../i18n';

export default function SettingsPanel({
  lang = 'en',
  onChangeLang,
  theme = 'light',
  onChangeTheme,
  textSize = 'normal',
  onChangeTextSize,
}) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-[#1B2838]">
          {t(lang, 'settings.heading')}
        </h2>
        <p className="mt-1 max-w-[70ch] text-sm text-[#1B2838]/75">
          {t(lang, 'settings.subtitle')}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:grid-cols-3">
        {/* Language */}
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#5B2A66]">
            {t(lang, 'settings.language')}
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2" role="group" aria-label={t(lang, 'settings.language')}>
            {LANGUAGES.map((item) => {
              const active = lang === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeLang?.(item.id)}
                  aria-pressed={active}
                  className={`inline-flex min-h-[44px] items-center justify-center rounded-lg border px-3.5 text-sm font-semibold transition-colors ${
                    active
                      ? 'border-[#5B2A66] bg-[#5B2A66] text-white'
                      : 'border-slate-300 bg-white text-[#1B2838] hover:bg-slate-50'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Appearance */}
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#5B2A66]">
            {t(lang, 'settings.theme')}
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2" role="group" aria-label={t(lang, 'settings.theme')}>
            {[
              { id: 'light', key: 'settings.themeLight' },
              { id: 'dark', key: 'settings.themeDark' },
            ].map((opt) => {
              const active = theme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeTheme?.(opt.id)}
                  aria-pressed={active}
                  className={`inline-flex min-h-[44px] items-center justify-center rounded-lg border px-3.5 text-sm font-semibold transition-colors ${
                    active
                      ? 'border-[#5B2A66] bg-[#5B2A66] text-white'
                      : 'border-slate-300 bg-white text-[#1B2838] hover:bg-slate-50'
                  }`}
                >
                  {t(lang, opt.key)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Text size */}
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#5B2A66]">
            {t(lang, 'settings.textSize')}
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2" role="group" aria-label={t(lang, 'settings.textSize')}>
            {[
              { id: 'normal', key: 'settings.sizeNormal' },
              { id: 'large', key: 'settings.sizeLarge' },
            ].map((opt) => {
              const active = textSize === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeTextSize?.(opt.id)}
                  aria-pressed={active}
                  className={`inline-flex min-h-[44px] items-center justify-center rounded-lg border px-3.5 text-sm font-semibold transition-colors ${
                    active
                      ? 'border-[#5B2A66] bg-[#5B2A66] text-white'
                      : 'border-slate-300 bg-white text-[#1B2838] hover:bg-slate-50'
                  }`}
                >
                  {t(lang, opt.key)}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

v12: «📄 محوّل PDF إلى Word» — a fully local, offline (no VPN, no CDN) PDF-to-Word converter in the Studio toolbar and quick chips. Pure-JS PDF parser (FlateDecode, object streams, ToUnicode/Identity-H CID fonts, Type3, ActualText, glyph widths) with Arabic RTL logical reordering, ruled and borderless table reconstruction, embedded JPEG/PNG image extraction, and a genuine OOXML .docx writer (RTL paragraphs and runs, bidiVisual tables, drawings, page breaks). Optional AI enhancement for scanned pages uses the AI provider configured in Studio settings. All v11 features are unchanged.

# bin-shalan-studio-pwa
v11: Offline-first launch. The service worker precaches the app shell and serves navigation and same-origin assets cache-first with background revalidation, so the installed Studio opens instantly (no stuck logo/splash) when github.io hangs or is blocked without VPN. GitHub API calls now time out instead of hanging, and the startup builds refresh runs after the first paint. All v10 features are unchanged.

استوديو تطوير تطبيق بن شعلان — Flutter Developer Studio (PWA) for `hamzah535/bin-shalan-flutter`.

v10: Suliman-inspired warm redesign (coral-orange #F26D21, soft-peach icon badges, floating white cards, mobile bottom quick-nav) in light and dark modes, plus «🎨 مصمّم قوالب وأيقونات التطبيق الأصلي» — visually choose template, palette/custom color, icon badge style, card radius and navigation style with a live mini-preview, then generate a precise Edit-mode prompt that keeps all original labels and financial/Zakat/audit logic unchanged. Floating install button/toast no longer cover open panels.

v9: «💡 اقتراحات تطوير ذكية» AI App Evolution Advisor (studies the real repo via the active AI provider, persists suggestions in localStorage, execute/discuss/hide actions).

v8: No-VPN multi-provider AI engine (Google Gemini direct, OpenRouter, custom Gemini relay/Cloudflare Worker, OpenAI-compatible providers such as Groq/DeepSeek), no-VPN connection tester with Google geo-block detection, pinned context files with context meter, pre-commit Dart & guardrail linter with AI auto-fix, enhanced build monitor with direct APK release card, and v1.0.19 developer presets.

All keys are stored locally in the browser only. Zero secrets, zero external CDN/font dependencies.

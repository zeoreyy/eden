/** PT default + EN toggle (spec). A plain dictionary; the choice is kept in localStorage. */
import { createContext, useContext } from "react";

export type Lang = "pt" | "en";

const dict = {
  pt: {
    today: "Hoje", week: "Semana", commercial: "Comercial", arthouse: "Autor",
    sections: "Secções",
    sessions: (n: number) => `${n} ${n === 1 ? "sessão" : "sessões"}`,
    more: (n: number) => `+ ${n} ${n === 1 ? "sessão" : "sessões"}`,
    noMoreToday: "Não há mais sessões hoje.",
    noneThatDay: "Sem sessões neste dia.",
    nextWeekNote: "A programação comercial da próxima semana sai à quinta-feira.",
    noTimes: "sem horários", seeSite: "ver no site",
    updated: (ago: string) => `atualizado ${ago}`,
    letterboxd: "Ver no Letterboxd",
    badge: "Autor",
    loading: "A carregar a programação…",
    loadError: "Não foi possível carregar a programação. Verifique a ligação à internet.",
    retry: "Tentar de novo",
    offline: (ago: string) => `Sem ligação: programação de ${ago}.`,
    close: "Fechar", back: "Voltar", days: "Dias", skip: "Saltar para as sessões",
    langSwitch: "EN", langLabel: "EN, switch to English",
    sessionsAt: (cinema: string) => `Sessões em ${cinema}`,
    footer: (ago: string) => `Programação das salas, atualizada ${ago}.`,
    credits: "Dados de filmes: TMDB (sem endosso do TMDB). Classificações IMDb via OMDb.",
    moreAbout: "Sobre o filme", cinemaPage: "Site do cinema",
    films: "Filmes", cinemas: "Cinemas", view: "Ver por", nextOn: (d: string) => `próxima: ${d}`, nothingSoon: "sem sessões marcadas",
    // search + filters
    search: "Procurar filme", clearSearch: "Limpar pesquisa",
    after: "Depois das", afterTitle: "Sessões depois das", afterValue: (hhmm: string) => `Depois das ${hhmm}`,
    duration: "Duração", durationTitle: "Filmes até", durationValue: (h: number, m: number) => `Até ${h}h ${String(m).padStart(2, "0")}`,
    zone: "Zona", zoneTitle: "Zona", allZones: "Todas",
    clear: "Limpar", apply: "Aplicar", removeFilter: (name: string) => `Tirar o filtro ${name}`,
    noResultsDay: "Nada neste dia com esta pesquisa.", seeDay: (d: string) => `Ver ${d} ›`,
    noResultsWeek: "Nada esta semana com esta pesquisa.", clearFilters: "Limpar pesquisa e filtros", hasResults: "tem resultados",
    // share
    shareSession: "Partilhar sessão", copied: "Link copiado", todayWord: "hoje", tomorrowWord: "amanhã",
    shareText: (film: string, when: string, cinema: string) => `${film} · ${when} · ${cinema}?`,
    // info
    about: "Sobre a eden", aboutLine: "Todas as sessões de cinema de Lisboa, da semana, num só sítio. Grátis, sem anúncios.",
    howItWorks: "Como funciona", shareApp: "Partilhar a eden", shareAppText: "eden | Lisboa em cartaz — todas as sessões de cinema de Lisboa, num só sítio.",
    feedback: "Enviar feedback", feedbackSubject: "eden — feedback",
    galo: "Em homenagem ao Éden Teatro (1937) e ao «Galo», o cinema mais barato de Lisboa.",
    // tour
    next: "Seguinte", skipTour: "Saltar", start: "Começar", stepOf: (i: number, n: number) => `Passo ${i} de ${n}`,
    tourWelcomeTitle: "Bem-vindo à eden", tourWelcome: "Todas as sessões de cinema de Lisboa desta semana, num só sítio.",
    tourDays: "Escolha o dia. Hoje vem primeiro.",
    tourSearch: "Procure um filme, ou filtre por hora, duração e zona.",
    tourFilm: "Toque num filme para ver todas as sessões e as críticas no IMDb e no Letterboxd.",
    tourChip: "Toque numa hora para comprar o bilhete no site do cinema.",
    tourTabs: "Comercial e Autor: só esses cinemas, por filme ou por cinema.",
    tourInfo: "Aqui pode partilhar a eden e enviar ideias.",
    installTitleTour: "Leve a eden no ecrã principal", installApp: "Instalar a eden",
    // First open in a phone's browser (José: the first thing people see and do). {more} {share} {add} {kebab} {menu} = the real buttons.
    gateTitle: "Primeiro, ponha a eden no ecrã principal",
    gateLine: "Abre num toque, em ecrã inteiro, como uma app. Grátis, sem conta, sem loja de apps.",
    gateOneTap: "Um toque e fica no ecrã principal.",
    gateDone: "Pronto! A eden está no ecrã principal. Abra-a de lá.",
    gateSkip: "Continuar no browser", gateClose: "Fechar", addToHome: "Pôr no ecrã principal",
    installSteps: {
      "ios-safari-26": ["Toque em {more}, ao lado do endereço", "Toque em {share} Partilhar", "Desça e toque em {add} «Adicionar ao ecrã principal»", "Toque em «Adicionar»"],
      "ios-safari": ["Toque em {share} Partilhar, na barra de baixo", "Desça e toque em {add} «Adicionar ao ecrã principal»", "Toque em «Adicionar»"],
      "ios-other": ["Toque em {share} Partilhar, na barra do endereço ou no menu", "Toque em {add} «Adicionar ao ecrã principal»", "Toque em «Adicionar»"],
      "ios-inapp": ["Esta página abriu dentro de outra app: toque em {more} e em «Abrir no browser» (ou «Abrir no Safari»)", "No Safari, toque em {share} Partilhar (no iOS 26: primeiro em {more})", "Toque em {add} «Adicionar ao ecrã principal» e depois «Adicionar»"],
      "android-chrome": ["Toque em {kebab}, ao lado do endereço", "Toque em «Adicionar ao ecrã principal» ou «Instalar…»", "Confirme com «Instalar» ou «Adicionar»"],
      "android-samsung": ["Toque em {menu}, em baixo à direita", "Toque em «Adicionar página a»", "Escolha «Ecrã principal»"],
      "android-other": ["Abra o menu do browser {kebab}", "Toque em «Adicionar ao ecrã principal» ou «Instalar»"],
      "android-inapp": ["Esta página abriu dentro de outra app: toque em {kebab} e em «Abrir no Chrome» (ou «Abrir no browser»)", "No Chrome, toque em {kebab} e em «Adicionar ao ecrã principal» ou «Instalar…»"],
    } as Record<string, string[]>,
    installHint: {
      "ios-safari-26": "Vê logo o botão {share}? Comece no passo 2. Não aparece «Adicionar ao ecrã principal»? No fim da lista, toque em «Editar ações».",
      "ios-safari": "Não aparece «Adicionar ao ecrã principal»? No fim da lista, toque em «Editar ações».",
      "ios-other": "Não encontra a opção? Abra a eden no Safari e faça o mesmo.",
      "android-chrome": "Não encontra a opção? Abra a eden no Chrome: {kebab} → «Abrir no Chrome».",
    } as Record<string, string>,
    install: "Adicionar ao ecrã principal", notNow: "Agora não", loadingShort: "A abrir a sala…",
  },
  en: {
    today: "Today", week: "Week", commercial: "Commercial", arthouse: "Arthouse",
    sections: "Sections",
    sessions: (n: number) => `${n} ${n === 1 ? "session" : "sessions"}`,
    more: (n: number) => `+ ${n} ${n === 1 ? "session" : "sessions"}`,
    noMoreToday: "No more sessions today.",
    noneThatDay: "No sessions on this day.",
    nextWeekNote: "Next week's commercial programme comes out on Thursday.",
    noTimes: "no times", seeSite: "see website",
    updated: (ago: string) => `updated ${ago}`,
    letterboxd: "See on Letterboxd",
    badge: "Arthouse",
    loading: "Loading the programme…",
    loadError: "Couldn't load the programme. Check your internet connection.",
    retry: "Try again",
    offline: (ago: string) => `Offline: programme from ${ago}.`,
    close: "Close", back: "Back", days: "Days", skip: "Skip to sessions",
    langSwitch: "PT", langLabel: "PT, mudar para português",
    sessionsAt: (cinema: string) => `Sessions at ${cinema}`,
    footer: (ago: string) => `Cinema programmes, updated ${ago}.`,
    credits: "Film data: TMDB (not endorsed or certified by TMDB). IMDb ratings via OMDb.",
    moreAbout: "About the film", cinemaPage: "Cinema's page",
    films: "Films", cinemas: "Cinemas", view: "View by", nextOn: (d: string) => `next: ${d}`, nothingSoon: "nothing scheduled",
    // search + filters
    search: "Search films", clearSearch: "Clear search",
    after: "After", afterTitle: "Sessions after", afterValue: (hhmm: string) => `After ${hhmm}`,
    duration: "Length", durationTitle: "Films up to", durationValue: (h: number, m: number) => `Up to ${h}h ${String(m).padStart(2, "0")}`,
    zone: "Area", zoneTitle: "Area", allZones: "All",
    clear: "Clear", apply: "Apply", removeFilter: (name: string) => `Remove the ${name} filter`,
    noResultsDay: "Nothing on this day for this search.", seeDay: (d: string) => `See ${d} ›`,
    noResultsWeek: "Nothing this week for this search.", clearFilters: "Clear search and filters", hasResults: "has results",
    // share
    shareSession: "Share session", copied: "Link copied", todayWord: "today", tomorrowWord: "tomorrow",
    shareText: (film: string, when: string, cinema: string) => `${film} · ${when} · ${cinema}?`,
    // info
    about: "About eden", aboutLine: "Every cinema session in Lisbon this week, in one place. Free, no ads.",
    howItWorks: "How it works", shareApp: "Share eden", shareAppText: "eden | Lisbon's cinema listings — every session in town, in one place.",
    feedback: "Send feedback", feedbackSubject: "eden — feedback",
    galo: "A nod to the Éden Teatro (1937) and the “Galo”, Lisbon's cheapest cinema.",
    // tour
    next: "Next", skipTour: "Skip", start: "Start", stepOf: (i: number, n: number) => `Step ${i} of ${n}`,
    tourWelcomeTitle: "Welcome to eden", tourWelcome: "Every cinema session in Lisbon this week, in one place.",
    tourDays: "Pick a day. Today comes first.",
    tourSearch: "Search for a film, or filter by time, length and area.",
    tourFilm: "Tap a film for all its sessions and its reviews on IMDb and Letterboxd.",
    tourChip: "Tap a time to buy the ticket on the cinema's site.",
    tourTabs: "Commercial and Arthouse: just those cinemas, by film or by cinema.",
    tourInfo: "Share eden and send ideas from here.",
    installTitleTour: "Keep eden on your home screen", installApp: "Install eden",
    gateTitle: "First, put eden on your home screen",
    gateLine: "Opens in one tap, full screen, like an app. Free, no account, no app store.",
    gateOneTap: "One tap and it's on your home screen.",
    gateDone: "Done! eden is on your home screen. Open it from there.",
    gateSkip: "Continue in the browser", gateClose: "Close", addToHome: "Add to home screen",
    installSteps: {
      "ios-safari-26": ["Tap {more} next to the address", "Tap {share} Share", "Scroll down, tap {add} “Add to Home Screen”", "Tap “Add”"],
      "ios-safari": ["Tap {share} Share in the bottom bar", "Scroll down, tap {add} “Add to Home Screen”", "Tap “Add”"],
      "ios-other": ["Tap {share} Share, in the address bar or the menu", "Tap {add} “Add to Home Screen”", "Tap “Add”"],
      "ios-inapp": ["This page opened inside another app: tap {more}, then “Open in browser” (or “Open in Safari”)", "In Safari, tap {share} Share (on iOS 26: {more} first)", "Tap {add} “Add to Home Screen”, then “Add”"],
      "android-chrome": ["Tap {kebab} next to the address", "Tap “Add to Home screen” or “Install…”", "Confirm with “Install” or “Add”"],
      "android-samsung": ["Tap {menu} at the bottom right", "Tap “Add page to”", "Choose “Home screen”"],
      "android-other": ["Open the browser menu {kebab}", "Tap “Add to Home screen” or “Install”"],
      "android-inapp": ["This page opened inside another app: tap {kebab}, then “Open in Chrome” (or “Open in browser”)", "In Chrome, tap {kebab}, then “Add to Home screen” or “Install…”"],
    } as Record<string, string[]>,
    installHint: {
      "ios-safari-26": "See the {share} button already? Start at step 2. No “Add to Home Screen”? At the end of the list, tap “Edit Actions”.",
      "ios-safari": "No “Add to Home Screen”? At the end of the list, tap “Edit Actions”.",
      "ios-other": "Can't find it? Open eden in Safari and do the same.",
      "android-chrome": "Can't find it? Open eden in Chrome: {kebab} → “Open in Chrome”.",
    } as Record<string, string>,
    install: "Add to Home Screen", notNow: "Not now", loadingShort: "Opening the sala…",
  },
} as const;

export type Strings = (typeof dict)["pt"];

export function strings(lang: Lang): Strings {
  return dict[lang] as Strings;
}

export function initialLang(): Lang {
  try {
    const saved = localStorage.getItem("eden.lang");
    if (saved === "pt" || saved === "en") return saved;
  } catch { /* storage blocked */ }
  return "pt";
}

export function saveLang(lang: Lang) {
  try { localStorage.setItem("eden.lang", lang); } catch { /* storage blocked */ }
}

export const LangContext = createContext<{ lang: Lang; t: Strings }>({ lang: "pt", t: dict.pt as Strings });
export const useT = () => useContext(LangContext);

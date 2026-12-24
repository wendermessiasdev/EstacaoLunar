// Dados visuais e textos curtos de cada estação para o Hemisfério Sul.
    const seasons = [
      { id: "verao", name: "Verão", icon: "☀️", period: "Começa 21 dez · muda em 20 mar", start: [12, 21], description: "Dias longos, calor e céu aberto convidam a aproveitar a luz do sol." },
      { id: "outono", name: "Outono", icon: "🍂", period: "Começa 20 mar · muda em 21 jun", start: [3, 20], description: "A luz fica mais suave e as folhas ganham tons quentes antes do frio chegar." },
      { id: "inverno", name: "Inverno", icon: "❄️", period: "Começa 21 jun · muda em 22 set", start: [6, 21], description: "Noites mais longas e ar fresco criam um cenário especial para observar o céu." },
      { id: "primavera", name: "Primavera", icon: "🌸", period: "Começa 22 set · muda em 21 dez", start: [9, 22], description: "Flores, dias mais claros e o verde que volta a colorir a paisagem." }
    ];
    // Cards das estações com as datas de início da estação seguinte.
    const seasonList = document.getElementById("season-list");
    seasons.forEach((season) => {
      const item = document.createElement("li");
      item.className = "season-timeline-card";
      item.dataset.seasonId = season.id;
      item.innerHTML = `<span class="season-timeline-icon" aria-hidden="true">${season.icon}</span><span class="season-timeline-name">${season.name}</span><span class="season-timeline-period">${season.period}</span>`;
      seasonList.appendChild(item);
    });
    // As quatro fases principais correspondem aos eventos calculados pelo USNO.
    const moonPhases = [
      { apiName: "New Moon", name: "Lua Nova", emoji: "🌑", description: "Começo de um novo ciclo lunar; a face iluminada fica voltada para longe da Terra.", insight: "É o momento ideal para começar novos projetos e plantar sementes." },
      { apiName: "First Quarter", name: "Lua Crescente", emoji: "🌒", description: "A Lua chega ao quarto crescente e segue aumentando sua parte iluminada.", insight: "Perfeito para dar os primeiros passos em algo que você quer crescer." },
      { apiName: "Full Moon", name: "Lua Cheia", emoji: "🌕", description: "A face visível da Lua está completamente iluminada pelo Sol.", insight: "Momento de plenitude, quando tudo parece brilhar com mais intensidade." },
      { apiName: "Last Quarter", name: "Lua Minguante", emoji: "🌘", description: "A Lua chega ao quarto minguante e segue diminuindo sua parte iluminada.", insightEmoji: "🌗", insight: "Hora de soltar, descansar e se preparar para um novo ciclo." }
    ];

    // Cria os quatro cards uma vez; datas e destaque são atualizados a cada consulta.
    const phaseList = document.getElementById("phase-list");
    moonPhases.forEach((phase, index) => {
      const item = document.createElement("li");
      item.className = "phase-card";
      item.dataset.phaseIndex = String(index);
      item.innerHTML = `<span class="phase-card-emoji" aria-hidden="true">${phase.emoji}</span><span class="phase-card-name">${phase.name}</span><span class="phase-card-range" data-range-index="${index}">Carregando datas…</span>`;
      phaseList.appendChild(item);
    });

    // Monta uma data local sem conversão UTC, evitando deslocamentos de fuso horário.
    function localDateString(date) {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    }

    // As estações são intervalos por data de calendário; cada início encerra a estação anterior.
    function getSeason(date) {
      const value = (date.getMonth() + 1) * 100 + date.getDate();
      if (value >= 1221 || value < 320) return seasons[0];
      if (value >= 320 && value < 621) return seasons[1];
      if (value >= 621 && value < 922) return seasons[2];
      return seasons[3];
    }

    // Localiza o início da próxima estação conforme a sequência e as datas fixas do projeto.
    function getNextSeason(date, currentSeason) {
      const currentIndex = seasons.findIndex((season) => season.id === currentSeason.id);
      const nextSeason = seasons[(currentIndex + 1) % seasons.length];
      const [month, day] = nextSeason.start;
      const selectedDay = (date.getMonth() + 1) * 100 + date.getDate();
      const nextStartDay = month * 100 + day;
      const year = date.getFullYear() + (nextStartDay <= selectedDay ? 1 : 0);
      return { season: nextSeason, date: new Date(year, month - 1, day, 12) };
    }

    // Aproximação de contingência para datas fora da cobertura ou indisponibilidade da API.
    function getApproximatePhaseIndex(date) {
      const knownNewMoon = Date.UTC(2000, 0, 6, 18, 14);
      const synodicMonth = 29.530588853;
      const daysSince = (Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 12) - knownNewMoon) / 86400000;
      const age = ((daysSince % synodicMonth) + synodicMonth) % synodicMonth;
      return Math.floor((age / synodicMonth) * 4) % 4;
    }

    function formatApiDate(date) {
      return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
    }

    // O USNO entrega horários em UTC; Date converte o instante para o fuso do navegador.
    function parseUsnoEvent(event) {
      const [hours, minutes] = event.time.split(":").map(Number);
      return {
        phaseName: event.phase,
        instant: new Date(Date.UTC(event.year, event.month - 1, event.day, hours, minutes))
      };
    }

    function phaseIndexFromApiName(name) {
      return moonPhases.findIndex((phase) => phase.apiName.toLowerCase() === name.toLowerCase());
    }

    const rangeDateFormatter = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" });
    const rangeDateTimeFormatter = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
    const nextSeasonDateFormatter = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long" });
    const fullMoonDateFormatter = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric" });
    const sharePhaseLink = document.getElementById("share-phase");

    // Prepara uma mensagem para o WhatsApp com a data e o endereço da página publicada.
    function updateMoonExtras(date, phase, estimated = false) {
      document.getElementById("moon-insight-text").textContent = `${phase.insightEmoji || phase.emoji} ${phase.insight}`;
      const isToday = localDateString(date) === localDateString(new Date());
      const when = isToday ? "de hoje" : `de ${fullMoonDateFormatter.format(date)}`;
      const estimate = estimated ? " (estimativa)" : "";
      let message = `Olha a fase da Lua ${when}: ${phase.name}${estimate} 🌙`;
      if (/^https?:$/.test(location.protocol)) {
        const pageUrl = new URL(location.href);
        pageUrl.search = "";
        pageUrl.hash = "";
        if (!isToday) pageUrl.searchParams.set("data", localDateString(date));
        message += ` — confira em ${pageUrl.href}`;
      }
      const whatsappUrl = new URL("https://wa.me/");
      whatsappUrl.searchParams.set("text", message);
      sharePhaseLink.href = whatsappUrl.href;
      sharePhaseLink.hidden = false;
    }
    const lunarMonthFormatter = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" });
    const lunarEventDateFormatter = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long" });
    const annualLunarToggle = document.getElementById("annual-lunar-toggle");
    const annualLunarToggleLabel = document.getElementById("annual-lunar-toggle-label");
    const annualLunarToggleIcon = document.getElementById("annual-lunar-toggle-icon");
    const annualLunarContent = document.getElementById("annual-lunar-content");
    const lunarMonthGrid = document.getElementById("lunar-month-grid");
    let annualLunarEvents = null;
    let annualLunarDate = null;
    let annualLunarLoading = false;

    // Cria os meses sob demanda para manter a página inicial leve.
    function renderAnnualLunarCalendar(events, selectedDate) {
      const start = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const end = new Date(selectedDate.getFullYear() + 1, selectedDate.getMonth(), selectedDate.getDate());
      const visibleEvents = events.filter((event) => event.instant >= start && event.instant < end);
      const months = new Map();

      visibleEvents.forEach((event) => {
        const phaseIndex = phaseIndexFromApiName(event.phaseName);
        if (phaseIndex === -1) return;
        const key = `${event.instant.getFullYear()}-${String(event.instant.getMonth() + 1).padStart(2, "0")}`;
        if (!months.has(key)) months.set(key, { date: event.instant, events: [] });
        months.get(key).events.push({ event, phase: moonPhases[phaseIndex] });
      });

      lunarMonthGrid.replaceChildren();
      if (months.size === 0) {
        lunarMonthGrid.textContent = "Não há datas disponíveis para este período.";
        return;
      }

      months.forEach(({ date, events: monthEvents }) => {
        const card = document.createElement("article");
        card.className = "lunar-month-card";
        const heading = document.createElement("h3");
        heading.className = "lunar-month-title";
        heading.textContent = lunarMonthFormatter.format(date);
        const list = document.createElement("ul");
        list.className = "lunar-event-list";

        monthEvents.forEach(({ event, phase }) => {
          const item = document.createElement("li");
          item.className = "lunar-event-row";
          const icon = document.createElement("span");
          icon.className = "lunar-event-emoji";
          icon.setAttribute("aria-hidden", "true");
          icon.textContent = phase.emoji;
          const label = document.createElement("span");
          label.className = "lunar-event-label";
          label.textContent = phase.name;
          const eventDate = document.createElement("time");
          eventDate.className = "lunar-event-date";
          eventDate.dateTime = localDateString(event.instant);
          eventDate.textContent = lunarEventDateFormatter.format(event.instant);
          item.append(icon, label, eventDate);
          list.appendChild(item);
        });

        card.append(heading, list);
        lunarMonthGrid.appendChild(card);
      });
    }

    annualLunarToggle.addEventListener("click", () => {
      const open = annualLunarContent.hidden;
      annualLunarContent.hidden = !open;
      annualLunarToggle.setAttribute("aria-expanded", String(open));
      annualLunarToggleLabel.textContent = open ? "Fechar calendário" : "Ver calendário completo";
      annualLunarToggleIcon.textContent = open ? "−" : "＋";
      annualLunarToggle.classList.toggle("is-open", open);
      if (!open) return;
      if (annualLunarLoading) {
        lunarMonthGrid.textContent = "Carregando as próximas fases…";
      } else if (annualLunarEvents && annualLunarDate) {
        renderAnnualLunarCalendar(annualLunarEvents, annualLunarDate);
      } else {
        lunarMonthGrid.textContent = "As datas do calendário lunar não estão disponíveis sem conexão com o USNO.";
      }
    });

    async function getUsnoCycle(date) {
      const startDate = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
      startDate.setDate(startDate.getDate() - 40);
      // 60 eventos cobrem mais de um ano; a mesma resposta alimenta a página toda.
      const url = `https://aa.usno.navy.mil/api/moon/phases/date?date=${formatApiDate(startDate)}&nump=60`;
      const response = await fetch(url);
      if (!response.ok) throw new Error("A API do USNO não respondeu.");
      const payload = await response.json();
      if (payload.error || !Array.isArray(payload.phasedata)) throw new Error("Resposta inválida da API do USNO.");

      const events = payload.phasedata
        .map(parseUsnoEvent)
        .filter((event) => phaseIndexFromApiName(event.phaseName) !== -1)
        .sort((a, b) => a.instant - b.instant);
      const selectedNoon = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
      const selectedTime = selectedNoon.getTime();
      let newMoonIndex = -1;
      events.forEach((event, index) => {
        if (phaseIndexFromApiName(event.phaseName) === 0 && event.instant.getTime() <= selectedTime) newMoonIndex = index;
      });
      if (newMoonIndex === -1 || events.length < newMoonIndex + 5) throw new Error("Não foi possível localizar o ciclo completo.");

      const cycle = events.slice(newMoonIndex, newMoonIndex + 5);
      const activeIndex = cycle.findIndex((event, index) =>
        index < cycle.length - 1 && selectedTime >= event.instant.getTime() && selectedTime < cycle[index + 1].instant.getTime()
      );
      return { cycle, events, activeIndex: Math.max(0, activeIndex) };
    }

    let renderSequence = 0;
    async function render(date) {
      const sequenceId = ++renderSequence;
      window.MoonVisual?.update(date).catch(() => {});
      sharePhaseLink.hidden = true;
      annualLunarLoading = true;
      if (!annualLunarContent.hidden) lunarMonthGrid.textContent = "Carregando as próximas fases…";
      const season = getSeason(date);
      const isToday = localDateString(date) === localDateString(new Date());

      document.body.dataset.season = season.id;
      const statusText = document.getElementById("status-text");
      const todayLink = document.getElementById("today-link");
      statusText.textContent = "Céu de hoje";
      statusText.hidden = !isToday;
      todayLink.hidden = isToday;
      document.getElementById("selected-date").textContent = new Intl.DateTimeFormat("pt-BR", {
        weekday: "long", day: "numeric", month: "long", year: "numeric"
      }).format(date);
      document.getElementById("season-icon").textContent = season.icon;
      document.getElementById("season-name").textContent = season.name;
      document.getElementById("season-description").textContent = season.description;
      const nextSeason = getNextSeason(date, season);
      document.getElementById("next-season-notice").textContent = `${nextSeason.season.icon} Próxima estação: ${nextSeason.season.name} — ${nextSeasonDateFormatter.format(nextSeason.date)}`;
      document.querySelectorAll(".season-timeline-card").forEach((card) => {
        const isActive = card.dataset.seasonId === season.id;
        card.classList.toggle("is-active", isActive);
        if (isActive) card.setAttribute("aria-current", "true");
        else card.removeAttribute("aria-current");
      });

      try {
        const { cycle, events, activeIndex } = await getUsnoCycle(date);
        if (sequenceId !== renderSequence) return;
        annualLunarLoading = false;
        annualLunarEvents = events;
        annualLunarDate = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
        if (!annualLunarContent.hidden) renderAnnualLunarCalendar(annualLunarEvents, annualLunarDate);
        const phase = moonPhases[activeIndex];
        document.getElementById("phase-name").textContent = phase.name;
        document.getElementById("phase-description").textContent = phase.description;
        updateMoonExtras(date, phase);
        const selectedDate = localDateString(date);
        const phaseOnDate = cycle.find((event) =>
          phaseIndexFromApiName(event.phaseName) !== -1 && localDateString(event.instant) === selectedDate
        );
        const nextPhaseNotice = document.getElementById("next-phase-notice");
        if (phaseOnDate) {
          nextPhaseNotice.textContent = "✨ É a fase atual!";
        } else {
          const nextPhase = moonPhases[(activeIndex + 1) % moonPhases.length];
          const nextPhaseEvent = cycle[activeIndex + 1];
          nextPhaseNotice.textContent = `${nextPhase.emoji} Próxima fase: ${nextPhase.name} — ${rangeDateFormatter.format(nextPhaseEvent.instant)}`;
        }
        document.getElementById("sequence-caption").textContent = "Intervalo entre cada fase principal e a próxima · horários no seu fuso local";

        document.querySelectorAll(".phase-card").forEach((card, index) => {
          const start = cycle[index].instant;
          const end = cycle[index + 1].instant;
          const range = `${rangeDateFormatter.format(start)} até ${rangeDateFormatter.format(end)}`;
          const rangeElement = card.querySelector(".phase-card-range");
          rangeElement.textContent = range;
          rangeElement.title = `${rangeDateTimeFormatter.format(start)} até ${rangeDateTimeFormatter.format(end)} (horário local)`;
          const isActive = index === activeIndex;
          card.classList.toggle("is-active", isActive);
          if (isActive) card.setAttribute("aria-current", "true");
          else card.removeAttribute("aria-current");
        });
      } catch (error) {
        if (sequenceId !== renderSequence) return;
        annualLunarLoading = false;
        annualLunarEvents = null;
        annualLunarDate = null;
        if (!annualLunarContent.hidden) lunarMonthGrid.textContent = "As datas do calendário lunar não estão disponíveis sem conexão com o USNO.";
        const activeIndex = getApproximatePhaseIndex(date);
        const phase = moonPhases[activeIndex];
        document.getElementById("phase-name").textContent = phase.name;
        document.getElementById("phase-description").textContent = `${phase.description} Fase estimada; não foi possível consultar a API agora.`;
        updateMoonExtras(date, phase, true);
        document.getElementById("next-phase-notice").textContent = "Próxima fase indisponível sem os dados do USNO.";
        document.getElementById("sequence-caption").textContent = "Datas indisponíveis · conecte-se à internet para consultar o USNO";
        document.querySelectorAll(".phase-card").forEach((card, index) => {
          card.querySelector(".phase-card-range").textContent = "Data indisponível";
          card.classList.toggle("is-active", index === activeIndex);
          if (index === activeIndex) card.setAttribute("aria-current", "true");
          else card.removeAttribute("aria-current");
        });
      }

      const content = document.querySelector(".content");
      content.classList.remove("data-updated");
      void content.offsetWidth;
      content.classList.add("data-updated");
      const finishDataAnimation = (event) => {
        if (event.target !== content) return;
        content.classList.remove("data-updated");
        content.removeEventListener("animationend", finishDataAnimation);
      };
      content.addEventListener("animationend", finishDataAnimation);

    }

    const dateInput = document.getElementById("date-input");
    const dateDisplay = document.getElementById("date-display");
    const dateDialog = document.getElementById("date-dialog");
    const calendarGrid = document.getElementById("calendar-grid");
    const calendarTitle = document.getElementById("calendar-title");
    const calendarOpen = document.getElementById("calendar-open");
    const dateDisplayFormatter = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
    const calendarTitleFormatter = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" });
    const calendarDayFormatter = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    let visibleMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1, 12);

    function setSelectedDate(date) {
      const normalized = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
      const value = localDateString(normalized);
      dateInput.value = value;
      const isToday = value === localDateString(new Date());
      dateDisplay.value = `${dateDisplayFormatter.format(normalized)}${isToday ? " (Hoje)" : ""}`;
    }

    function renderCalendar() {
      const year = visibleMonth.getFullYear();
      const month = visibleMonth.getMonth();
      calendarTitle.textContent = calendarTitleFormatter.format(visibleMonth);
      calendarGrid.replaceChildren();

      const weekdays = [
        ["Seg", "Segunda-feira"], ["Ter", "Terça-feira"], ["Qua", "Quarta-feira"],
        ["Qui", "Quinta-feira"], ["Sex", "Sexta-feira"], ["Sáb", "Sábado"], ["Dom", "Domingo"]
      ];
      const weekdayRow = document.createElement("div");
      weekdayRow.className = "calendar-weekdays";
      weekdayRow.setAttribute("role", "row");
      weekdays.forEach(([shortName, fullName]) => {
        const heading = document.createElement("span");
        heading.className = "calendar-weekday";
        heading.setAttribute("role", "columnheader");
        heading.setAttribute("aria-label", fullName);
        heading.textContent = shortName;
        weekdayRow.appendChild(heading);
      });
      calendarGrid.appendChild(weekdayRow);

      const firstOfMonth = new Date(year, month, 1, 12);
      const mondayOffset = (firstOfMonth.getDay() + 6) % 7;
      const firstVisibleDay = new Date(year, month, 1 - mondayOffset, 12);
      const todayValue = localDateString(new Date());
      const selectedValue = dateInput.value;
      const monthPrefix = `${year}-${String(month + 1).padStart(2, "0")}`;
      const tabStopDate = selectedValue.startsWith(monthPrefix)
        ? selectedValue
        : todayValue.startsWith(monthPrefix) ? todayValue : localDateString(firstOfMonth);

      for (let weekIndex = 0; weekIndex < 6; weekIndex += 1) {
        const weekRow = document.createElement("div");
        weekRow.className = "calendar-week";
        weekRow.setAttribute("role", "row");

        for (let dayIndex = 0; dayIndex < 7; dayIndex += 1) {
          const index = weekIndex * 7 + dayIndex;
          const day = new Date(firstVisibleDay.getFullYear(), firstVisibleDay.getMonth(), firstVisibleDay.getDate() + index, 12);
          const value = localDateString(day);
          const cell = document.createElement("div");
          cell.setAttribute("role", "gridcell");
          cell.setAttribute("aria-selected", String(value === selectedValue));
          const button = document.createElement("button");
          button.type = "button";
          button.className = "calendar-day";
          button.textContent = String(day.getDate());
          button.dataset.date = value;
          button.setAttribute("aria-label", calendarDayFormatter.format(day));
          button.tabIndex = value === tabStopDate ? 0 : -1;
          button.setAttribute("aria-pressed", String(value === selectedValue));
          if (day.getMonth() !== month) button.classList.add("is-outside");
          if (value === todayValue) {
            button.classList.add("is-today");
            button.setAttribute("aria-current", "date");
          }
          if (value === selectedValue) button.classList.add("is-selected");

          button.addEventListener("click", () => {
            setSelectedDate(day);
            dateDialog.close();
            renderCalendar();
            render(day);
          });
          button.addEventListener("keydown", (event) => {
            const movement = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key];
            if (!movement) return;
            event.preventDefault();
            const nextDay = new Date(day.getFullYear(), day.getMonth(), day.getDate() + movement, 12);
            visibleMonth = new Date(nextDay.getFullYear(), nextDay.getMonth(), 1, 12);
            renderCalendar();
            calendarGrid.querySelector(`[data-date="${localDateString(nextDay)}"]`)?.focus();
          });
          cell.appendChild(button);
          weekRow.appendChild(cell);
        }
        calendarGrid.appendChild(weekRow);
      }
    }

    function openCalendar() {
      const [year, month, day] = dateInput.value.split("-").map(Number);
      visibleMonth = new Date(year, month - 1, 1, 12);
      renderCalendar();
      dateDialog.showModal();
      dateDisplay.setAttribute("aria-expanded", "true");
      calendarOpen.setAttribute("aria-expanded", "true");
      calendarGrid.querySelector(`[data-date="${dateInput.value}"]`)?.focus();
    }

    function closeCalendar() {
      if (dateDialog.open) dateDialog.close();
    }

    // Links compartilhados podem abrir diretamente a data consultada.
    function getInitialDate() {
      const value = new URLSearchParams(location.search).get("data");
      if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
        const [year, month, day] = value.split("-").map(Number);
        const date = new Date(year, month - 1, day, 12);
        if (year >= 1700 && year <= 2100 && localDateString(date) === value) return date;
      }
      return new Date();
    }

    const initialDate = getInitialDate();
    setSelectedDate(initialDate);
    renderCalendar();
    render(initialDate);

    dateDisplay.addEventListener("click", openCalendar);
    calendarOpen.addEventListener("click", openCalendar);
    document.getElementById("calendar-previous").addEventListener("click", () => {
      visibleMonth.setMonth(visibleMonth.getMonth() - 1);
      renderCalendar();
    });
    document.getElementById("calendar-next").addEventListener("click", () => {
      visibleMonth.setMonth(visibleMonth.getMonth() + 1);
      renderCalendar();
    });
    document.getElementById("calendar-close").addEventListener("click", closeCalendar);
    document.getElementById("calendar-today").addEventListener("click", () => {
      const today = new Date();
      setSelectedDate(today);
      visibleMonth = new Date(today.getFullYear(), today.getMonth(), 1, 12);
      dateDialog.close();
      renderCalendar();
      render(today);
    });
    document.getElementById("today-link").addEventListener("click", () => {
      const today = new Date();
      setSelectedDate(today);
      visibleMonth = new Date(today.getFullYear(), today.getMonth(), 1, 12);
      renderCalendar();
      render(today);
    });
    dateDialog.addEventListener("close", () => {
      dateDisplay.setAttribute("aria-expanded", "false");
      calendarOpen.setAttribute("aria-expanded", "false");
      calendarOpen.focus();
    });
    dateDialog.addEventListener("click", (event) => {
      if (event.target === dateDialog) closeCalendar();
    });

    document.getElementById("date-form").addEventListener("submit", (event) => {
      event.preventDefault();
      if (!dateInput.value) return;
      // Componentes numéricos mantêm a data selecionada no calendário local.
      const [year, month, day] = dateInput.value.split("-").map(Number);
      render(new Date(year, month - 1, day, 12));
    });

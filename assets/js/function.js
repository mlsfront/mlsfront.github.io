/**
 * ============================================================
 * ALARME WEB - APLICAÇÃO COMPLETA
 * ============================================================
 * Arquivo: assets/js/function.js
 * Descrição: Contém toda a lógica da aplicação de alarme,
 * cronômetro, temporizador, histórico e configurações.
 * Estrutura organizada em um IIFE para encapsular o estado.
 * ============================================================
 */

(function () {
  'use strict';

  // ============================================================
  // CONSTANTES E CHAVES DO LOCALSTORAGE
  // ============================================================
  const STORAGE_KEYS = {
    ALARMS: 'alarme_web_alarms',
    THEME: 'alarme_web_theme',
    CLOCK_MODE: 'alarme_web_clock_mode',
    SOUND_PREF: 'alarme_web_sound_pref',
    HISTORY: 'alarme_web_history',
    NOTIFICATION_PERMISSION: 'alarme_web_notification_permission'
  };

  const DEFAULT_SETTINGS = {
    theme: 'system',
    clockMode: 'digital',
    soundPref: 'default'
  };

  const DAY_NAMES = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
  const DAY_SHORT_NAMES = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

  // ============================================================
  // ESTADO GLOBAL DA APLICAÇÃO
  // ============================================================
  const state = {
    alarms: [],
    history: [],
    theme: DEFAULT_SETTINGS.theme,
    clockMode: DEFAULT_SETTINGS.clockMode,
    soundPref: DEFAULT_SETTINGS.soundPref,
    uploadedSoundUrl: null, // URL de objeto para som enviado (não persistente)
    uploadedSoundName: null,
    currentAudio: null, // Instância de Audio atual
    ringingAlarm: null, // Alarme que está disparando no momento
    stopwatch: {
      running: false,
      startTime: 0,
      accumulated: 0,
      timerId: null,
      lastUpdate: 0
    },
    timer: {
      running: false,
      endTime: 0,
      remaining: 0,
      timerId: null,
      totalDuration: 0,
      silent: false
    },
    notificationPermission: 'default'
  };

  // ============================================================
  // REFERÊNCIAS AOS ELEMENTOS DO DOM
  // ============================================================
  const elements = {};

  // ============================================================
  // INICIALIZAÇÃO
  // ============================================================
  document.addEventListener('DOMContentLoaded', init);

  /**
   * Função principal de inicialização.
   * Carrega dados, configura eventos e inicia atualizações.
   */
  function init() {
    // Captura todos os elementos necessários
    cacheElements();

    // Carrega dados do localStorage
    loadState();

    // Aplica tema e modo de relógio
    applyTheme(state.theme);
    applyClockMode(state.clockMode);

    // Renderiza listas e configurações iniciais
    renderAlarms();
    renderHistory();
    updateNotificationStatus();

    // Configura todos os event listeners
    setupEventListeners();

    // Inicia atualizações periódicas
    startClockUpdates();
    startAlarmChecking();
    startCountdownUpdates();

    // Anuncia aplicação pronta
    announce('Aplicação de alarme carregada com sucesso.');
  }

  /**
   * Captura referências dos elementos do DOM.
   */
  function cacheElements() {
    // Relógio
    elements.clockTime = document.getElementById('clock-time');
    elements.clockDate = document.getElementById('clock-date');
    elements.digitalClock = document.getElementById('digital-clock');
    elements.analogClock = document.getElementById('analog-clock');
    elements.hourHand = document.getElementById('hour-hand');
    elements.minuteHand = document.getElementById('minute-hand');
    elements.secondHand = document.getElementById('second-hand');
    elements.alarmCountdowns = document.getElementById('alarm-countdowns');

    // Botões de modo do relógio
    elements.btnModeDigital = document.getElementById('btn-mode-digital');
    elements.btnModeAnalog = document.getElementById('btn-mode-analog');
    elements.btnModeBoth = document.getElementById('btn-mode-both');

    // Abas
    elements.tabButtons = document.querySelectorAll('.tab-button');
    elements.tabPanels = document.querySelectorAll('.tab-panel');

    // Alarmes
    elements.alarmList = document.getElementById('alarm-list');
    elements.btnAddAlarm = document.getElementById('btn-add-alarm');
    elements.alarmModal = document.getElementById('alarm-modal');
    elements.alarmForm = document.getElementById('alarm-form');
    elements.alarmId = document.getElementById('alarm-id');
    elements.alarmTitle = document.getElementById('alarm-title');
    elements.alarmHour = document.getElementById('alarm-hour');
    elements.alarmMinute = document.getElementById('alarm-minute');
    elements.daysGrid = document.getElementById('days-grid');
    elements.btnAllDays = document.getElementById('btn-all-days');
    elements.btnOnce = document.getElementById('btn-once');
    elements.alarmSound = document.getElementById('alarm-sound');
    elements.soundFileInput = document.getElementById('sound-file');
    elements.soundFileName = document.getElementById('sound-file-name');
    elements.alarmSilent = document.getElementById('alarm-silent');
    elements.btnTestSound = document.getElementById('btn-test-sound');
    elements.btnStopTestSound = document.getElementById('btn-stop-test-sound');
    elements.btnSaveAlarm = document.getElementById('btn-save-alarm');
    elements.btnCancelModal = document.getElementById('btn-cancel-modal');
    elements.btnCloseModal = document.getElementById('btn-close-modal');

    // Overlay de alarme disparando
    elements.ringOverlay = document.getElementById('ring-overlay');
    elements.ringAlarmTitle = document.getElementById('ring-alarm-title');
    elements.btnStopRinging = document.getElementById('btn-stop-ringing');

    // Cronômetro
    elements.stopwatchDisplay = document.getElementById('stopwatch-display');
    elements.btnStopwatchStart = document.getElementById('btn-stopwatch-start');
    elements.btnStopwatchPause = document.getElementById('btn-stopwatch-pause');
    elements.btnStopwatchReset = document.getElementById('btn-stopwatch-reset');

    // Temporizador
    elements.timerHours = document.getElementById('timer-hours');
    elements.timerMinutes = document.getElementById('timer-minutes');
    elements.timerSeconds = document.getElementById('timer-seconds');
    elements.timerDisplay = document.getElementById('timer-display');
    elements.timerSilent = document.getElementById('timer-silent');
    elements.btnTimerStart = document.getElementById('btn-timer-start');
    elements.btnTimerPause = document.getElementById('btn-timer-pause');
    elements.btnTimerReset = document.getElementById('btn-timer-reset');
    elements.btnTimerCancel = document.getElementById('btn-timer-cancel');

    // Histórico
    elements.historyList = document.getElementById('history-list');
    elements.btnClearHistory = document.getElementById('btn-clear-history');

    // Configurações
    elements.configTheme = document.getElementById('config-theme');
    elements.configClockMode = document.getElementById('config-clock-mode');
    elements.configSound = document.getElementById('config-sound');
    elements.notificationStatus = document.getElementById('notification-status');
    elements.btnRequestNotification = document.getElementById('btn-request-notification');

    // Toast e live region
    elements.toastContainer = document.getElementById('toast-container');
    elements.liveRegion = document.getElementById('live-region');
  }

  // ============================================================
  // PERSISTÊNCIA NO LOCALSTORAGE
  // ============================================================

  /**
   * Carrega todo o estado salvo do localStorage.
   * Valida dados e corrige valores inválidos.
   */
  function loadState() {
    // Carrega alarmes
    try {
      const alarmsData = JSON.parse(localStorage.getItem(STORAGE_KEYS.ALARMS));
      state.alarms = Array.isArray(alarmsData) ? alarmsData.filter(isValidAlarm) : [];
    } catch (e) {
      state.alarms = [];
    }

    // Carrega histórico
    try {
      const historyData = JSON.parse(localStorage.getItem(STORAGE_KEYS.HISTORY));
      state.history = Array.isArray(historyData) ? historyData.filter(isValidHistoryEntry) : [];
    } catch (e) {
      state.history = [];
    }

    // Carrega preferências
    const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME);
    state.theme = ['light', 'dark', 'system'].includes(savedTheme) ? savedTheme : DEFAULT_SETTINGS.theme;

    const savedClockMode = localStorage.getItem(STORAGE_KEYS.CLOCK_MODE);
    state.clockMode = ['digital', 'analog', 'both'].includes(savedClockMode) ? savedClockMode : DEFAULT_SETTINGS.clockMode;

    const savedSoundPref = localStorage.getItem(STORAGE_KEYS.SOUND_PREF);
    state.soundPref = savedSoundPref || DEFAULT_SETTINGS.soundPref;

    // Atualiza selects de configurações
    if (elements.configTheme) elements.configTheme.value = state.theme;
    if (elements.configClockMode) elements.configClockMode.value = state.clockMode;
    if (elements.configSound) elements.configSound.value = state.soundPref;
  }

  /**
   * Salva alarmes no localStorage.
   */
  function saveAlarms() {
    try {
      localStorage.setItem(STORAGE_KEYS.ALARMS, JSON.stringify(state.alarms));
    } catch (e) {
      console.warn('Não foi possível salvar os alarmes:', e);
      showToast('Erro ao salvar alarmes. O armazenamento pode estar cheio.', 'error');
    }
  }

  /**
   * Salva histórico no localStorage.
   */
  function saveHistory() {
    try {
      localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(state.history));
    } catch (e) {
      console.warn('Não foi possível salvar o histórico:', e);
    }
  }

  /**
   * Salva preferências (tema, modo de relógio, som padrão).
   */
  function savePreferences() {
    try {
      localStorage.setItem(STORAGE_KEYS.THEME, state.theme);
      localStorage.setItem(STORAGE_KEYS.CLOCK_MODE, state.clockMode);
      localStorage.setItem(STORAGE_KEYS.SOUND_PREF, state.soundPref);
    } catch (e) {
      console.warn('Não foi possível salvar as preferências:', e);
    }
  }

  /**
   * Valida a estrutura de um objeto de alarme.
   * @param {Object} alarm - Objeto a ser validado.
   * @returns {boolean} True se o alarme for válido.
   */
  function isValidAlarm(alarm) {
    return alarm &&
      typeof alarm.id === 'string' &&
      typeof alarm.title === 'string' &&
      Number.isInteger(alarm.hour) && alarm.hour >= 0 && alarm.hour <= 23 &&
      Number.isInteger(alarm.minute) && alarm.minute >= 0 && alarm.minute <= 59 &&
      (Array.isArray(alarm.days) || alarm.days === null) &&
      typeof alarm.enabled === 'boolean' &&
      typeof alarm.silent === 'boolean' &&
      typeof alarm.soundId === 'string';
  }

  /**
   * Valida a estrutura de uma entrada de histórico.
   * @param {Object} entry - Entrada a ser validada.
   * @returns {boolean} True se a entrada for válida.
   */
  function isValidHistoryEntry(entry) {
    return entry &&
      typeof entry.id === 'string' &&
      typeof entry.type === 'string' &&
      typeof entry.title === 'string' &&
      typeof entry.timestamp === 'number';
  }

  // ============================================================
  // EVENT LISTENERS
  // ============================================================

  /**
   * Configura todos os event listeners da aplicação.
   */
  function setupEventListeners() {
    // --- Navegação por abas ---
    elements.tabButtons.forEach(button => {
      button.addEventListener('click', () => switchTab(button.dataset.tab));
    });

    // --- Modo de relógio ---
    elements.btnModeDigital.addEventListener('click', () => setClockMode('digital'));
    elements.btnModeAnalog.addEventListener('click', () => setClockMode('analog'));
    elements.btnModeBoth.addEventListener('click', () => setClockMode('both'));

    // --- Alarmes ---
    elements.btnAddAlarm.addEventListener('click', () => openAlarmModal());
    elements.alarmForm.addEventListener('submit', handleAlarmSubmit);
    elements.btnCancelModal.addEventListener('click', closeAlarmModal);
    elements.btnCloseModal.addEventListener('click', closeAlarmModal);
    elements.btnAllDays.addEventListener('click', selectAllDays);
    elements.btnOnce.addEventListener('click', selectOnce);

    // Upload de som
    elements.soundFileInput.addEventListener('change', handleSoundUpload);

    // Teste de som
    elements.btnTestSound.addEventListener('click', testAlarmSound);
    elements.btnStopTestSound.addEventListener('click', stopTestSound);

    // Overlay de alarme disparando
    elements.btnStopRinging.addEventListener('click', stopRinging);

    // --- Cronômetro ---
    elements.btnStopwatchStart.addEventListener('click', startStopwatch);
    elements.btnStopwatchPause.addEventListener('click', pauseStopwatch);
    elements.btnStopwatchReset.addEventListener('click', resetStopwatch);

    // --- Temporizador ---
    elements.btnTimerStart.addEventListener('click', startTimer);
    elements.btnTimerPause.addEventListener('click', pauseTimer);
    elements.btnTimerReset.addEventListener('click', resetTimer);
    elements.btnTimerCancel.addEventListener('click', cancelTimer);

    // --- Histórico ---
    elements.btnClearHistory.addEventListener('click', clearHistory);

    // --- Configurações ---
    elements.configTheme.addEventListener('change', (e) => {
      state.theme = e.target.value;
      applyTheme(state.theme);
      savePreferences();
      announce(`Tema alterado para ${state.theme === 'system' ? 'sistema' : state.theme === 'dark' ? 'escuro' : 'claro'}.`);
    });

    elements.configClockMode.addEventListener('change', (e) => {
      state.clockMode = e.target.value;
      applyClockMode(state.clockMode);
      savePreferences();
    });

    elements.configSound.addEventListener('change', (e) => {
      state.soundPref = e.target.value;
      savePreferences();
      showToast('Som padrão atualizado.', 'success');
    });

    elements.btnRequestNotification.addEventListener('click', requestNotificationPermission);

    // Fechar modal ao clicar fora
    elements.alarmModal.addEventListener('click', (e) => {
      if (e.target === elements.alarmModal) closeAlarmModal();
    });

    // Atalhos de teclado
    document.addEventListener('keydown', handleKeyboardShortcuts);
  }

  /**
   * Manipula atalhos de teclado.
   */
  function handleKeyboardShortcuts(e) {
    if (e.key === 'Escape') {
      if (!elements.alarmModal.hidden) {
        closeAlarmModal();
      }
      if (!elements.ringOverlay.hidden) {
        stopRinging();
      }
    }
    if (e.ctrlKey && e.key === '1') {
      e.preventDefault();
      switchTab('relogio');
    }
    if (e.ctrlKey && e.key === '2') {
      e.preventDefault();
      switchTab('alarmes');
    }
    if (e.ctrlKey && e.key === '3') {
      e.preventDefault();
      switchTab('cronometro');
    }
    if (e.ctrlKey && e.key === '4') {
      e.preventDefault();
      switchTab('temporizador');
    }
    if (e.ctrlKey && e.key === '5') {
      e.preventDefault();
      switchTab('historico');
    }
    if (e.ctrlKey && e.key === '6') {
      e.preventDefault();
      switchTab('configuracoes');
    }
  }

  // ============================================================
  // NAVEGAÇÃO POR ABAS
  // ============================================================

  /**
   * Alterna a aba ativa.
   * @param {string} tabName - Nome da aba (relogio, alarmes, etc).
   */
  function switchTab(tabName) {
    elements.tabButtons.forEach(btn => {
      const isActive = btn.dataset.tab === tabName;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });

    elements.tabPanels.forEach(panel => {
      const isActive = panel.id === `section-${tabName}`;
      panel.classList.toggle('active', isActive);
      panel.hidden = !isActive;
    });

    // Atualiza foco para a aba ativa
    const activeButton = document.querySelector(`.tab-button[data-tab="${tabName}"]`);
    if (activeButton) activeButton.focus();
  }

  // ============================================================
  // RELÓGIO DIGITAL E ANALÓGICO
  // ============================================================

  /**
   * Aplica o modo de exibição do relógio.
   * @param {string} mode - 'digital', 'analog' ou 'both'.
   */
  function applyClockMode(mode) {
    state.clockMode = mode;
    const showDigital = mode === 'digital' || mode === 'both';
    const showAnalog = mode === 'analog' || mode === 'both';

    elements.digitalClock.classList.toggle('hidden', !showDigital);
    elements.analogClock.classList.toggle('hidden', !showAnalog);

    elements.btnModeDigital.classList.toggle('active', mode === 'digital');
    elements.btnModeAnalog.classList.toggle('active', mode === 'analog');
    elements.btnModeBoth.classList.toggle('active', mode === 'both');
  }

  /**
   * Define o modo de exibição do relógio e salva a preferência.
   * @param {string} mode - 'digital', 'analog' ou 'both'.
   */
  function setClockMode(mode) {
    applyClockMode(mode);  // Atualiza o estado e a interface
    savePreferences();     // Persiste a escolha
  }

  /**
   * Inicia as atualizações periódicas do relógio.
   */
  function startClockUpdates() {
    updateClock();
    setInterval(updateClock, 1000);
  }

  /**
   * Atualiza o relógio digital e analógico.
   */
  function updateClock() {
    const now = new Date();

    // Relógio digital
    const timeStr = formatTime(now);
    elements.clockTime.textContent = timeStr;

    // Data formatada
    const dateStr = now.toLocaleDateString('pt-BR', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });
    elements.clockDate.textContent = dateStr.charAt(0).toUpperCase() + dateStr.slice(1);

    // Relógio analógico
    updateAnalogClock(now);
  }

  /**
   * Atualiza as posições dos ponteiros do relógio analógico.
   * @param {Date} now - Data/hora atual.
   */
  function updateAnalogClock(now) {
    if (elements.analogClock.classList.contains('hidden')) return;

    const seconds = now.getSeconds();
    const minutes = now.getMinutes();
    const hours = now.getHours() % 12;

    const secondDeg = seconds * 6; // 360/60
    const minuteDeg = minutes * 6 + seconds * 0.1; // 360/60 + ajuste
    const hourDeg = hours * 30 + minutes * 0.5; // 360/12 + ajuste

    elements.secondHand.style.transform = `rotate(${secondDeg}deg)`;
    elements.minuteHand.style.transform = `rotate(${minuteDeg}deg)`;
    elements.hourHand.style.transform = `rotate(${hourDeg}deg)`;
  }

  /**
   * Formata a hora no formato HH:MM:SS.
   * @param {Date} date - Data a ser formatada.
   * @returns {string} Hora formatada.
   */
  function formatTime(date) {
    const h = String(date.getHours()).padStart(2, '0');
    const m = String(date.getMinutes()).padStart(2, '0');
    const s = String(date.getSeconds()).padStart(2, '0');
    return `${h}:${m}:${s}`;
  }

  // ============================================================
  // GESTÃO DE ALARMES
  // ============================================================

  /**
   * Renderiza a lista de alarmes na interface.
   */
  function renderAlarms() {
    if (!elements.alarmList) return;

    if (state.alarms.length === 0) {
      elements.alarmList.innerHTML = '<p class="empty-state">Nenhum alarme cadastrado. Crie um novo alarme!</p>';
      return;
    }

    const sortedAlarms = [...state.alarms].sort((a, b) => {
      const timeA = a.hour * 60 + a.minute;
      const timeB = b.hour * 60 + b.minute;
      return timeA - timeB;
    });

    let html = '';
    sortedAlarms.forEach(alarm => {
      const isActive = alarm.enabled;
      const statusClass = isActive ? 'active' : 'inactive';
      const timeStr = `${String(alarm.hour).padStart(2, '0')}:${String(alarm.minute).padStart(2, '0')}`;
      const daysStr = formatDays(alarm.days);
      const silentStr = alarm.silent ? ' 🔇' : '';

      html += `
        <div class="alarm-item ${statusClass}" data-id="${alarm.id}">
          <div class="alarm-info">
            <div class="alarm-title">${escapeHtml(alarm.title)}${silentStr}</div>
            <div class="alarm-time">${timeStr}</div>
            <div class="alarm-days">${daysStr}</div>
            ${isActive ? `<div class="alarm-countdown" data-countdown-id="${alarm.id}"></div>` : ''}
          </div>
          <div class="alarm-actions">
            <label class="toggle-switch" aria-label="Ativar/desativar alarme ${escapeHtml(alarm.title)}">
              <input type="checkbox" ${isActive ? 'checked' : ''} data-action="toggle" data-id="${alarm.id}">
              <span class="toggle-slider"></span>
            </label>
            <button class="btn btn-secondary" data-action="edit" data-id="${alarm.id}" aria-label="Editar alarme">Editar</button>
            <button class="btn btn-danger" data-action="delete" data-id="${alarm.id}" aria-label="Excluir alarme">Excluir</button>
          </div>
        </div>
      `;
    });

    elements.alarmList.innerHTML = html;

    // Adiciona event listeners aos itens
    elements.alarmList.querySelectorAll('[data-action]').forEach(btn => {
      btn.addEventListener('click', handleAlarmAction);
    });
    elements.alarmList.querySelectorAll('.toggle-switch input').forEach(toggle => {
      toggle.addEventListener('change', handleAlarmAction);
    });
  }

  /**
   * Formata os dias de repetição de um alarme.
   * @param {Array|null} days - Array de dias (0-6) ou null para uma vez.
   * @returns {string} Descrição dos dias.
   */
  function formatDays(days) {
    if (!days || days.length === 0) return 'Apenas uma vez';
    if (days.length === 7) return 'Todos os dias';
    const names = days.map(d => DAY_SHORT_NAMES[d]);
    return names.join(', ');
  }

  /**
   * Manipula ações de clique nos itens da lista de alarmes.
   * @param {Event} e - Evento de clique.
   */
  function handleAlarmAction(e) {
    const target = e.currentTarget;
    const action = target.dataset.action;
    const id = target.dataset.id;

    if (!action || !id) return;

    switch (action) {
      case 'toggle':
        toggleAlarm(id);
        break;
      case 'edit':
        openAlarmModal(id);
        break;
      case 'delete':
        deleteAlarm(id);
        break;
    }
  }

  /**
   * Abre o modal para criar ou editar um alarme.
   * @param {string} alarmId - ID do alarme a editar (opcional).
   */
  function openAlarmModal(alarmId = null) {
    // Limpa formulário
    elements.alarmForm.reset();
    elements.alarmId.value = '';
    elements.soundFileName.textContent = 'Nenhum arquivo enviado';
    elements.btnStopTestSound.disabled = true;

    // Reseta dias para nenhum selecionado (apenas uma vez)
    const dayCheckboxes = elements.daysGrid.querySelectorAll('input[name="days"]');
    dayCheckboxes.forEach(cb => cb.checked = false);

    // Configura som padrão no select
    elements.alarmSound.value = 'default';

    if (alarmId) {
      const alarm = state.alarms.find(a => a.id === alarmId);
      if (!alarm) return;

      elements.alarmId.value = alarm.id;
      elements.alarmTitle.value = alarm.title;
      elements.alarmHour.value = alarm.hour;
      elements.alarmMinute.value = alarm.minute;
      elements.alarmSilent.checked = alarm.silent;
      elements.alarmSound.value = alarm.soundId || 'default';

      // Marca dias
      if (alarm.days && alarm.days.length > 0) {
        dayCheckboxes.forEach(cb => {
          cb.checked = alarm.days.includes(parseInt(cb.value));
        });
      }

      document.getElementById('modal-title').textContent = 'Editar Alarme';
    } else {
      document.getElementById('modal-title').textContent = 'Novo Alarme';
      // Define valores padrão: hora atual + 1 minuto
      const now = new Date();
      let hours = now.getHours();
      let minutes = now.getMinutes() + 1;
      if (minutes >= 60) {
        minutes = 0;
        hours = (hours + 1) % 24;
      }
      elements.alarmHour.value = hours;
      elements.alarmMinute.value = minutes;
      elements.alarmTitle.value = '';
    }

    // Mostra modal
    elements.alarmModal.hidden = false;
    elements.alarmTitle.focus();
  }

  /**
   * Fecha o modal de alarme.
   */
  function closeAlarmModal() {
    elements.alarmModal.hidden = true;
    stopTestSound();
  }

  /**
   * Seleciona todos os dias da semana.
   */
  function selectAllDays() {
    const checkboxes = elements.daysGrid.querySelectorAll('input[name="days"]');
    checkboxes.forEach(cb => cb.checked = true);
  }

  /**
   * Limpa a seleção de dias (apenas uma vez).
   */
  function selectOnce() {
    const checkboxes = elements.daysGrid.querySelectorAll('input[name="days"]');
    checkboxes.forEach(cb => cb.checked = false);
  }

  /**
   * Manipula o upload de arquivo de som.
   * @param {Event} e - Evento change do input file.
   */
  function handleSoundUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    // Valida se é um arquivo de áudio
    if (!file.type.startsWith('audio/')) {
      showToast('Formato de arquivo inválido. Envie um arquivo de áudio.', 'error');
      elements.soundFileInput.value = '';
      elements.soundFileName.textContent = 'Nenhum arquivo enviado';
      return;
    }

    // Cria URL de objeto para o arquivo (não persiste após recarregar)
    if (state.uploadedSoundUrl) {
      URL.revokeObjectURL(state.uploadedSoundUrl);
    }
    state.uploadedSoundUrl = URL.createObjectURL(file);
    state.uploadedSoundName = file.name;
    elements.soundFileName.textContent = file.name;

    // Atualiza o select de som
    const uploadOption = elements.alarmSound.querySelector('option[value="uploaded"]');
    if (uploadOption) {
      uploadOption.textContent = `Enviado (${file.name})`;
    }
    elements.alarmSound.value = 'uploaded';

    showToast('Arquivo de som enviado com sucesso. Use o botão "Testar som" para ouvir.', 'success');
  }

  /**
   * Manipula o envio do formulário de alarme.
   * @param {Event} e - Evento submit.
   */
  function handleAlarmSubmit(e) {
    e.preventDefault();

    // Coleta dados do formulário
    const id = elements.alarmId.value;
    const title = elements.alarmTitle.value.trim();
    const hour = parseInt(elements.alarmHour.value);
    const minute = parseInt(elements.alarmMinute.value);
    const silent = elements.alarmSilent.checked;
    const soundId = elements.alarmSound.value;

    // Validação
    if (!title) {
      showToast('Informe um título para o alarme.', 'error');
      elements.alarmTitle.focus();
      return;
    }
    if (isNaN(hour) || hour < 0 || hour > 23 || isNaN(minute) || minute < 0 || minute > 59) {
      showToast('Hora ou minuto inválido.', 'error');
      return;
    }

    // Coleta dias selecionados
    const selectedDays = [];
    elements.daysGrid.querySelectorAll('input[name="days"]:checked').forEach(cb => {
      selectedDays.push(parseInt(cb.value));
    });
    const days = selectedDays.length > 0 ? selectedDays : null; // null = uma vez

    if (id) {
      // Edição de alarme existente
      const alarmIndex = state.alarms.findIndex(a => a.id === id);
      if (alarmIndex === -1) {
        showToast('Alarme não encontrado.', 'error');
        return;
      }

      const oldAlarm = state.alarms[alarmIndex];
      state.alarms[alarmIndex] = {
        ...oldAlarm,
        title,
        hour,
        minute,
        days,
        silent,
        soundId,
        updatedAt: Date.now()
      };

      addHistoryEntry('edited', title);
      showToast(`Alarme "${title}" atualizado.`, 'success');
      announce(`Alarme ${title} atualizado.`);
    } else {
      // Criação de novo alarme
      const newAlarm = {
        id: generateId(),
        title,
        hour,
        minute,
        days,
        enabled: true,
        silent,
        soundId,
        createdAt: Date.now(),
        updatedAt: Date.now()
      };
      state.alarms.push(newAlarm);
      addHistoryEntry('created', title);
      showToast(`Alarme "${title}" criado.`, 'success');
      announce(`Alarme ${title} criado.`);
    }

    saveAlarms();
    renderAlarms();
    closeAlarmModal();
  }

  /**
   * Exclui um alarme.
   * @param {string} id - ID do alarme.
   */
  function deleteAlarm(id) {
    const alarm = state.alarms.find(a => a.id === id);
    if (!alarm) return;

    if (!confirm(`Deseja excluir o alarme "${alarm.title}"?`)) return;

    state.alarms = state.alarms.filter(a => a.id !== id);
    addHistoryEntry('deleted', alarm.title);
    saveAlarms();
    renderAlarms();
    showToast(`Alarme "${alarm.title}" excluído.`, 'success');
    announce(`Alarme ${alarm.title} excluído.`);
  }

  /**
   * Ativa/desativa um alarme.
   * @param {string} id - ID do alarme.
   */
  function toggleAlarm(id) {
    const alarm = state.alarms.find(a => a.id === id);
    if (!alarm) return;

    alarm.enabled = !alarm.enabled;
    alarm.updatedAt = Date.now();
    saveAlarms();
    renderAlarms();
    const status = alarm.enabled ? 'ativado' : 'desativado';
    showToast(`Alarme "${alarm.title}" ${status}.`, 'info');
    announce(`Alarme ${alarm.title} ${status}.`);
  }

  // ============================================================
  // CÁLCULO DA PRÓXIMA OCORRÊNCIA
  // ============================================================

  /**
   * Calcula a próxima ocorrência de um alarme a partir de uma data base.
   * @param {Object} alarm - Objeto do alarme.
   * @param {Date} fromDate - Data base para o cálculo.
   * @returns {Date|null} Data da próxima ocorrência ou null se não houver.
   */
  function getNextOccurrence(alarm, fromDate = new Date()) {
    if (!alarm.enabled) return null;

    const now = new Date(fromDate);
    const candidate = new Date(now);
    candidate.setHours(alarm.hour, alarm.minute, 0, 0);

    // Alarmes de uma vez (days null ou vazio)
    if (!alarm.days || alarm.days.length === 0) {
      if (candidate > now) {
        return candidate;
      } else {
        // Se hoje já passou, retorna null (uma vez não ocorre novamente)
        return null;
      }
    }

    // Alarmes recorrentes: procura nos próximos 7 dias
    for (let i = 0; i < 7; i++) {
      const testDate = new Date(now);
      testDate.setDate(now.getDate() + i);
      testDate.setHours(alarm.hour, alarm.minute, 0, 0);

      const dayOfWeek = testDate.getDay();
      if (alarm.days.includes(dayOfWeek) && testDate > now) {
        return testDate;
      }
    }

    return null;
  }

  /**
   * Formata o tempo restante até uma data.
   * @param {Date} futureDate - Data futura.
   * @returns {Object} Objeto com dias, horas, minutos, segundos.
   */
  function getTimeRemaining(futureDate) {
    const now = new Date();
    const diff = futureDate - now;

    if (diff <= 0) {
      return { days: 0, hours: 0, minutes: 0, seconds: 0, total: 0 };
    }

    const totalSeconds = Math.floor(diff / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return { days, hours, minutes, seconds, total: totalSeconds };
  }

  /**
   * Verifica se algum alarme deve disparar no momento atual.
   * Executada a cada segundo.
   */
  function startAlarmChecking() {
    setInterval(checkAlarms, 1000);
  }

  /**
   * Verifica todos os alarmes ativos e dispara aqueles cujo horário chegou.
   */
  function checkAlarms() {
    const now = new Date();
    const currentSeconds = now.getSeconds();
    const currentMinutes = now.getMinutes();
    const currentHours = now.getHours();

    state.alarms.forEach(alarm => {
      if (!alarm.enabled) return;

      // Para alarmes recorrentes, verifica se o dia atual está selecionado
      if (alarm.days && alarm.days.length > 0) {
        const today = now.getDay();
        if (!alarm.days.includes(today)) return;
      }

      // Verifica se o horário coincide (ignora segundos para evitar múltiplos disparos)
      if (alarm.hour === currentHours && alarm.minute === currentMinutes && currentSeconds === 0) {
        triggerAlarm(alarm);
      }
    });
  }

  /**
   * Dispara um alarme: reproduz som, mostra notificação e overlay.
   * @param {Object} alarm - Alarme a disparar.
   */
  function triggerAlarm(alarm) {
    // Para alarmes de uma vez, desativa após disparar
    if (!alarm.days || alarm.days.length === 0) {
      alarm.enabled = false;
      saveAlarms();
      renderAlarms();
    }

    // Mostra overlay de alarme disparando
    state.ringingAlarm = alarm;
    elements.ringAlarmTitle.textContent = alarm.title;
    elements.ringOverlay.hidden = false;

    // Reproduz som se não estiver silencioso
    if (!alarm.silent) {
      playAlarmSound(alarm);
    }

    // Envia notificação se permitido
    sendAlarmNotification(alarm.title);

    // Adiciona ao histórico
    addHistoryEntry('triggered', alarm.title);

    // Anuncia
    announce(`Alarme ${alarm.title} disparando!`);

    // Se silencioso, mostra toast indicando modo silencioso
    if (alarm.silent) {
      showToast(`Alarme "${alarm.title}" disparou em modo silencioso.`, 'info');
    }
  }

  /**
   * Para o alarme que está disparando.
   */
  function stopRinging() {
    if (state.ringingAlarm) {
      addHistoryEntry('cancelled', state.ringingAlarm.title);
      showToast(`Alarme "${state.ringingAlarm.title}" parado.`, 'info');
      announce(`Alarme ${state.ringingAlarm.title} parado.`);
    }
    stopAudio();
    state.ringingAlarm = null;
    elements.ringOverlay.hidden = true;
  }

  // ============================================================
  // CONTROLE DE ÁUDIO
  // ============================================================

  /**
   * Reproduz o som de um alarme.
   * @param {Object} alarm - Alarme com soundId.
   */
  function playAlarmSound(alarm) {
    const soundSrc = getSoundSource(alarm.soundId);
    if (!soundSrc) {
      showToast('Som não disponível. Verifique a configuração.', 'warning');
      return;
    }

    try {
      stopAudio();
      state.currentAudio = new Audio(soundSrc);
      state.currentAudio.loop = true; // Alarme toca em loop até ser parado
      state.currentAudio.volume = 1.0;

      const playPromise = state.currentAudio.play();
      if (playPromise !== undefined) {
        playPromise.catch(error => {
          console.warn('Falha ao reproduzir áudio:', error);
          showToast('Reprodução automática bloqueada. Clique em "Parar Alarme" e tente novamente.', 'warning');
        });
      }
    } catch (e) {
      console.error('Erro ao criar áudio:', e);
      showToast('Não foi possível reproduzir o som.', 'error');
    }
  }

  /**
   * Obtém a URL do som com base no ID.
   * @param {string} soundId - 'default', 'uploaded', etc.
   * @returns {string|null} URL do som.
   */
  function getSoundSource(soundId) {
    if (soundId === 'default') {
      return 'assets/som/alarm.mp3';
    }
    if (soundId === 'uploaded') {
      return state.uploadedSoundUrl;
    }
    // Para sons personalizados adicionais, poderia retornar outros caminhos
    return null;
  }

  /**
   * Testa o som selecionado no modal.
   */
  function testAlarmSound() {
    const soundId = elements.alarmSound.value;
    const soundSrc = getSoundSource(soundId);

    if (!soundSrc) {
      if (soundId === 'uploaded') {
        showToast('Nenhum arquivo de som enviado. Envie um arquivo primeiro.', 'warning');
      } else {
        showToast('Som indisponível.', 'error');
      }
      return;
    }

    try {
      stopAudio();
      state.currentAudio = new Audio(soundSrc);
      state.currentAudio.loop = false; // Teste não precisa loop
      state.currentAudio.volume = 0.8;

      const playPromise = state.currentAudio.play();
      if (playPromise !== undefined) {
        playPromise.then(() => {
          elements.btnStopTestSound.disabled = false;
        }).catch(error => {
          console.warn('Falha ao testar som:', error);
          showToast('Não foi possível reproduzir o som. O navegador pode ter bloqueado a reprodução automática.', 'warning');
        });
      }
    } catch (e) {
      console.error('Erro ao testar som:', e);
      showToast('Erro ao reproduzir som.', 'error');
    }
  }

  /**
   * Para o som de teste.
   */
  function stopTestSound() {
    stopAudio();
    elements.btnStopTestSound.disabled = true;
  }

  /**
   * Para qualquer áudio em reprodução.
   */
  function stopAudio() {
    if (state.currentAudio) {
      state.currentAudio.pause();
      state.currentAudio.src = '';
      state.currentAudio = null;
    }
  }

  // ============================================================
  // NOTIFICAÇÕES
  // ============================================================

  /**
   * Atualiza o status da permissão de notificações na interface.
   */
  function updateNotificationStatus() {
    if (!('Notification' in window)) {
      state.notificationPermission = 'unsupported';
      elements.notificationStatus.textContent = 'Status: Notificações não suportadas neste navegador.';
      elements.btnRequestNotification.disabled = true;
      return;
    }

    state.notificationPermission = Notification.permission;
    switch (Notification.permission) {
      case 'granted':
        elements.notificationStatus.textContent = 'Status: Notificações permitidas.';
        elements.btnRequestNotification.disabled = true;
        break;
      case 'denied':
        elements.notificationStatus.textContent = 'Status: Notificações bloqueadas. Para habilitar, acesse as configurações do navegador e permita notificações para este site.';
        elements.btnRequestNotification.disabled = false;
        elements.btnRequestNotification.textContent = 'Tentar novamente';
        break;
      default:
        elements.notificationStatus.textContent = 'Status: Notificações ainda não autorizadas.';
        elements.btnRequestNotification.disabled = false;
        elements.btnRequestNotification.textContent = 'Solicitar permissão';
    }
  }

  /**
   * Solicita permissão para notificações.
   */
  function requestNotificationPermission() {
    if (!('Notification' in window)) {
      showToast('Notificações não suportadas neste navegador.', 'error');
      return;
    }

    Notification.requestPermission().then(permission => {
      state.notificationPermission = permission;
      updateNotificationStatus();
      if (permission === 'granted') {
        showToast('Permissão de notificações concedida!', 'success');
        announce('Permissão de notificações concedida.');
      } else if (permission === 'denied') {
        showToast('Permissão de notificações negada.', 'error');
        announce('Permissão de notificações negada. Habilite nas configurações do navegador.');
      }
    }).catch(err => {
      console.error('Erro ao solicitar permissão:', err);
      showToast('Erro ao solicitar permissão.', 'error');
    });
  }

  /**
   * Envia uma notificação de alarme.
   * @param {string} title - Título do alarme.
   */
  function sendAlarmNotification(title) {
    if (!('Notification' in window) || Notification.permission !== 'granted') {
      return;
    }

    try {
      const notification = new Notification('⏰ Alarme Disparando', {
        body: `Alarme: ${title}`,
        icon: 'assets/img/icon.png', // Pode não existir, não causa erro
        tag: `alarme-${Date.now()}`,
        requireInteraction: true
      });

      notification.onclick = () => {
        window.focus();
        notification.close();
      };

      // Fecha automaticamente após 30 segundos
      setTimeout(() => notification.close(), 30000);
    } catch (e) {
      console.warn('Falha ao enviar notificação:', e);
    }
  }

  // ============================================================
  // CONTAGEM REGRESSIVA DOS ALARMES
  // ============================================================

  /**
   * Inicia as atualizações periódicas das contagens regressivas.
   */
  function startCountdownUpdates() {
    setInterval(updateCountdowns, 1000);
    updateCountdowns();
  }

  /**
   * Atualiza as contagens regressivas exibidas.
   */
  function updateCountdowns() {
    // Atualiza contagens na seção de relógio
    if (elements.alarmCountdowns) {
      const activeAlarms = state.alarms.filter(a => a.enabled);
      if (activeAlarms.length === 0) {
        elements.alarmCountdowns.innerHTML = '<p class="empty-state">Nenhum alarme ativo configurado.</p>';
      } else {
        let html = '';
        activeAlarms.forEach(alarm => {
          const next = getNextOccurrence(alarm);
          let timeStr;
          if (!next) {
            timeStr = 'Sem próxima ocorrência';
          } else {
            const remaining = getTimeRemaining(next);
            if (remaining.total <= 0) {
              timeStr = 'Disparando agora';
            } else {
              const parts = [];
              if (remaining.days > 0) parts.push(`${remaining.days}d`);
              if (remaining.hours > 0 || remaining.days > 0) parts.push(`${remaining.hours}h`);
              if (remaining.minutes > 0 || remaining.hours > 0 || remaining.days > 0) parts.push(`${remaining.minutes}m`);
              parts.push(`${remaining.seconds}s`);
              timeStr = parts.join(' ');
            }
          }
          html += `
            <div class="alarm-countdown-item">
              <span>${escapeHtml(alarm.title)} (${String(alarm.hour).padStart(2, '0')}:${String(alarm.minute).padStart(2, '0')})</span>
              <span class="alarm-countdown-time">${timeStr}</span>
            </div>
          `;
        });
        elements.alarmCountdowns.innerHTML = html;
      }
    }

    // Atualiza contagens na lista de alarmes
    const countdownElements = document.querySelectorAll('[data-countdown-id]');
    countdownElements.forEach(el => {
      const alarmId = el.dataset.countdownId;
      const alarm = state.alarms.find(a => a.id === alarmId);
      if (!alarm || !alarm.enabled) return;

      const next = getNextOccurrence(alarm);
      if (!next) {
        el.textContent = 'Sem próxima ocorrência';
        return;
      }

      const remaining = getTimeRemaining(next);
      if (remaining.total <= 0) {
        el.textContent = 'Disparando agora';
      } else {
        const parts = [];
        if (remaining.days > 0) parts.push(`${remaining.days}d`);
        if (remaining.hours > 0 || remaining.days > 0) parts.push(`${remaining.hours}h`);
        if (remaining.minutes > 0 || remaining.hours > 0 || remaining.days > 0) parts.push(`${remaining.minutes}m`);
        parts.push(`${remaining.seconds}s`);
        el.textContent = `Dispara em ${parts.join(' ')}`;
      }
    });
  }

  // ============================================================
  // HISTÓRICO
  // ============================================================

  /**
   * Adiciona uma entrada ao histórico.
   * @param {string} type - Tipo da ação ('created', 'edited', etc).
   * @param {string} title - Título do alarme relacionado.
   */
  function addHistoryEntry(type, title) {
    const entry = {
      id: generateId(),
      type,
      title,
      timestamp: Date.now()
    };
    state.history.unshift(entry); // Mais recente primeiro
    // Limita histórico a 200 entradas
    if (state.history.length > 200) {
      state.history = state.history.slice(0, 200);
    }
    saveHistory();
    renderHistory();
  }

  /**
   * Renderiza o histórico na interface.
   */
  function renderHistory() {
    if (!elements.historyList) return;

    if (state.history.length === 0) {
      elements.historyList.innerHTML = '<p class="empty-state">Histórico vazio. Nenhuma ação registrada.</p>';
      return;
    }

    let html = '';
    state.history.forEach(entry => {
      const date = new Date(entry.timestamp);
      const dateStr = date.toLocaleString('pt-BR');
      const typeLabel = getHistoryTypeLabel(entry.type);
      const typeClass = entry.type;
      html += `
        <div class="history-item">
          <span class="history-type ${typeClass}">${typeLabel}</span>
          <span class="history-title">${escapeHtml(entry.title)}</span>
          <span class="history-date">${dateStr}</span>
        </div>
      `;
    });

    elements.historyList.innerHTML = html;
  }

  /**
   * Retorna o rótulo legível para um tipo de histórico.
   * @param {string} type - Tipo da entrada.
   * @returns {string} Rótulo.
   */
  function getHistoryTypeLabel(type) {
    const labels = {
      created: 'Criado',
      edited: 'Editado',
      deleted: 'Excluído',
      triggered: 'Disparado',
      cancelled: 'Cancelado'
    };
    return labels[type] || type;
  }

  /**
   * Limpa o histórico.
   */
  function clearHistory() {
    if (!confirm('Deseja limpar todo o histórico?')) return;
    state.history = [];
    saveHistory();
    renderHistory();
    showToast('Histórico limpo.', 'success');
    announce('Histórico limpo.');
  }

  // ============================================================
  // CRONÔMETRO
  // ============================================================

  /**
   * Inicia ou retoma o cronômetro.
   */
  function startStopwatch() {
    if (state.stopwatch.running) return;

    state.stopwatch.running = true;
    state.stopwatch.startTime = Date.now();
    state.stopwatch.timerId = setInterval(updateStopwatchDisplay, 10); // Atualiza a cada 10ms

    updateStopwatchButtons();
    showToast('Cronômetro iniciado.', 'info');
    announce('Cronômetro iniciado.');
  }

  /**
   * Pausa o cronômetro.
   */
  function pauseStopwatch() {
    if (!state.stopwatch.running) return;

    state.stopwatch.running = false;
    state.stopwatch.accumulated += Date.now() - state.stopwatch.startTime;
    clearInterval(state.stopwatch.timerId);
    state.stopwatch.timerId = null;

    updateStopwatchButtons();
    showToast('Cronômetro pausado.', 'info');
    announce('Cronômetro pausado.');
  }

  /**
   * Zera o cronômetro.
   */
  function resetStopwatch() {
    pauseStopwatch();
    state.stopwatch.accumulated = 0;
    state.stopwatch.startTime = 0;
    updateStopwatchDisplay();
    updateStopwatchButtons();
    showToast('Cronômetro zerado.', 'info');
    announce('Cronômetro zerado.');
  }

  /**
   * Atualiza a exibição do cronômetro.
   * Usa o tempo acumulado e o tempo desde o início para precisão.
   */
  function updateStopwatchDisplay() {
    let elapsed = state.stopwatch.accumulated;
    if (state.stopwatch.running) {
      elapsed += Date.now() - state.stopwatch.startTime;
    }

    const centiseconds = Math.floor(elapsed / 10) % 100;
    const totalSeconds = Math.floor(elapsed / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    elements.stopwatchDisplay.textContent =
      `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(centiseconds).padStart(2, '0')}`;
  }

  /**
   * Atualiza o estado dos botões do cronômetro.
   */
  function updateStopwatchButtons() {
    elements.btnStopwatchStart.disabled = state.stopwatch.running;
    elements.btnStopwatchPause.disabled = !state.stopwatch.running;
    elements.btnStopwatchReset.disabled = state.stopwatch.running && state.stopwatch.accumulated === 0 && state.stopwatch.startTime === 0;
  }

  // ============================================================
  // TEMPORIZADOR
  // ============================================================

  /**
   * Inicia ou retoma o temporizador.
   */
  function startTimer() {
    if (state.timer.running) return;

    // Se não há tempo restante, obtém dos inputs
    if (state.timer.remaining <= 0) {
      const hours = parseInt(elements.timerHours.value) || 0;
      const minutes = parseInt(elements.timerMinutes.value) || 0;
      const seconds = parseInt(elements.timerSeconds.value) || 0;

      if (hours === 0 && minutes === 0 && seconds === 0) {
        showToast('Defina um tempo para o temporizador.', 'error');
        return;
      }

      state.timer.totalDuration = (hours * 3600 + minutes * 60 + seconds) * 1000;
      state.timer.remaining = state.timer.totalDuration;
      state.timer.silent = elements.timerSilent.checked;
    }

    state.timer.running = true;
    state.timer.endTime = Date.now() + state.timer.remaining;
    state.timer.timerId = setInterval(updateTimerDisplay, 100); // Atualiza a cada 100ms

    updateTimerButtons();
    showToast('Temporizador iniciado.', 'info');
    announce('Temporizador iniciado.');
  }

  /**
   * Pausa o temporizador.
   */
  function pauseTimer() {
    if (!state.timer.running) return;

    state.timer.running = false;
    state.timer.remaining = Math.max(0, state.timer.endTime - Date.now());
    clearInterval(state.timer.timerId);
    state.timer.timerId = null;

    updateTimerButtons();
    showToast('Temporizador pausado.', 'info');
    announce('Temporizador pausado.');
  }

  /**
   * Zera o temporizador (mantém os valores dos inputs).
   */
  function resetTimer() {
    pauseTimer();
    state.timer.remaining = 0;
    state.timer.totalDuration = 0;
    state.timer.endTime = 0;
    updateTimerDisplay();
    updateTimerButtons();
    showToast('Temporizador zerado.', 'info');
    announce('Temporizador zerado.');
  }

  /**
   * Cancela o temporizador e limpa os inputs.
   */
  function cancelTimer() {
    pauseTimer();
    state.timer.remaining = 0;
    state.timer.totalDuration = 0;
    state.timer.endTime = 0;
    elements.timerHours.value = 0;
    elements.timerMinutes.value = 0;
    elements.timerSeconds.value = 0;
    updateTimerDisplay();
    updateTimerButtons();
    showToast('Temporizador cancelado.', 'info');
    announce('Temporizador cancelado.');
  }

  /**
   * Atualiza a exibição do temporizador.
   */
  function updateTimerDisplay() {
    if (state.timer.running) {
      state.timer.remaining = Math.max(0, state.timer.endTime - Date.now());
    }

    const totalSeconds = Math.floor(state.timer.remaining / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    elements.timerDisplay.textContent =
      `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

    // Verifica se o tempo acabou
    if (state.timer.running && state.timer.remaining <= 0) {
      handleTimerComplete();
    }
  }

  /**
   * Manipula a finalização do temporizador.
   */
  function handleTimerComplete() {
    pauseTimer();
    state.timer.remaining = 0;
    updateTimerDisplay();

    // Alerta visual
    elements.timerDisplay.classList.add('timer-complete');
    setTimeout(() => elements.timerDisplay.classList.remove('timer-complete'), 3000);

    // Som se não estiver silencioso
    if (!state.timer.silent) {
      try {
        const audio = new Audio('assets/som/alarm.mp3');
        audio.loop = false;
        audio.play().catch(e => console.warn('Falha ao reproduzir som do temporizador:', e));
      } catch (e) {
        console.warn('Erro ao reproduzir som do temporizador:', e);
      }
    }

    // Notificação
    if (!state.timer.silent && 'Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification('⏳ Temporizador Finalizado', {
          body: 'O tempo definido terminou!',
          requireInteraction: true
        });
      } catch (e) {
        console.warn('Falha ao enviar notificação do temporizador:', e);
      }
    }

    // Registra no histórico
    addHistoryEntry('triggered', 'Temporizador');

    showToast('Temporizador finalizado!', 'success');
    announce('Temporizador finalizado.');
  }

  /**
   * Atualiza o estado dos botões do temporizador.
   */
  function updateTimerButtons() {
    elements.btnTimerStart.disabled = state.timer.running;
    elements.btnTimerPause.disabled = !state.timer.running;
  }

  // ============================================================
  // TEMA
  // ============================================================

  /**
   * Aplica o tema visual.
   * @param {string} theme - 'light', 'dark' ou 'system'.
   */
  function applyTheme(theme) {
    if (theme === 'system') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      document.documentElement.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
    } else {
      document.documentElement.setAttribute('data-theme', theme);
    }

    // Atualiza o select de configuração
    if (elements.configTheme) {
      elements.configTheme.value = theme;
    }
  }

  /**
   * Listener para mudanças no tema do sistema.
   */
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (state.theme === 'system') {
      applyTheme('system');
    }
  });

  // ============================================================
  // UTILITÁRIOS
  // ============================================================

  /**
   * Gera um ID único.
   * @returns {string} ID aleatório.
   */
  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
  }

  /**
   * Escapa caracteres HTML para prevenir injeção.
   * @param {string} str - String a escapar.
   * @returns {string} String escapada.
   */
  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  /**
   * Exibe uma mensagem toast temporária.
   * @param {string} message - Mensagem a exibir.
   * @param {string} type - Tipo ('success', 'error', 'info', 'warning').
   */
  function showToast(message, type = 'info') {
    if (!elements.toastContainer) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    toast.setAttribute('role', 'alert');
    elements.toastContainer.appendChild(toast);

    // Remove após 4 segundos
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(100%)';
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  }

  /**
   * Anuncia uma mensagem para leitores de tela.
   * @param {string} message - Mensagem a anunciar.
   */
  function announce(message) {
    if (elements.liveRegion) {
      elements.liveRegion.textContent = '';
      setTimeout(() => {
        elements.liveRegion.textContent = message;
      }, 50);
    }
  }

  // ============================================================
  // MANIPULAÇÃO DE LIMITAÇÕES DO NAVEGADOR
  // ============================================================

  /**
   * Verifica suporte a localStorage.
   * @returns {boolean} True se suportado.
   */
  function isLocalStorageSupported() {
    try {
      const test = '__test__';
      localStorage.setItem(test, test);
      localStorage.removeItem(test);
      return true;
    } catch (e) {
      return false;
    }
  }

  // Aviso se localStorage não estiver disponível
  if (!isLocalStorageSupported()) {
    console.warn('localStorage não está disponível. Os dados não serão persistidos.');
    document.addEventListener('DOMContentLoaded', () => {
      showToast('Armazenamento local indisponível. Os dados não serão salvos.', 'warning');
    });
  }

  // Aviso sobre limitações de alarmes web
  console.info(
    'Importante: Alarmes em aplicações web podem não funcionar quando o navegador ou dispositivo estiver completamente desligado. ' +
    'Mantenha o aplicativo aberto para garantir o disparo dos alarmes.'
  );

  // ============================================================
  // EXPOSIÇÃO PÚBLICA (apenas para debug, se necessário)
  // ============================================================
  window.AlarmeWebApp = {
    state,
    getNextOccurrence,
    formatTime,
    triggerAlarm
  };
})();
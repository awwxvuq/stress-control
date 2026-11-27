;(function () {
    'use strict';

    const Utils = {
        sanitize(str) {
            if (typeof str !== 'string') return '';
            const div = document.createElement('div');
            div.textContent = str;
            return div.innerHTML;
        },
        storage: {
            get(key, fallback = null) {
                try {
                    const raw = localStorage.getItem(key);
                    return raw ? JSON.parse(raw) : fallback;
                } catch (e) { return fallback; }
            },
            set(key, value) {
                try { localStorage.setItem(key, JSON.stringify(value)); return true; }
                catch (e) { return false; }
            }
        }
    };

    const MobileMenu = {
        init() {
            const toggle = document.querySelector('[data-nav-toggle]');
            const list = document.querySelector('[data-nav-list]');
            if (!toggle || !list) return;

            document.addEventListener('click', (e) => {
                if (e.target.closest('[data-nav-toggle]')) {
                    const isOpen = list.classList.toggle('open');
                    toggle.classList.toggle('open', isOpen);
                    toggle.setAttribute('aria-expanded', String(isOpen));
                }
                if (e.target.closest('.nav__link')) {
                    list.classList.remove('open');
                    toggle.classList.remove('open');
                    toggle.setAttribute('aria-expanded', 'false');
                }
            });
        }
    };

    const ScrollAnimations = {
        init() {
            const elements = document.querySelectorAll('.fade-in-up');
            if (!('IntersectionObserver' in window)) {
                elements.forEach(el => el.classList.add('visible'));
                return;
            }
            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('visible');
                        observer.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.15, rootMargin: '0px 0px -50px 0px' });
            elements.forEach(el => observer.observe(el));
        }
    };

    const Quiz = {
        questions: [
            { q: 'Как часто ты чувствуешь напряжение без явной причины?', options: [{ text: 'Почти никогда', score: 0 }, { text: 'Иногда', score: 1 }, { text: 'Часто', score: 2 }, { text: 'Постоянно', score: 3 }] },
            { q: 'Как ты спишь в последние 2 недели?', options: [{ text: 'Отлично, высыпаюсь', score: 0 }, { text: 'Бывает, засыпаю с трудом', score: 1 }, { text: 'Часто просыпаюсь ночью', score: 2 }, { text: 'Почти не сплю', score: 3 }] },
            { q: 'Легко ли ты раздражаешься по мелочам?', options: [{ text: 'Редко', score: 0 }, { text: 'Иногда', score: 1 }, { text: 'Часто', score: 2 }, { text: 'Почти всегда', score: 3 }] },
            { q: 'Есть ли у тебя время на отдых и хобби?', options: [{ text: 'Да, регулярно', score: 0 }, { text: 'Иногда находится', score: 1 }, { text: 'Редко', score: 2 }, { text: 'Совсем нет', score: 3 }] },
            { q: 'Как часто ты чувствуешь усталость после сна?', options: [{ text: 'Никогда', score: 0 }, { text: 'Редко', score: 1 }, { text: 'Часто', score: 2 }, { text: 'Почти каждый день', score: 3 }] },
            { q: 'Трудно ли тебе сосредоточиться?', options: [{ text: 'Нет, всё ок', score: 0 }, { text: 'Иногда', score: 1 }, { text: 'Часто', score: 2 }, { text: 'Очень сложно', score: 3 }] },
            { q: 'Как часто ты чувствуешь тревогу о будущем?', options: [{ text: 'Редко', score: 0 }, { text: 'Иногда', score: 1 }, { text: 'Часто', score: 2 }, { text: 'Постоянно', score: 3 }] },
            { q: 'Чувствуешь ли ты физическое напряжение (головная боль, зажатые плечи, боль в спине)?', options: [{ text: 'Нет, тело в порядке', score: 0 }, { text: 'Иногда бывает', score: 1 }, { text: 'Часто ощущаю', score: 2 }, { text: 'Почти каждый день', score: 3 }] },
            { q: 'Как изменился твой аппетит в последние недели?', options: [{ text: 'Всё как обычно', score: 0 }, { text: 'Чуть больше или меньше', score: 1 }, { text: 'Заметно изменился', score: 2 }, { text: 'Почти не ем или переедаю', score: 3 }] },
            { q: 'Тянет ли тебя к изоляции — побыть одному, ни с кем не общаться?', options: [{ text: 'Нет, мне комфортно с людьми', score: 0 }, { text: 'Иногда хочется уединиться', score: 1 }, { text: 'Часто избегаю общения', score: 2 }, { text: 'Почти ни с кем не контактирую', score: 3 }] }
        ],
        recommendations: {
            low: { level: 'Низкий уровень стресса', text: 'Ты отлично справляешься. Продолжай поддерживать баланс.', tips: ['Регулярные физические нагрузки', 'Режим сна 7–9 часов', 'Осознанность 5 минут в день'] },
            medium: { level: 'Умеренный уровень стресса', text: 'Стресс присутствует, но управляем. Пора взять паузу.', tips: ['Техника дыхания 4-7-8', '30 минут в день только для себя', 'Ограничь соцсети за 2 часа до сна', 'Поговори с близким'] },
            high: { level: 'Высокий уровень стресса', text: 'Твой организм подаёт сигналы. Важно действовать.', tips: ['Дыхательные практики 2 раза в день', 'Веди дневник настроения', 'Сократи кофеин и сахар', 'Рассмотри консультацию психолога'] }
        },
        currentIndex: 0,
        totalScore: 0,
        selectedOption: null,
        answers: [],

        init() {
            this.contentEl = document.querySelector('[data-quiz-content]');
            this.resultEl = document.querySelector('[data-quiz-result]');
            this.progressBar = document.querySelector('[data-quiz-progress]');
            if (!this.contentEl) return;
            this.renderQuestion();
            document.querySelector('[data-quiz]').addEventListener('click', (e) => {
                const option = e.target.closest('.quiz__option');
                if (option) { this.selectOption(option); return; }
                if (e.target.closest('[data-quiz-next]')) this.next();
                if (e.target.closest('[data-quiz-prev]')) this.prev();
                if (e.target.closest('[data-quiz-restart]')) this.restart();
            });
        },

        renderQuestion() {
            const q = this.questions[this.currentIndex];
            this.selectedOption = this.answers[this.currentIndex] ?? null;
            this.progressBar.style.width = `${(this.currentIndex / this.questions.length) * 100}%`;
            this.contentEl.innerHTML = `
                <p class="quiz__counter">Вопрос ${this.currentIndex + 1} из ${this.questions.length}</p>
                <h3 class="quiz__question">${Utils.sanitize(q.q)}</h3>
                <div class="quiz__options">
                    ${q.options.map((opt, i) => `<button type="button" class="quiz__option${this.selectedOption === i ? ' selected' : ''}" data-index="${i}">${Utils.sanitize(opt.text)}</button>`).join('')}
                </div>
                <div class="quiz__nav">
                    <button type="button" class="btn btn--ghost" data-quiz-prev ${this.currentIndex === 0 ? 'disabled' : ''}>Назад</button>
                    <button type="button" class="btn btn--primary" data-quiz-next ${this.selectedOption === null ? 'disabled' : ''}>Далее</button>
                </div>`;
        },

        selectOption(optionEl) {
            this.contentEl.querySelectorAll('.quiz__option').forEach(o => o.classList.remove('selected'));
            optionEl.classList.add('selected');
            this.selectedOption = parseInt(optionEl.dataset.index, 10);
            this.contentEl.querySelector('[data-quiz-next]').disabled = false;
        },

        next() {
            if (this.selectedOption === null) return;
            this.answers[this.currentIndex] = this.selectedOption;
            this.currentIndex++;
            if (this.currentIndex < this.questions.length) {
                this.renderQuestion();
            } else {
                this.calculateScore();
                this.showResult();
            }
        },

        prev() {
            if (this.currentIndex === 0) return;
            this.currentIndex--;
            this.renderQuestion();
        },

        calculateScore() {
            this.totalScore = 0;
            this.answers.forEach((ans, i) => {
                if (ans !== null && this.questions[i].options[ans]) {
                    this.totalScore += this.questions[i].options[ans].score;
                }
            });
        },

        showResult() {
            this.contentEl.hidden = true;
            this.resultEl.hidden = false;
            this.progressBar.style.width = '100%';
            let result;
            if (this.totalScore <= 10) result = this.recommendations.low;
            else if (this.totalScore <= 20) result = this.recommendations.medium;
            else result = this.recommendations.high;
            this.resultEl.innerHTML = `
                <h3 class="quiz__level">${Utils.sanitize(result.level)}</h3>
                <div class="quiz__score">${this.totalScore} / ${this.questions.length * 3}</div>
                <p>${Utils.sanitize(result.text)}</p>
                <div class="quiz__recommendations">
                    <h4>Персональные рекомендации:</h4>
                    <ul>${result.tips.map(t => `<li>${Utils.sanitize(t)}</li>`).join('')}</ul>
                </div>
                <button type="button" class="btn btn--primary" data-quiz-restart style="margin-top:1.5rem;">Пройти ещё раз</button>`;
        },

        restart() {
            this.currentIndex = 0;
            this.totalScore = 0;
            this.selectedOption = null;
            this.answers = [];
            this.contentEl.hidden = false;
            this.resultEl.hidden = true;
            this.renderQuestion();
        }
    };

    const Breathing = {
        phases: [
            { name: 'Вдох', duration: 4, phase: 'inhale' },
            { name: 'Задержка', duration: 7, phase: 'hold' },
            { name: 'Выдох', duration: 8, phase: 'exhale' }
        ],
        currentPhaseIndex: 0,
        timer: null,
        secondsLeft: 0,
        isRunning: false,

        init() {
            this.circle = document.querySelector('[data-breathing-circle]');
            this.phaseEl = document.querySelector('[data-breathing-phase]');
            this.timerEl = document.querySelector('[data-breathing-timer]');
            this.startBtn = document.querySelector('[data-breathing-start]');
            this.stopBtn = document.querySelector('[data-breathing-stop]');
            if (!this.circle) return;
            this.startBtn.addEventListener('click', () => this.start());
            this.stopBtn.addEventListener('click', () => this.stop());
        },

        start() {
            if (this.isRunning) return;
            this.isRunning = true;
            this.startBtn.disabled = true;
            this.stopBtn.disabled = false;
            this.currentPhaseIndex = 0;
            this.runPhase();
        },

        stop() {
            this.isRunning = false;
            clearInterval(this.timer);
            this.startBtn.disabled = false;
            this.stopBtn.disabled = true;
            this.circle.removeAttribute('data-phase');
            this.phaseEl.textContent = 'Готов?';
            this.timerEl.textContent = '';
        },

        runPhase() {
            if (!this.isRunning) return;
            const phase = this.phases[this.currentPhaseIndex];
            this.secondsLeft = phase.duration;
            this.circle.setAttribute('data-phase', phase.phase);
            this.phaseEl.textContent = phase.name;
            this.timerEl.textContent = this.secondsLeft;
            this.timer = setInterval(() => {
                this.secondsLeft--;
                this.timerEl.textContent = this.secondsLeft;
                if (this.secondsLeft <= 0) {
                    clearInterval(this.timer);
                    this.currentPhaseIndex = (this.currentPhaseIndex + 1) % this.phases.length;
                    this.runPhase();
                }
            }, 1000);
        }
    };

    const Diary = {
        STORAGE_KEY: 'stress_diary_data',
        selectedDate: null,
        selectedMood: null,
        data: {},

        init() {
            this.calendarEl = document.querySelector('[data-diary-calendar]');
            this.dateInput = document.querySelector('[data-diary-date]');
            this.noteInput = document.querySelector('[data-diary-note]');
            this.counterEl = document.querySelector('[data-diary-counter]');
            this.statusEl = document.querySelector('[data-diary-status]');
            this.form = document.querySelector('[data-diary-form]');
            if (!this.calendarEl) return;
            this.data = Utils.storage.get(this.STORAGE_KEY, {});
            this.renderCalendar();
            this.bindEvents();
        },

        bindEvents() {
            this.calendarEl.addEventListener('click', (e) => {
                const day = e.target.closest('.diary__day:not(.empty)');
                if (day) this.selectDay(day.dataset.day);
            });
            this.form.addEventListener('click', (e) => {
                const mood = e.target.closest('.mood-text');
                if (mood) {
                    this.form.querySelectorAll('.mood-text').forEach(m => m.classList.remove('selected'));
                    mood.classList.add('selected');
                    this.selectedMood = parseInt(mood.dataset.mood, 10);
                }
            });
            this.noteInput.addEventListener('input', () => {
                this.counterEl.textContent = this.noteInput.value.length;
            });
            this.form.addEventListener('submit', (e) => { e.preventDefault(); this.save(); });
            const clearBtn = document.querySelector('[data-diary-clear]');
            if (clearBtn) clearBtn.addEventListener('click', () => this.clearDay());
        },

        renderCalendar() {
            const now = new Date();
            const year = now.getFullYear(), month = now.getMonth();
            const firstDay = new Date(year, month, 1).getDay();
            const daysInMonth = new Date(year, month + 1, 0).getDate();
            const monthNames = ['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
            const weekdays = ['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
            const startOffset = firstDay === 0 ? 6 : firstDay - 1;
            let html = `<div class="diary__month-header">${monthNames[month]} ${year}</div>`;
            weekdays.forEach(w => { html += `<div class="diary__weekday">${w}</div>`; });
            for (let i = 0; i < startOffset; i++) html += `<div class="diary__day empty"></div>`;
            for (let d = 1; d <= daysInMonth; d++) {
                const key = `${year}-${String(month + 1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
                const hasMood = this.data[key] && this.data[key].mood;
                const today = d === now.getDate() ? ' diary__day--today' : '';
                html += `<div class="diary__day${hasMood ? ' has-mood' : ''}${today}" data-day="${key}">${d}</div>`;
            }
            this.calendarEl.innerHTML = html;
        },

        selectDay(key) {
            this.calendarEl.querySelectorAll('.diary__day').forEach(d => d.classList.remove('selected'));
            const dayEl = this.calendarEl.querySelector(`[data-day="${key}"]`);
            if (dayEl) dayEl.classList.add('selected');
            this.selectedDate = key;
            this.dateInput.value = key;
            const entry = this.data[key] || {};
            this.selectedMood = entry.mood || null;
            this.noteInput.value = entry.note || '';
            this.counterEl.textContent = this.noteInput.value.length;
            this.form.querySelectorAll('.mood-text').forEach(m => {
                m.classList.toggle('selected', parseInt(m.dataset.mood, 10) === this.selectedMood);
            });
        },

        save() {
            if (!this.selectedDate) { this.showStatus('⚠️ Сначала выбери дату', 'error'); return; }
            if (!this.selectedMood) { this.showStatus('⚠️ Выбери настроение', 'error'); return; }
            const sanitizedNote = Utils.sanitize(this.noteInput.value.trim());
            this.data[this.selectedDate] = { mood: this.selectedMood, note: sanitizedNote, updatedAt: new Date().toISOString() };
            if (Utils.storage.set(this.STORAGE_KEY, this.data)) {
                this.renderCalendar();
                const dayEl = this.calendarEl.querySelector(`[data-day="${this.selectedDate}"]`);
                if (dayEl) dayEl.classList.add('selected');
                this.showStatus('✓ Сохранено', 'success');
            } else {
                this.showStatus('Ошибка сохранения', 'error');
            }
        },

        clearDay() {
            if (!this.selectedDate) return;
            delete this.data[this.selectedDate];
            Utils.storage.set(this.STORAGE_KEY, this.data);
            this.selectedMood = null;
            this.noteInput.value = '';
            this.counterEl.textContent = '0';
            this.form.querySelectorAll('.mood-text').forEach(m => m.classList.remove('selected'));
            this.renderCalendar();
            this.showStatus('День очищен', 'success');
        },

        showStatus(msg, type) {
            this.statusEl.textContent = msg;
            this.statusEl.style.color = type === 'error' ? '#C97B7B' : '#536878';
            setTimeout(() => { this.statusEl.textContent = ''; }, 3000);
        }
    };

    const GalleryModal = {
        descriptions: {
            'Утренний туман': 'Туманное утро в лесу — одно из самых успокаивающих природных явлений. Исследования показывают, что вид на природу снижает уровень кортизола на 15% уже через 10 минут наблюдения.',
            'Лавандовое поле': 'Лаванда издавна используется для снятия тревоги и улучшения сна. Аромат лаванды активирует парасимпатическую нервную систему, помогая телу расслабиться.',
            'Тихая вода': 'Вода символизирует поток и отпускание. Японская практика «суйдзан» — медитация у воды — помогает очистить разум от навязчивых мыслей.',
            'Лесные лучи': 'Shinrin-yoku — японская практика «лесных ванн». 20 минут в лесу снижают уровень стресса, нормализуют давление и укрепляют иммунитет.'
        },

        init() {
            const modal = document.getElementById('gallery-modal');
            if (!modal) return;

            const modalImg = modal.querySelector('.gallery-modal__img');
            const modalTitle = modal.querySelector('.gallery-modal__title');
            const modalDesc = modal.querySelector('.gallery-modal__desc');

            document.querySelectorAll('.gallery__item').forEach(item => {
                item.style.cursor = 'zoom-in';
                item.addEventListener('click', () => {
                    const img = item.querySelector('img');
                    const title = item.querySelector('figcaption strong').textContent;
                    const desc = this.descriptions[title] || item.querySelector('figcaption span').textContent;

                    modalImg.src = img.src;
                    modalImg.alt = img.alt;
                    modalTitle.textContent = title;
                    modalDesc.textContent = desc;
                    modal.hidden = false;
                    requestAnimationFrame(() => modal.classList.add('active'));
                    document.body.style.overflow = 'hidden';
                });
            });

            modal.querySelectorAll('[data-modal-close]').forEach(el => {
                el.addEventListener('click', () => this.close(modal));
            });

            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && !modal.hidden) this.close(modal);
            });
        },

        close(modal) {
            modal.classList.remove('active');
            setTimeout(() => {
                modal.hidden = true;
                document.body.style.overflow = '';
            }, 400);
        }
    };

    document.addEventListener('DOMContentLoaded', () => {
        document.body.classList.add('js-ready');
        MobileMenu.init();
        ScrollAnimations.init();
        Quiz.init();
        Breathing.init();
        Diary.init();
        GalleryModal.init();
    });
})();
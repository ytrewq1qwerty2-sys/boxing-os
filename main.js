import '@fontsource/oswald/cyrillic-600.css'
import '@fontsource/oswald/latin-600.css'
import '@fontsource/manrope/cyrillic-600.css'
import '@fontsource/manrope/latin-600.css'
import './style.css'
import {
  createElement,
  House,
  BookOpen,
  Timer,
  UserRound,
  Play,
  ChevronRight,
  ChevronLeft,
  Check,
  Plus,
  SlidersHorizontal,
  Zap,
  Brain,
  Pause,
  Repeat,
  ArrowUpRight,
  CalendarDays,
  Trash2,
  Footprints,
  Shield,
  Target,
  Activity,
  Volume2,
} from 'lucide'
import { stage } from './stage.js'
import { session } from './session.js'
import { moves, workouts, plan } from './model.js'

const root = document.querySelector('main'),
  $ = (s) => root.querySelector(s)
const icon = (i) => createElement(i).outerHTML
const key = 'boxing-os.v1'
const data = {
  profile: {
    level: 0,
    goal: 0,
    energy: 1,
    shift: '',
    bag: false,
    mirror: false,
    voice: true,
  },
  history: [],
  custom: [],
  lessons: [],
  ...JSON.parse(localStorage.getItem(key) || '{}'),
}
const { profile, history: log, custom, lessons } = data
const save = () => {
  try {
    localStorage.setItem(key, JSON.stringify(data))
  } catch {
    alert(
      'Нет места для сохранения. Оставьте приложение открытым и освободите место.',
    )
  }
}
const escape = (s) =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const levels = ['Начальный', 'Средний', 'Продвинутый'],
  goals = ['Техника', 'Выносливость', 'Защита']
const groups = ['Стойка и ноги', 'Удары', 'Защита', 'Комбинации', 'В паре']
const group = (i) => (i < 7 ? 0 : i < 13 ? 1 : i < 17 ? 2 : i < 19 ? 3 : 4)
const digits = (n) => String(n).padStart(2, '0')
const clock = (s) => Math.floor(s / 60) + ':' + digits(s % 60)
const total = (w) => w.rounds.length * (w.work + w.rest) - w.rest
const meta = (w) =>
  w.rounds.length +
  ' ' +
  (w.rounds.length === 1
    ? 'раунд'
    : w.rounds.length < 5
      ? 'раунда'
      : 'раундов') +
  ' · ' +
  clock(total(w)) +
  ' мин'
const date = (d = new Date()) =>
  new Date(d).toLocaleDateString('ru', { day: 'numeric', month: 'long' })
const day = (i = 0) => {
  const d = new Date()
  d.setDate(d.getDate() + i)
  return d
}
let actions = [],
  cleanup,
  tab = 0
function button(label, fn, cls = '', attrs = '') {
  return `<button class="${cls}" data-action="${actions.push(fn) - 1}" ${attrs}>${label}</button>`
}
root.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action]')
  if (b) actions[b.dataset.action](b)
})
const row = (name, sub, fn, mark = ChevronRight, left = '') =>
  button(
    left +
      '<span><span>' +
      name +
      '</span><small>' +
      sub +
      '</small></span>' +
      icon(mark),
    fn,
    'row',
  )
const primary = (text, fn, i = Play) => button(icon(i) + text, fn, 'primary')
const back = (text, fn) => button(icon(ChevronLeft) + text, fn, 'back')
const tags = (list, current, fn) =>
  '<div class="tags">' +
  list
    .map((x, i) => button(x, () => fn(i), i === current ? 'selected' : ''))
    .join('') +
  '</div>'
function render(page, nav = true) {
  cleanup?.()
  cleanup = null
  actions = []
  root.innerHTML =
    page() +
    (nav
      ? '<nav>' +
        ['Главная', 'Школа', 'Тренировки', 'Профиль']
          .map((x, i) =>
            button(
              icon([House, BookOpen, Timer, UserRound][i]) + x,
              () => go(i),
              tab === i ? 'active' : '',
            ),
          )
          .join('') +
        '</nav>'
      : '')
  window.scrollTo(0, 0)
}
function go(i) {
  tab = i
  ;[home, school, catalog, account][i]()
}
if (profile.energyDay !== day().toDateString()) profile.energy = 1
const nextLesson = () => moves.findIndex((_, i) => !lessons.includes(i))
function home() {
  const { workout: w, reason } = plan(profile, log),
    next = nextLesson()
  render(
    () => `<header><strong><i></i>BOXING <em>OS</em></strong>${button(icon(CalendarDays) + date(), schedule, 'date')}</header>
 <article class="hero"><div id="hero"></div><div class="copy">
 <label>${w ? 'Тренировка дня' : 'План на сегодня'}</label><h1 class="${w?.name.length > 12 ? 'long' : ''}">${w ? w.name : 'Отдых'}</h1>
 <small>${w ? meta(w) : reason}</small></div>
 ${primary(w ? 'Начать тренировку' : 'План на неделю', () => (w ? start(w, home) : schedule()), w ? Play : CalendarDays)}</article>
 <div class="line"><h2>Быстрый старт</h2>${button('Все ' + icon(ChevronRight), () => go(2), 'more')}</div>
 <div class="quick">${[
   ['Раунды', Timer, () => builder(home)],
   ['Реакция', Zap, reaction],
   ['Тактика', Brain, () => quiz()],
 ]
   .map(([n, i, fn]) => button(icon(i) + n, fn))
   .join('')}</div>
 <h2>Школа бокса</h2>
 ${row(
   next < 0 ? 'Повторить техники' : moves[next].name,
   next < 0
     ? 'Все уроки пройдены'
     : 'Урок ' + digits(next + 1) + ' / ' + moves.length,
   () => {
     tab = 1
     next < 0 ? school() : player(next)
   },
   ArrowUpRight,
   '<b class="tile">' +
     icon([Footprints, Target, Shield, Activity, UserRound][group(next)]) +
     '</b>',
 )}
 <progress max="21" value="${lessons.length}"></progress>
 ${row('Мой план', reason, schedule, ChevronRight, icon(SlidersHorizontal))}`,
  )
  const a = stage($('#hero'), 16, { hero: true })
  a.speed(0.42)
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) a.pause(true)
  cleanup = () => a.destroy()
}
function schedule() {
  render(
    () =>
      back('Главная', () => go(0)) +
      '<h1>Мой план</h1><p>Как сегодня с силами?</p>' +
      tags(['Мало', 'Нормально', 'Отлично'], profile.energy, (i) => {
        profile.energyDay = day().toDateString()
        profile.energy = i
        save()
        schedule()
      }) +
      Array.from({ length: 7 }, (_, i) => {
        const d = day(i),
          { workout: w, reason } = plan(
            { ...profile, energy: i ? 1 : profile.energy },
            log,
            d,
          )
        return (
          '<section><label>' +
          (i ? date(d) : 'Сегодня') +
          '</label>' +
          (w
            ? row(w.name, reason + ' · ' + clock(total(w)), () =>
                detail(w, schedule),
              )
            : '<p>' + reason + '</p>') +
          '</section>'
        )
      }).join('') +
      '<p>Прогноз пересчитывается после каждой тренировки. Самочувствие учитывается на сегодня.</p>' +
      button('Настроить профиль', () => settings(schedule), 'secondary'),
  )
}
function school(filter = -1) {
  render(
    () =>
      '<h1>Школа бокса</h1>' +
      tags(['Курс', 'Библиотека'], filter < 0 ? 0 : 1, (i) => school(i - 1)) +
      (filter < 0
        ? `<p>Пройдено ${lessons.length} из 21 · От основ до парной работы</p><progress max="21" value="${lessons.length}"></progress>`
        : tags(groups, filter, school)) +
      groups
        .map((name, g) =>
          filter >= 0 && filter !== g
            ? ''
            : '<h2>' +
              name +
              '</h2>' +
              moves
                .map((m, i) =>
                  group(i) !== g
                    ? ''
                    : row(
                        m.name,
                        lessons.includes(i) ? 'Пройдено' : 'Разбор в 3D',
                        () => player(i, filter),
                        lessons.includes(i) ? Check : Play,
                        '<em>' + digits(i + 1) + '</em>',
                      ),
                )
                .join(''),
        )
        .join('') +
      '<p>По материалам <a href="https://www.englandboxing.org/wp-content/uploads/2026/02/EB_Boxing-Coaching-Handbook-Part-1_09_02_26.pdf#page=66">England Boxing</a>. Демонстрации условные, без проверки тренером. Работайте без контакта.</p>',
  )
}
function player(i, filter = -1) {
  const m = moves[i]
  let api,
    paused = false,
    mirror = profile.mirror,
    speed = 1
  render(
    () =>
      back('Школа бокса', () => school(filter)) +
      '<h1>' +
      m.name +
      '</h1>' +
      '<div class="viewer"><div class="frame-note"></div></div><div class="tools">' +
      button(
        icon(Pause),
        (b) => {
          paused = !paused
          api.pause(paused)
          $('.frame-note').textContent = ''
          b.innerHTML = icon(paused ? Play : Pause)
        },
        'toggle',
        'aria-label="Пауза или пуск"',
      ) +
      button(
        icon(Repeat),
        () => {
          $('.frame-note').textContent = ''
          api.seek(0)
          api.pause((paused = false))
          $('.toggle').innerHTML = icon(Pause)
        },
        '',
        'aria-label="Повторить"',
      ) +
      button('1×', (b) => {
        speed = speed === 1 ? 0.5 : speed === 0.5 ? 0.25 : 1
        api.speed(speed)
        b.textContent = speed + '×'
      }) +
      button(mirror ? 'Правой вперёд' : 'Левой вперёд', (b) => {
        api.mirror((mirror = !mirror))
        b.textContent = mirror ? 'Правой вперёд' : 'Левой вперёд'
      }) +
      '</div>' +
      tags(['Обзор', 'Сбоку', 'Обратно', 'Сверху'], 0, (j) => {
        api.view(j)
        root
          .querySelectorAll('.tags button')
          .forEach((b, k) => b.classList.toggle('selected', k === j))
      }) +
      '<p>' +
      (i > 18 ? 'Повторяйте за спортсменом в салатовых перчатках. ' : '') +
      m.tip +
      '</p><h2>По шагам</h2>' +
      m.steps
        .map((s, k) =>
          button(
            '<em>' + digits(k + 1) + '</em>' + s,
            (b) => {
              api.pause((paused = true))
              $('.toggle').innerHTML = icon(Play)
              api.seek(
                (i === 18
                  ? [0.14, 0.47, 0.81, 0.99]
                  : i === 17 || i === 20
                    ? [0, 0.21, 0.71, 0.99]
                    : i > 0 && i < 5
                      ? [0, 0.1, 0.25, 0.5]
                      : i === 15
                        ? [0.19, 0.4, 0.61, 0.8]
                        : [0, 0.21, 0.43, 0.98])[k],
              )
              $('.step.active')?.classList.remove('active')
              b.classList.add('active')
              $('.frame-note').textContent = s
              $('.viewer').scrollIntoView({ block: 'center' })
            },
            'step',
          ),
        )
        .join('') +
      primary('Повторять 1 минуту', () =>
        start(
          { name: m.name, work: 60, rest: 0, rounds: [i] },
          () => player(i, filter),
          mirror,
        ),
      ) +
      button(
        lessons.includes(i) ? 'К следующему уроку' : 'Завершить урок',
        () => {
          if (!lessons.includes(i)) lessons.push(i)
          save()
          i === 20 ? school() : player(i + 1, filter)
        },
        'secondary',
      ),
  )
  api = stage($('.viewer'), i, { mirror })
  cleanup = () => api.destroy()
}
function catalog(filter = 0) {
  render(
    () =>
      '<h1>Тренировки</h1>' +
      primary('Собрать тренировку', () => builder(catalog), Plus) +
      tags(['Все', ...levels, 'Мои'], filter, catalog) +
      (filter === 4 && !custom.length
        ? '<p>Соберите и сохраните первую тренировку.</p>'
        : '') +
      [...custom, ...workouts]
        .map((w) =>
          filter && (custom.includes(w) ? filter !== 4 : filter !== w.level + 1)
            ? ''
            : row(
                escape(w.name),
                meta(w) +
                  ' · ' +
                  (custom.includes(w) ? 'Моя' : levels[w.level]),
                () => detail(w, () => catalog(filter)),
                ChevronRight,
                icon(w.bag ? Target : Activity),
              ),
        )
        .join(''),
  )
}
function detail(w, from) {
  render(
    () =>
      back('Назад', from) +
      '<h1>' +
      escape(w.name) +
      '</h1><label>' +
      meta(w) +
      '</label><p>' +
      escape(w.desc || 'Ваша последовательность') +
      '</p>' +
      primary('Начать', () => start(w, from)) +
      '<h2>Раунды</h2><p>Работа ' +
      clock(w.work) +
      ' · Отдых ' +
      clock(w.rest) +
      '</p>' +
      w.rounds
        .map(
          (id, i) =>
            '<div class="step"><em>' +
            digits(i + 1) +
            '</em>' +
            moves[id].name +
            '</div>',
        )
        .join('') +
      (custom.includes(w)
        ? button(
            icon(Trash2) + 'Удалить',
            () => {
              if (confirm('Удалить тренировку?')) {
                custom.splice(custom.indexOf(w), 1)
                save()
                from()
              }
            },
            'secondary',
          )
        : ''),
  )
}
function builder(from) {
  const draft = { name: 'Мои раунды', work: 60, rest: 30, rounds: [7] }
  function update() {
    $('.secondary').disabled = draft.rounds.length >= 30
    $('.rounds').innerHTML = draft.rounds
      .map(
        (id, i) =>
          `<div class="line"><em>${digits(i + 1)}</em><select aria-label="Раунд ${i + 1}">${moves.map((m, j) => '<option ' + (id === j ? 'selected' : '') + '>' + m.name + '</option>').join('')}</select>${button(
            icon(Trash2),
            () => {
              draft.rounds.splice(i, 1)
              update()
            },
            '',
            'aria-label="Удалить раунд" ' +
              (draft.rounds.length === 1 ? 'disabled' : ''),
          )}</div>`,
      )
      .join('')
    root
      .querySelectorAll('.rounds select')
      .forEach(
        (s, i) => (s.onchange = () => (draft.rounds[i] = s.selectedIndex)),
      )
  }
  function submit(store) {
    if (!$('form').reportValidity()) return
    draft.name = $('input').value.trim() || 'Мои раунды'
    draft.work = +$('#work').value
    draft.rest = +$('#rest').value
    if (store) {
      custom.unshift(draft)
      save()
      tab = 2
      catalog(4)
    } else start(draft, from)
  }
  render(
    () =>
      back('Назад', from) +
      `<h1>Конструктор</h1><form><label>Название<input maxlength="36" value="Мои раунды"></label><div class="line"><label>Раунд, сек<input type="number" inputmode="numeric" id="work" min="10" max="600" required value="60"></label><label>Отдых, сек<input type="number" inputmode="numeric" id="rest" min="0" max="300" required value="30"></label></div></form><h2>Порядок раундов</h2><div class="rounds"></div>` +
      button(
        icon(Plus) + 'Добавить раунд',
        (b) => {
          draft.rounds.push(draft.rounds.at(-1))
          update()
        },
        'secondary',
      ) +
      primary('Начать', () => submit(false)) +
      button('Сохранить в «Мои»', () => submit(true), 'secondary'),
  )
  update()
}
function start(w, from, mirror = profile.mirror) {
  render(() => '', false)
  cleanup = session(root, w, { ...profile, mirror }, from, (result) => {
    log.unshift(result)
    save()
    go(3)
  })
}
function settings(from) {
  const fields = {
    level: ['Опыт', levels],
    goal: ['Цель', goals],
    bag: ['Инвентарь', ['Без груши', 'Есть груша']],
    mirror: ['Стойка', ['Левой вперёд', 'Правой вперёд']],
    voice: ['Голос тренера', ['Выкл', 'Русский']],
  }
  render(
    () =>
      back('Назад', from) +
      '<h1>Настройки</h1>' +
      Object.entries(fields)
        .map(
          ([k, [title, list]]) =>
            '<label>' +
            title +
            '<select id="' +
            k +
            '">' +
            list
              .map(
                (x, i) =>
                  '<option ' +
                  (+profile[k] === i ? 'selected' : '') +
                  '>' +
                  x +
                  '</option>',
              )
              .join('') +
            '</select></label>',
        )
        .join('') +
      '<label>Дата любой смены 24/48<input type="date" value="' +
      profile.shift +
      '"></label><p>Оставьте дату пустой для обычного графика. После суточной смены план даст короткие раунды.</p>' +
      primary(
        'Сохранить',
        () => {
          for (const k in fields) {
            const n = $('#' + k).selectedIndex
            profile[k] = typeof profile[k] === 'boolean' ? !!n : n
          }
          profile.shift = $('input').value
          save()
          from()
        },
        Check,
      ),
  )
}
function account() {
  const seconds = log.reduce((a, b) => a + b.seconds, 0),
    xp = lessons.length * 10 + Math.floor(seconds / 6)
  const achievements = [
    ['Первый гонг', log.length > 0],
    ['Пять уроков', lessons.length >= 5],
    ['Час в ринге', seconds >= 3600],
    ['Выпускник', lessons.length === 21],
  ]
  render(
    () =>
      '<div class="line"><h1>Профиль</h1>' +
      button(
        icon(SlidersHorizontal),
        () => settings(account),
        '',
        'aria-label="Настройки"',
      ) +
      '</div>' +
      row(
        levels[profile.level] + ' · ' + goals[profile.goal],
        profile.shift ? 'Смены 24/48' : 'Настроить план и стойку',
        () => settings(account),
      ) +
      '<section><label>Уровень ' +
      (1 + Math.floor(xp / 100)) +
      ' · ' +
      xp +
      ' XP</label><progress value="' +
      (xp % 100) +
      '" max="100"></progress><h2>' +
      log.length +
      ' занятий · ' +
      clock(seconds) +
      ' мин</h2><small>10 XP за урок и за каждую минуту занятия</small></section>' +
      '<h2>Дерево навыков</h2><div class="tree">' +
      groups
        .map((n, g) => {
          const count = lessons.filter((i) => group(i) === g).length,
            max = moves.filter((_, i) => group(i) === g).length
          return row(
            n,
            count + ' / ' + max,
            () => {
              tab = 1
              school(g)
            },
            count === max ? Check : ChevronRight,
          )
        })
        .join('') +
      '</div>' +
      '<h2>Достижения</h2>' +
      achievements
        .map(
          ([n, x]) =>
            '<div class="step ' +
            (x ? 'active' : '') +
            '">' +
            icon(x ? Check : Target) +
            n +
            '</div>',
        )
        .join('') +
      '<h2>История</h2>' +
      (log.length
        ? log
            .map(
              (h) =>
                '<section>' +
                escape(h.name) +
                '<small>' +
                date(h.date) +
                ' · ' +
                clock(h.seconds) +
                ' · ' +
                ['Легко', 'В меру', 'Тяжело'][h.effort] +
                '</small></section>',
            )
            .join('')
        : '<p>Здесь появятся завершённые тренировки.</p>') +
      '<p>Данные хранятся на этом устройстве. Очистка данных сайта удалит прогресс.</p>',
  )
}
function reaction() {
  let timer,
    signal,
    results = []
  render(
    () =>
      back('Главная', home) +
      '<h1>Реакция</h1><p>Коснитесь поля, как только оно станет салатовым. Пять попыток.</p>' +
      button(
        'Начать',
        (b) => {
          if (signal) {
            results.push(Math.round(performance.now() - signal))
            signal = 0
            b.classList.remove('lit')
            $('output').textContent = results.join(' · ') + ' мс'
            if (results.length === 5) {
              b.textContent =
                'Среднее ' +
                Math.round(results.reduce((x, y) => x + y) / 5) +
                ' мс · Ещё раз'
              results = []
              return
            }
          } else if (timer) {
            clearTimeout(timer)
            timer = null
            b.textContent = 'Рано! Повторить'
            return
          }
          b.textContent = 'Ждите · ' + (results.length + 1) + ' / 5'
          timer = setTimeout(
            () => {
              timer = null
              b.classList.add('lit')
              b.textContent = 'Сейчас!'
              signal = performance.now()
            },
            900 + Math.random() * 2400,
          )
        },
        'pad',
      ) +
      '<output></output>',
  )
  cleanup = () => clearTimeout(timer)
}
const questions = [
  [
    'Партнёр отходит. До цели не дотянуться.',
    ['Сделать короткий шаг в стойке', 'Потянуться за рукой'],
    0,
    'Сокращайте дистанцию ногами, чтобы сохранить равновесие.',
  ],
  [
    'После двойки вы остались на линии атаки.',
    ['Опустить руки для отдыха', 'Вернуть руки и уйти под углом'],
    1,
    'При смене угла сохраняйте защиту и смотрите на партнёра.',
  ],
  [
    'В конце раунда ноги начинают скрещиваться.',
    ['Ускорить серию', 'Снизить темп и восстановить стойку'],
    1,
    'Устойчивая опора важнее числа повторов.',
  ],
  [
    'Партнёр реагирует на каждое движение плеча.',
    ['Показать финт и оценить реакцию', 'Повторять одну серию без пауз'],
    0,
    'Финт помогает увидеть реакцию, сохраняя дистанцию.',
  ],
]
function quiz(i = 0, score = 0) {
  const [q, answers, correct, tip] = questions[i]
  render(
    () =>
      back('Главная', home) +
      '<h1>Тактика</h1><label>Сценарий ' +
      (i + 1) +
      ' / 4</label><h2>' +
      q +
      '</h2>' +
      answers
        .map((a, j) =>
          button(
            a,
            (b) => {
              root
                .querySelectorAll('.answer')
                .forEach((x) => (x.disabled = true))
              b.classList.add('active')
              score += Number(j === correct)
              $('output').innerHTML =
                '<p>' +
                (j === correct ? 'Верно. ' : 'Попробуйте другой подход. ') +
                tip +
                '</p>' +
                primary(
                  i === 3 ? 'Итог ' + score + ' / 4 · На главную' : 'Дальше',
                  () => (i === 3 ? home() : quiz(i + 1, score)),
                  ChevronRight,
                )
            },
            'secondary answer',
          ),
        )
        .join('') +
      '<output></output>',
  )
}
home()
if (import.meta.env.PROD && 'serviceWorker' in navigator)
  navigator.serviceWorker.register('./sw.js')

import {
  createElement,
  X,
  Volume2,
  VolumeX,
  Pause,
  Play,
  CircleCheck,
} from 'lucide'
import { moves } from './model.js'
import { stage } from './stage.js'
import './session.css'

const clock = (seconds) =>
  [Math.floor(seconds / 60), seconds % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':')

export function session(root, workout, profile, onExit, onDone) {
  const { name, rounds, work, rest } = workout
  const synth = window.speechSynthesis
  let voice = profile.voice !== false && !!synth
  let round = 0,
    phase = 'prep',
    duration = 5,
    remaining = duration
  let speed = 1,
    elapsed = 0,
    last = performance.now()
  let coach,
    currentId,
    lock,
    frame,
    lastSecond,
    paused = false,
    closed = false
  root.innerHTML = `<section class="session">
    <div class="session-head">
      <button data-exit aria-label="Выйти из тренировки"></button>
      <b data-name></b><button data-voice></button>
    </div>
    <div class="session-track">${'<i></i>'.repeat(rounds.length)}</div>
    <div data-status role="status"></div>
    <div data-clock role="timer"></div>
    <div class="session-view">
      <div data-coach></div>
      <button data-speed aria-label="Изменить скорость показа">1×</button>
    </div>
    <div class="session-instruction">
      <div data-title></div>
      <div data-tip></div>
    </div>
    <div data-actions>
      <button data-pause></button>
      <button data-skip hidden>Пропустить отдых</button>
      <button data-discard hidden>Выйти без сохранения</button>
    </div>
  </section>`
  const el = (key) => root.querySelector('[data-' + key + ']')
  const track = root.querySelectorAll('.session-track i')
  el('name').textContent = name
  el('exit').append(createElement(X))
  el('voice').hidden = !synth

  function speak(text) {
    if (!voice) return
    synth.cancel()
    const command = new SpeechSynthesisUtterance(text)
    command.lang = 'ru-RU'
    command.rate = 1
    synth.speak(command)
  }

  function showVoice() {
    el('voice').replaceChildren(createElement(voice ? Volume2 : VolumeX))
    el('voice').setAttribute(
      'aria-label',
      voice ? 'Отключить голос' : 'Включить голос',
    )
  }

  async function wake() {
    if (!navigator.wakeLock) return
    try {
      const current = await navigator.wakeLock.request('screen')
      if (closed || paused || lock) await current.release()
      else lock = current
    } catch {
      /* iOS may deny the lock in low power mode. */
    }
  }

  function stop() {
    cancelAnimationFrame(frame)
    synth?.cancel()
    lock?.release()
    lock = null
  }

  function cleanup() {
    closed = true
    stop()
    coach?.destroy()
    document.removeEventListener('visibilitychange', visibility)
  }

  function finish() {
    cleanup()
    speak('Тренировка завершена')
    const seconds = Math.round(elapsed)
    root.innerHTML = `<section class="session session-result">
      <div data-success></div><div data-status>Тренировка завершена</div>
      <div data-clock>${clock(seconds)}</div>
      <div data-title></div>
      <div data-tip>Раундов выполнено · ${rounds.length}</div>
      <h2>Как далась тренировка?</h2>
      <div data-effort></div>
      <div data-tip>Выбери нагрузку, чтобы сохранить результат и скорректировать план.</div>
    </section>`
    el('success').append(createElement(CircleCheck))
    el('title').textContent = name
    for (const [effort, label] of ['Легко', 'В меру', 'Тяжело'].entries()) {
      const button = document.createElement('button')
      button.textContent = label
      button.onclick = () =>
        onDone({ name, date: Date.now(), seconds, effort, rounds: [...rounds] })
      el('effort').append(button)
    }
  }

  function move() {
    return moves[rounds[round]]
  }

  function controls() {
    const label = {
      prep: 'Подготовка',
      work: 'Повторяй за тренером',
      rest: 'Отдых',
    }[phase]
    el('status').textContent =
      `${paused ? 'Пауза' : label} · ${round + 1} / ${rounds.length}`
    el('pause').replaceChildren(
      createElement(paused ? Play : Pause),
      paused ? 'Продолжить' : 'Пауза',
    )
    el('skip').hidden = phase !== 'rest' || paused
    el('discard').hidden = !paused
  }

  function showPhase() {
    const { name, tip } = move()
    if (rounds[round] !== currentId) {
      currentId = rounds[round]
      coach?.destroy()
      coach = stage(el('coach'), currentId, { mirror: profile.mirror })
      coach.speed(speed)
    } else coach.seek(0)
    controls()
    el('title').textContent = phase === 'rest' ? 'Далее · ' + name : name
    el('tip').textContent =
      phase === 'rest'
        ? 'Восстанови дыхание и посмотри следующее движение.'
        : tip
    speak(
      phase === 'prep'
        ? 'Приготовься. ' + name
        : phase === 'rest'
          ? 'Отдых. Далее ' + name
          : `Раунд ${round + 1}. ${name}.`,
    )
    lastSecond = null
  }

  function advance() {
    if (phase === 'work') {
      track[round].style.setProperty('--fill', '100%')
      if (++round === rounds.length) return finish()
      phase = rest ? 'rest' : 'work'
    } else phase = 'work'
    duration = phase === 'rest' ? rest : work
    remaining += duration
    showPhase()
  }

  function tick() {
    const now = performance.now()
    const delta = Math.max(0, (now - last) / 1000)
    last = now
    elapsed += phase === 'prep' ? Math.max(0, delta - remaining) : delta
    remaining -= delta
    while (remaining <= 0 && !closed) advance()
    if (closed) return
    const second = Math.ceil(remaining)
    if (second !== lastSecond) {
      el('clock').textContent = clock(second)
      if (phase === 'work' && second === duration - 6 && second > 12)
        speak(move().tip)
      if (second <= 3 && duration > 4) speak(String(second))
      lastSecond = second
    }
    if (phase === 'work')
      track[round].style.setProperty(
        '--fill',
        100 * (1 - remaining / duration) + '%',
      )
    frame = requestAnimationFrame(tick)
  }

  function toggle() {
    paused = !paused
    coach.pause(paused)
    controls()
    if (paused) stop()
    else {
      last = performance.now()
      wake()
      speak(phase === 'rest' ? 'Отдых' : move().name)
      tick()
    }
  }

  function visibility() {
    if (document.hidden && !paused) toggle()
  }

  el('speed').onclick = () => {
    speed = speed === 1 ? 0.5 : speed === 0.5 ? 0.75 : 1
    coach.speed(speed)
    el('speed').textContent = String(speed).replace('.', ',') + '×'
  }
  el('voice').onclick = () => {
    voice = !voice
    showVoice()
    if (voice) speak(phase === 'rest' ? 'Отдых' : move().name)
    else synth.cancel()
  }
  el('pause').onclick = toggle
  el('exit').onclick = () => {
    if (!paused) toggle()
    el('discard').focus()
  }
  el('discard').onclick = () => {
    cleanup()
    onExit()
  }
  el('skip').onclick = () => {
    remaining = 0
    last = performance.now()
    advance()
  }
  document.addEventListener('visibilitychange', visibility)
  showVoice()
  showPhase()
  wake()
  last = performance.now()
  tick()
  return cleanup
}

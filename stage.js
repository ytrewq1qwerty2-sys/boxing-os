import * as T from 'three'
const v = (...a) => new T.Vector3(...a),
  up = v(0, 1, 0)
const clamp = (x) => Math.min(1, Math.max(0, x))
const ease = (x) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(x))
const pulse = (t) => ease(t / 0.42) * ease((1 - t) / 0.52)
const white = 0xe6e9f1,
  dark = 0x20232b,
  lime = 0xd2ff38
function joint(a, b, pole, len) {
  const axis = b.clone().sub(a),
    half = axis.length() / 2
  axis.normalize()
  return a
    .clone()
    .lerp(b, 0.5)
    .addScaledVector(
      pole.addScaledVector(axis, -pole.dot(axis)).normalize(),
      Math.sqrt(Math.max(0, len * len - half * half)),
    )
}
function athlete(scene, color) {
  const root = new T.Group()
  scene.add(root)
  function mesh(geo, c) {
    const m = new T.Mesh(
      geo,
      new T.MeshStandardMaterial({
        color: c,
        roughness: 0.48,
        flatShading: true,
      }),
    )
    root.add(m)
    return m
  }
  function shape(c, x, y, z) {
    const m = mesh(new T.SphereGeometry(1, 16, 12), c)
    m.scale.set(x, y, z)
    return (pos, yaw = 0, pitch = 0) => {
      m.position.copy(pos)
      m.rotation.set(pitch, yaw, 0, 'YXZ')
    }
  }
  function bone(c, r, s = r) {
    const m = mesh(new T.CylinderGeometry(s, r, 1, 16), c)
    return (a, b) => {
      m.position.copy(a).lerp(b, 0.5)
      m.scale.y = a.distanceTo(b)
      m.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize())
    }
  }
  const body = mesh(
    new T.LatheGeometry(
      [
        [0.155, 0],
        [0.145, 0.13],
        [0.179, 0.26],
        [0.218, 0.42],
        [0.211, 0.49],
        [0.09, 0.55],
        [0, 0.57],
      ].map((a) => new T.Vector2(...a)),
      18,
    ),
    dark,
  )
  body.scale.z = 0.72
  const head = shape(white, 0.102, 0.136, 0.112),
    jaw = shape(white, 0.085, 0.081, 0.09),
    hair = shape(dark, 0.108, 0.088, 0.117),
    neck = bone(white, 0.072),
    nose = shape(white, 0.023, 0.035, 0.028)
  const belt = mesh(new T.CylinderGeometry(0.166, 0.17, 0.066, 24), color)
  belt.scale.z = 0.79
  const shorts = shape(dark, 0.198, 0.15, 0.142)
  const legs = [1, -1].map((s) => {
    const thigh = bone(white, 0.09, 0.062),
      short = bone(dark, 0.11, 0.102),
      shin = bone(white, 0.061, 0.038),
      boot = bone(dark, 0.052, 0.045),
      sole = shape(color, 0.063, 0.029, 0.151),
      shoe = shape(dark, 0.061, 0.057, 0.145),
      knee = shape(white, 0.063, 0.065, 0.066)
    const shoulder = shape(white, 0.088, 0.093, 0.092),
      arm = bone(white, 0.079, 0.053),
      elbow = shape(white, 0.054, 0.056, 0.055),
      fore = bone(white, 0.056, 0.039),
      cuff = bone(dark, 0.058, 0.068),
      glove = shape(color, 0.088, 0.106, 0.1),
      thumb = shape(color, 0.043, 0.062, 0.047)
    return (hip, top, face, yaw, id, p, t, turn) => {
      const foot = step(s, id, t),
        hipSide = hip
          .clone()
          .add(v(s * 0.093, 0, s * 0.044).applyAxisAngle(up, turn))
      const twist = turn * (turn * s < 0 ? 1 : 0.1)
      foot.y += s < 0 ? 0.028 : 0.003
      const angle = (s > 0 ? 0.09 : -0.67) + twist
      const k = joint(
        hipSide,
        foot,
        v(s * 0.46, 0, 1).applyAxisAngle(up, twist),
        0.472,
      )
      thigh(hipSide, k)
      short(hipSide.clone().add(v(0, 0.064, 0)), hipSide.clone().lerp(k, 0.61))
      knee(k)
      shin(k, foot)
      boot(foot, foot.clone().lerp(k, 0.32))

      const toe = foot
        .clone()
        .add(v(Math.sin(angle) * 0.05, -0.017, Math.cos(angle) * 0.05))
      shoe(toe, angle, s < 0 ? 0.22 : 0)
      sole(toe.add(v(0, -0.038, 0)), angle, s < 0 ? 0.22 : 0)
      const hit = id >= 7 && id <= 12 && id % 2 === (s > 0 ? 1 : 0) ? p : 0
      const hook = id === 9 || id === 10,
        upper = id === 11 || id === 12
      const a = top
        .clone()
        .add(v(s * 0.21, hit * 0.049, 0).applyAxisAngle(up, yaw))
      const b = face.clone().add(v(s * 0.132, -0.068, s > 0 ? 0.232 : 0.134))
      if (id === 16) b.lerp(face.clone().add(v(s * 0.095, 0.025, 0.17)), p)
      if (hook) {
        b.lerp(a.clone().add(v(-s * 0.23, 0.08, 0.428)), hit)
        b.x += s * 0.19 * Math.sin(Math.PI * hit)
      } else if (upper) {
        b.lerp(a.clone().add(v(-s * 0.113, 0.19, 0.425)), hit)
        b.y -= 0.184 * Math.sin(Math.PI * hit)
      } else b.lerp(a.clone().add(v(-s * 0.105, 0.087, 0.665)), hit)
      const e = joint(
        a,
        b,
        v(s * (0.24 + (hook ? hit : 0)), -1 + (hook ? hit : 0), 0.18),
        0.345,
      )
      shoulder(a)
      arm(a, e)
      elbow(e)
      fore(e, b)
      cuff(e.clone().lerp(b, 0.57), e.clone().lerp(b, 0.81))
      glove(b, 0, upper ? 0 : hit * 1.5)
      thumb(b.clone().add(v(-s * 0.065, -0.042, -0.015)))
    }
  })
  return (id, t, offset, rotation, mirror, topView) => {
    const p = pulse(t)
    const sign = id % 2 ? -1 : 1,
      punch = id >= 7 && id <= 12
    const turn = punch ? sign * p * (id === 7 ? 0.2 : id % 2 ? 0.54 : 0.83) : 0
    const slip =
      id === 13 ? p : id === 14 ? -p : id === 15 ? Math.sin(2 * Math.PI * t) : 0
    const yaw =
      -0.56 + (punch ? sign * p * (id % 2 ? 0.65 : 1.26) : 0.38 * slip)
    const hip = step(1, id, t).lerp(step(-1, id, t), 0.5)
    hip.y =
      0.934 +
      0.011 * Math.sin(2 * Math.PI * t) -
      (id === 15 ? 0.198 * p : Math.abs(slip) * 0.05)
    if (id === 11 || id === 12) hip.y -= 0.065 * Math.sin(Math.PI * p)
    hip.x += 0.048 * slip
    const top = hip
      .clone()
      .add(v(0.115 * slip, 0.466, 0.055 + (punch ? 0.058 * p : 0)))
    body.position.copy(hip)
    body.rotation.set(0.13, yaw, -slip * 0.22, 'YXZ')
    belt.position.copy(hip)
    shorts(hip.clone().add(v(0, -0.075, 0)), turn)
    const face = top.clone().add(v(slip * 0.046, 0.186, 0.078))
    neck(top, face)
    head(face, 0, 0.24)
    hair(face.clone().add(v(0, 0.072, -0.018)), 0, 0.24)
    jaw(face.clone().add(v(0, -0.065, 0.022)))
    nose(face.clone().add(v(0, -0.027, 0.104)))
    legs.forEach((f) => f(hip, top, face, yaw, id, p, t, turn))
    const angle = id === 6 ? 0.82 * p : 0
    root.rotation.y = rotation + (mirror ? -angle : angle)
    root.scale.x = mirror ? -1 : 1
    const pivot = v(0.185 * root.scale.x, 0, 0.246)
    root.position
      .copy(pivot)
      .sub(pivot.clone().applyAxisAngle(up, root.rotation.y - rotation))
    root.position.z += offset
    root.children.forEach((m) => (m.visible = !topView || m.position.y < 0.13))
  }
}
function step(s, id, t) {
  const foot = v(s * 0.185, 0.08, s * 0.246)
  if (id < 1 || id > 5) return foot
  const dir = id % 2 ? 1 : -1
  const phase = 2 * Math.min(t, 1 - t)
  const progress =
    id === 5 ? ease(phase) : ease(phase * 2 - (dir === s ? 0 : 1))
  foot[id === 3 || id === 4 ? 'x' : 'z'] += dir * progress * 0.235
  foot.y += 0.023 * Math.sin(progress * Math.PI)
  return foot
}
let renderer
export function stage(el, index, options = {}) {
  renderer ??= new T.WebGLRenderer({ alpha: true, antialias: true })
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 25)
  const pair = index >= 19
  const actor = athlete(scene, lime),
    partner = pair ? athlete(scene, 0xff6047) : null
  let { mirror = false, view = 0, hero = false } = options
  const paths = new T.Group()
  for (const s of [-1, 1]) {
    const points = Array.from({ length: 31 }, (_, i) => {
      const t = i / 60,
        a = step(s, index, t),
        pivot = v(0.185, 0, 0.246)
      if (index === 6)
        a.sub(pivot)
          .applyAxisAngle(up, 0.82 * pulse(t))
          .add(pivot)
      a.y = 0.001
      return a
    })
    paths.add(
      new T.Line(
        new T.BufferGeometry().setFromPoints(points),
        new T.LineBasicMaterial({ color: lime }),
      ),
    )
    const delta = points.at(-1).clone().sub(points.at(-2))
    if (delta.length() > 0.00001 && index !== 6)
      paths.add(
        new T.ArrowHelper(
          delta.normalize(),
          points[0],
          0.25,
          lime,
          0.064,
          0.06,
        ),
      )
  }
  scene.add(paths)
  scene.add(new T.HemisphereLight(0xffffff, 0x737890, 1.35))
  for (const [x, y, z, i] of [
    [3, 5, 3, 2],
    [-2, 3, -3, 4],
  ]) {
    const light = new T.DirectionalLight(0xffffff, i)
    light.position.set(x, y, z)
    scene.add(light)
  }
  const grid = new T.GridHelper(4, 16, 0x54585d, 0x303337)
  grid.material.transparent = true
  grid.material.opacity = 0.52
  if (!hero) scene.add(grid)
  el.append(renderer.domElement)
  let time = 0,
    last = 0,
    paused = false,
    speed = 1,
    frame
  function draw() {
    const w = el.clientWidth,
      h = el.clientHeight
    if (!w || !h) return
    if (
      renderer.domElement.clientWidth !== w ||
      renderer.domElement.clientHeight !== h
    ) {
      renderer.setPixelRatio(Math.min(2, devicePixelRatio))
      renderer.setSize(w, h)
    }
    const overhead = view === 3,
      feet = overhead && index <= 6
    camera.up.set(0, overhead ? 0 : 1, overhead ? 1 : 0)
    const size = hero
      ? 0.65
      : feet
        ? 0.88
        : Math.max(1.09, ((pair ? 1.32 : 1) * h) / w)
    camera.left = (-size * w) / h
    camera.right = -camera.left
    camera.top = size
    camera.bottom = -size
    const angle = pair ? [1.32, 1.57, 2.1][view] : [0.57, 1.57, -0.72][view]
    camera.position.set(
      ...(hero
        ? [2.7, 1.9, 3.8]
        : overhead
          ? [0, 5, 0.001]
          : [4 * Math.sin(angle), 2, 4 * Math.cos(angle)]),
    )
    camera.lookAt(
      0,
      hero ? 1.35 : overhead ? 0 : 0.92,
      pair || overhead ? 0 : 0.1,
    )
    camera.updateProjectionMatrix()
    const t = time % 1
    const code = mirror
      ? ({ 3: 4, 4: 3, 13: 14, 14: 13 }[index] ?? index)
      : index
    const seq = { 17: [7, 8], 18: [7, 8, 9], 19: [16], 20: [14, 8] }[code] || [
      code,
    ]
    const phase = t * seq.length
    actor(seq[Math.floor(phase)], phase % 1, pair ? -0.735 : 0, 0, mirror, feet)
    if (pair)
      partner(
        index === 20 && t > 0.5 ? 16 : 7,
        phase % 1,
        0.735,
        Math.PI,
        mirror,
        false,
      )
    paths.visible = feet
    const lateral = index === 3 || index === 4
    paths.scale.set(mirror && !lateral ? -1 : 1, 1, mirror && lateral ? -1 : 1)
    renderer.render(scene, camera)
  }
  const observer = new ResizeObserver(draw)
  observer.observe(el)
  function tick(now) {
    if (!paused) {
      time +=
        (Math.min(70, now - last) * speed) /
        (index === 18 ? 3650 : index >= 17 ? 2850 : 2100)
      draw()
    }
    last = now
    frame = requestAnimationFrame(tick)
  }
  tick(0)
  return {
    view(x) {
      view = x
      draw()
    },
    mirror(x) {
      mirror = x
      draw()
    },
    pause(x) {
      paused = x
    },
    speed(x) {
      speed = x
    },
    seek(x) {
      time = x
      draw()
    },
    destroy() {
      observer.disconnect()
      cancelAnimationFrame(frame)
      scene.traverse((o) => {
        o.geometry?.dispose()
        o.material?.dispose()
      })
      renderer.domElement.remove()
    },
  }
}

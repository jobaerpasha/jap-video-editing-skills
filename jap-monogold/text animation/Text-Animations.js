  /**
 * TextMotion | Motion Studio | standalone JavaScript
 *
 * Load once as a script, or use const TextMotion = require('./Text-Animations.js').
 * Also works with a side-effect import and globalThis.TextMotion.
 * Pass a CanvasRenderingContext2D and elapsed seconds from your own animation clock.
 * Clear the previous frame or repaint your background before drawing each frame.
 * No automatic playback, external libraries, assets, or network requests.
 *
 * Examples (ctx is your 2D drawing context, t is elapsed seconds)
 * TextMotion.draw(ctx, 'Your headline', t, {split:'Word', effect:'Opacity + Position + Blur'});
 * TextMotion.draw(ctx, 'First line\nNext line', t, {split:'Line', sweep:'Three colors'});
 * TextMotion.cue(ctx, 'New release', t, {effect:'Sweep', split:'Character', duration:1.4});
 * TextMotion.cue(ctx, '94.8%', t, {effect:'Count'});
 * TextMotion.scene(ctx, '06/Headline', 'Your own text', t);
 * TextMotion.scene(ctx, '33/Button', 'Get started', t, {track:false});
 * TextMotion.scene(ctx, '33/URL', 'example.com', t);
 *
 * draw() wraps text and combines any subset of Opacity, Position, Scale and Blur.
 * split = Character | Word | Line. direction = Up | Down | Left | Right | Alternating.
 * zoom = Grow | Shrink | Overshoot. sweep = None | Two colors | Three colors.
 * ink is the final color, c1 the leading color, c2 the intermediate color.
 * duration is the available time in seconds. span applies per unit. delay is milliseconds.
 * x and y default to canvas center. width, maxH and size are pixels. align = center | left.
 *
 * cue() draws a single centered line. duration is total reveal time in seconds.
 * scene() uses the original 25 fps timing and a centered 1920 x 1080 design space.
 * Use Object.keys(TextMotion.presets) to list every scene/role pair.
 * Override x, y, size, width, color, effect, split, highlight, accent or track.
 * Use timeScale:0.5 for half speed. Preset start, end and duration are local frames.
 * For scenes 24 and 25 x is the left edge of the two lines.
 * Pass new wording on every call. Scene data contains timing and motion only.
 *
 * stagger(parts, seconds, delaySeconds, mode, direction, spanSeconds) styles existing
 * text fragments. Mode 0..6, direction 0 up, 1 down, 2 left, 3 right, 4 alternating.
 * Blur requires Canvas 2D filter support. Use Word for scripts requiring joined glyphs.
 */
;(function (root) {
  'use strict'
  const clamp = (x) => Math.min(1, Math.max(0, x)),
    sat = clamp
  const rise = (x) => 1 - (1 - clamp(x)) ** 3,
    ease = (x) => 1 - (1 - x) ** 3,
    smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
  const effects = ['Focus', 'Rise', 'Drift', 'Pop', 'Reveal', 'Count', 'Sweep']
  const flags = ['Opacity', 'Position', 'Scale', 'Blur']
  const combinations = Array.from({ length: 15 }, (_, i) =>
    flags.filter((_, j) => (i + 1) & (1 << j)).join(' + '),
  )
  const segmenter =
    typeof Intl !== 'undefined' && Intl.Segmenter
      ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
      : null
  const characters = (text) =>
    segmenter
      ? Array.from(segmenter.segment(text), (v) => v.segment)
      : Array.from(text)
  function mode(value) {
    const i = typeof value === 'number' ? value : effects.indexOf(value)
    if (!Number.isInteger(i) || !effects[i])
      throw new RangeError('Unknown text effect ' + value)
    return i
  }
  function group(c, x, y, z, r, alpha, fn) {
    c.save()
    try {
      c.translate(x, y)
      c.rotate(r)
      c.scale(z, z)
      c.globalAlpha *= clamp(alpha)
      fn()
    } finally {
      c.restore()
    }
  }
  function unitGroup(c, x, y, z, alpha, fn) {
    group(c, x, y, z, 0, alpha, fn)
  }
  function withState(c, fn) {
    c.save()
    try {
      fn()
    } finally {
      c.restore()
    }
  }
  function bounds(c, o) {
    return {
      x: o.x ?? c.canvas.width / 2,
      y: o.y ?? c.canvas.height / 2,
      width: o.width ?? c.canvas.width * 0.9,
      size: o.size ?? Math.min(86, c.canvas.height * 0.16),
    }
  }
  function draw(c, text, seconds, o = {}) {
    const b = bounds(c, o)
    const s = {
      duration: 4.8,
      span: 0.72,
      delay: 44,
      split: 'Character',
      effect: 'Opacity + Position + Blur',
      direction: 'Up',
      zoom: 'Grow',
      sweep: 'Two colors',
      ink: '#FFFFFF',
      c1: '#E32935',
      c2: '#E32935',
      ...o,
    }
    if (!(s.duration > 0 && s.span > 0 && s.delay >= 0))
      throw RangeError('Invalid animation timing')
    withState(c, () =>
      lettering(
        c,
        s,
        String(text),
        b.x,
        b.y,
        b.width,
        b.size,
        seconds - (o.start ?? 0),
        o.align ?? 'center',
        o.maxH ?? c.canvas.height * 0.85,
      ),
    )
  }
  function cue(c, text, seconds, o = {}) {
    const b = bounds(c, o)
    const profile = [
      '',
      '',
      mode(o.effect ?? 'Sweep'),
      o.split === 'Word',
      o.start ?? 0,
      Math.max(0.001, o.duration ?? 1),
    ]
    withState(c, () => {
      c.translate(b.x, b.y)
      CueKit.draw(
        c,
        String(text),
        seconds,
        profile,
        b.size,
        o.color ?? '#FFFFFF',
        b.width,
      )
    })
  }
  // Portable editor. Flow lines first so animated units keep their final positions.
  function lettering(
    c,
    s,
    str,
    x,
    y,
    width,
    size,
    time,
    align = 'left',
    maxH = 340,
  ) {
    if (!str) return
    let lines = [],
      font
    do {
      font = 'bold ' + size + 'px Arial'
      c.font = font
      lines = []
      for (const paragraph of str.split('\n')) {
        let line = ''
        for (const word of paragraph.split(/\s+/)) {
          let test = line ? line + ' ' + word : word
          if (line && c.measureText(test).width > width) {
            lines.push(line)
            line = word
          } else line = test
        }
        lines.push(line)
      }
      if (lines.length * size * 1.09 <= maxH) break
      size -= 2
    } while (size > 9)
    const tokens = []
    lines.forEach((l, i) => {
      const units =
        s.split === 'Line'
          ? [l]
          : s.split === 'Word'
            ? l.split(/(\s+)/)
            : characters(l)
      const lengths = units.map((ch) => c.measureText(ch).width),
        w = lengths.reduce((a, b) => a + b, 0),
        fit = Math.min(1, width / (w || 1))
      let offset = align === 'center' ? (-w * fit) / 2 : 0
      units.forEach((ch, j) => {
        if (ch.trim())
          tokens.push({
            ch,
            w: lengths[j],
            x: x + offset + (lengths[j] * fit) / 2,
            y: y + (i - (lines.length - 1) / 2) * size * 1.08,
            fit,
          })
        offset += lengths[j] * fit
      })
    })
    const span = Math.min(s.span, s.duration * 0.42),
      delay = Math.min(
        s.delay / 1000,
        Math.max(0, s.duration * 0.73 - span) / Math.max(1, tokens.length - 1),
      ),
      fx = s.effect
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    tokens.forEach(({ ch, w, x, y, fit }, i) => {
      const u = clamp((time - i * delay) / span)
      if (!u) return
      const rem = 1 - ease(u),
        pos = fx.includes('Position') ? rem * size * 0.56 : 0,
        dir =
          s.direction === 'Alternating' ? (i % 2 ? 'Up' : 'Down') : s.direction
      let z = fx.includes('Scale')
        ? 1 +
          (s.zoom === 'Shrink' ? 0.32 : -0.32) * rem +
          (s.zoom === 'Overshoot'
            ? 0.105 * Math.sin(u * Math.PI * 1.6) * (1 - u)
            : 0)
        : 1
      unitGroup(
        c,
        x + (dir === 'Left' ? pos : dir === 'Right' ? -pos : 0),
        y + (dir === 'Up' ? pos : dir === 'Down' ? -pos : 0),
        z,
        fx.includes('Opacity') ? 1 - rem : ease(u * 5),
        () => {
          c.scale(fit, 1)
          c.fillStyle = s.ink
          if (s.sweep !== 'None' && u < 1) {
            const feather = Math.max(6, size * 0.34),
              edge = (w + feather * 2) * (u * u * (3 - 2 * u) - 0.5)
            const g = c.createLinearGradient(
              edge - feather,
              0,
              edge + feather,
              0,
            )
            g.addColorStop(0, s.ink)
            if (s.sweep === 'Three colors') g.addColorStop(0.5, s.c2)
            g.addColorStop(1, s.c1)
            c.fillStyle = g
          }
          const blur =
            (fx.includes('Blur') ? Math.min(size * 0.24, 15) : 2) * rem +
            (s.sweep === 'None' ? 0 : 1.8 * Math.sin(Math.PI * u) ** 2)
          if (blur > 0.08) c.filter = 'blur(' + blur + 'px)'
          c.fillText(ch, 0, 0)
        },
      )
    })
  }

  // Moving Scenes. The reveal gradient travels across each measured glyph.
  const CueKit = (() => {
    const clamp = (v) => Math.max(0, Math.min(1, v))

    function draw(
      c,
      txt,
      f,
      profile,
      size = 80,
      color = '#FFFFFF',
      fit = 1710,
    ) {
      let [, _, mode, word, start, length] = profile

      if (f < start || !txt) return

      let a = clamp((f - start) / length)

      if (mode === 5 && /\d/.test(txt))
        txt = txt.replace(/\d+(\.\d+)?/, (v) =>
          (Number(v) * (1 - (1 - a) ** 3)).toFixed(
            (v.split('.')[1] || '').length,
          ),
        )

      let tokens = word ? txt.split(/(\s+)/) : characters(txt)

      c.save()
      c.font = 'bold ' + size + 'px Arial'
      c.textAlign = 'left'
      c.textBaseline = 'middle'

      let widths = tokens.map((v) => c.measureText(v).width),
        w = widths.reduce((x, y) => x + y, 0),
        scale = Math.min(1, fit / (w || 1))
      c.scale(scale, scale)

      let x = -w / 2

      tokens.forEach((token, i) => {
        let p =
            mode === 5
              ? 1
              : clamp((a - (i / Math.max(1, tokens.length - 1)) * 0.63) / 0.37),
          v = (1 - p) ** 3

        if (p && token.trim()) {
          c.save()
          c.globalAlpha *= 1 - v
          c.fillStyle = color

          c.translate(
            x + widths[i] / 2 + (mode === 2 ? 72 * v : 0),
            mode === 1 ? 52 * v : 0,
          )

          if (mode === 3) {
            let z = 1 - 0.42 * v + 0.12 * Math.sin(p * Math.PI)
            c.scale(z, z)
          }

          if (mode === 4 && p < 1) {
            const feather = Math.min(24, size * 0.24),
              edge = -widths[i] / 2 - feather + (widths[i] + 2 * feather) * p

            const mask = c.createLinearGradient(
              edge - feather,
              0,
              edge + feather,
              0,
            )

            mask.addColorStop(0, color)
            mask.addColorStop(1, 'transparent')
            c.fillStyle = mask
          }

          if (p < 1) c.filter = 'blur(' + 1.65 * (1 - p) + 'px)'

          if (mode === 0 && v > 0.002) c.filter = 'blur(' + v * 16 + 'px)'
          if (mode === 6 && p < 1) {
            const t = clamp((p - 0.5) * 2),
              q = t * t * (3 - 2 * t),
              half = widths[i] / 2
            const feather = Math.min(
              size * 0.34,
              Math.max(size * 0.18, widths[i] * 0.42),
            )
            const edge = (2 * q - 1) * (half + feather + size * 0.07)
            const g = c.createLinearGradient(
              edge - feather,
              0,
              edge + feather,
              0,
            )
            g.addColorStop(0, color)
            g.addColorStop(1, '#E32935')
            c.fillStyle = g
            const tr = c.getTransform(),
              pixels = size * Math.hypot(tr.a, tr.b)
            const softness =
              Math.min(2.6, pixels * 0.037) * Math.sin(Math.PI * t) ** 2
            c.filter = 'blur(' + (16 * v + softness) + 'px)'
          }

          c.fillText(token, -widths[i] / 2, 0)
          c.restore()
        }

        x += widths[i]
      })

      c.restore()
    }

    return { draw }
  })()

  // Optional style adapter for existing text nodes.
  function stagger(parts, time, delay, mode, dir, span = 0.76) {
    parts.forEach((a, i) => {
      let u = sat((time - delay * i) / span),
        v = (1 - u) ** 3
      if (mode === 6 && u > 0 && u < 1) {
        const t = sat((u - 0.5) * 2),
          edge = 180 * smooth(t) - 40
        a.style.transform = 'none'
        a.style.opacity = 1 - v
        a.style.backgroundImage =
          'linear-gradient(90deg,currentColor ' +
          (edge - 36) +
          '%,#E32935 ' +
          (edge + 36) +
          '%)'
        a.style.backgroundClip = 'text'
        a.style.webkitTextFillColor = 'transparent'
        a.style.filter =
          'blur(' + (14 * v + 2.1 * Math.sin(Math.PI * t) ** 2) + 'px)'
        return
      }
      if (a.style.backgroundImage) {
        a.style.backgroundImage = ''
        a.style.backgroundClip = ''
        a.style.webkitTextFillColor = ''
      }
      if (mode === 5) v = (1 - u) ** 2 * Math.cos(4 * u)
      let d = dir === 4 ? i % 2 : dir,
        m = mode === 3 ? 0 : 1
      let x = d === 2 ? 46 : d === 3 ? -46 : 0,
        y = d === 0 ? 48 : d === 1 ? -48 : 0
      a.style.transform =
        u === 1
          ? 'none'
          : 'translate3d(' +
            x * v * m +
            'px,' +
            y * v * m +
            'px,0)' +
            (mode === 5 ? ' scale(' + (1 + 0.28 * v) + ')' : '')
      a.style.opacity =
        u === 0 ? 0 : [1, 4].includes(mode) ? smooth(u * 6) : smooth(u * 1.55)
      a.style.filter =
        u === 1 || u === 0
          ? 'none'
          : 'blur(' + Math.abs(v) * ([1, 2].includes(mode) ? 2.3 : 14) + 'px)'
    })
  }

  // Tracked type. The outer envelope moves the whole caption independently of its glyphs.
  function scene(c, key, text, seconds, o = {}) {
    const s = presets[key]
    if (!s) throw new RangeError('Unknown text preset ' + key)
    const f = seconds * 25 * (o.timeScale ?? 1)
    const l = {
      ...s,
      ...o,
      label: String(text),
      effect: mode(o.effect ?? s.effect),
      words: o.split ? o.split === 'Word' : s.words,
    }
    if (f < l.start || f >= l.end || !l.label) return
    const z = Math.min(c.canvas.width / 1920, c.canvas.height / 1080)
    const path = o.track === false ? null : tracks[s.id + '/' + s.path]
    const j = Math.floor(f)
    const [dx, dy, scale, angle] = path
      ? path[Math.min(j, path.length - 1)].map(
          (x, i) => x + ((path[j + 1]?.[i] ?? x) - x) * (f - j),
        )
      : [0, 0, 1, 0]
    withState(c, () => {
      c.translate(
        (c.canvas.width - 1920 * z) / 2,
        (c.canvas.height - 1080 * z) / 2,
      )
      c.scale(z, z)
      group(c, l.x + dx, l.y + dy, scale, angle, 1, () =>
        envelope(c, s, f, l, () => typography(c, s, f, l)),
      )
    })
  }
  function envelope(c, s, f, l, fn) {
    const n = s.id,
      t = f / s.frames
    let dx = 0,
      dy = 0,
      z = 1,
      angle = 0,
      a = 1,
      blur = 0
    if (n === 9 || n === 25) a *= smooth(f / 5)
    if (n === 1 && l.name === 'QA status')
      a = smooth((f - 47) / 11) * (1 - smooth((f - 68) / 13))
    if (n === 2) {
      const zoom = smooth((t - 0.36) / 0.62)
      z *= 1 - 0.51 * zoom
      dx += (1150 - l.x) * zoom * 0.48
      dy += (510 - l.y) * zoom * 0.48
    }
    if (n === 6) {
      const v = smooth((t - 0.75) * 4)
      z = 1 + 0.26 * v
      dy = -52 * v
    }
    if (n === 11) {
      z = 1 - 0.27 * smooth((t - 0.71) / 0.29)
      dx = (960 - l.x) * (1 - z)
    }
    if ([13, 26].includes(n) && ['Score', 'Metric', 'State'].includes(l.name)) {
      const exit = smooth((t - 0.76) / 0.24)
      dx = (960 - l.x) * exit * 0.61
      dy = (540 - l.y) * exit * 0.36
      z = 1 - 0.3 * exit
      a = rise((f + 3) / 9)
      blur = (1 - a) * 10
    }
    if ([15, 16, 17, 18, 22].includes(n)) {
      angle =
        { 15: -0.012, 16: -0.035, 17: 0.048, 18: 0.068, 22: 0 }[n] *
        rise(f / 16)
      z = 1 + (n === 15 ? 0.13 : 0.04) * t
    }
    if ([3, 27, 32].includes(n)) {
      z = 1.08 - 0.1 * t
      a = 1 - smooth((t - 0.62) / 0.4)
      blur = 8 * smooth((t - 0.43) / 0.5)
    }
    if (n === 33) {
      dy = -7 * smooth((f - 5) / 26)
      if (l.name === 'Button') a *= 1 - smooth((f - 32) / 7)
    }
    group(c, dx, dy, z, angle, a, () => {
      if (blur > 0.15) c.filter = 'blur(' + blur + 'px)'
      fn()
    })
  }
  function typography(c, s, f, l) {
    const highlight = l.highlight ?? 'CX'
    const n = +s.id

    let age = f - l.start
    if (
      [4, 33].includes(n) &&
      l.name === 'Product name' &&
      l.effect === 6 &&
      age > l.duration + (n === 4 ? 7 : 0) &&
      highlight &&
      l.label.includes(highlight)
    ) {
      c.font = 'bold ' + l.size + 'px Arial'
      c.textAlign = 'left'
      c.textBaseline = 'middle'
      const w = c.measureText(l.label).width,
        ratio = Math.min(1, l.width / w)
      c.scale(ratio, ratio)
      let x = -w / 2
      for (const token of l.label
        .split(highlight)
        .flatMap((v, i) => (i ? [highlight, v] : [v]))) {
        c.fillStyle = token === highlight ? (l.accent ?? '#E32935') : l.color
        c.fillText(token, x, 0)
        x += c.measureText(token).width
      }
      return
    }
    const head = ['Headline', 'Caption', 'Title', 'Product name'].includes(
      l.name,
    )
    const lead =
      {
        3: 0.3,
        5: 0.32,
        6: 0.08,
        7: 0.47,
        8: 0.96,
        9: 0.72,
        12: 0.27,
        13: 0.34,
        14: 0.3,
        19: 1,
        20: 0.77,
        21: 0.77,
        23: 0.44,
        26: 0.33,
        28: 1,
        29: 1,
        30: 0.52,
        32: 0.24,
        33: 0.56,
      }[n] || 0
    if (head) age += l.duration * lead
    if (n === 4 && head) age -= 7
    const profile = ['', l.label, l.effect, l.words, 0, l.duration]
    if (n === 24 || n === 25) {
      if (n === 25) age += l.duration * 0.63
      const words = l.label.trim().split(/\s+/),
        half = Math.ceil(words.length / 2)
      ;[words.slice(0, half), words.slice(half)].forEach((row, j) => {
        const line = row.join(' ')
        c.font = 'bold ' + l.size + 'px Arial'
        group(
          c,
          Math.min(l.width, c.measureText(line).width) / 2,
          -45 + j * 103,
          1,
          0,
          1,
          () =>
            CueKit.draw(
              c,
              line,
              age - j * 3,
              profile,
              l.size,
              l.color,
              l.width,
            ),
        )
      })
      return
    }
    if (n === 20 && l.name === 'Progress' && l.effect === 5) {
      const value = l.label.replace(/\d+/, (d) =>
        Math.round(+d * (0.87 + 0.13 * rise(age / l.duration))),
      )
      return CueKit.draw(
        c,
        value,
        100,
        ['', '', 1, 1, 0, 1],
        l.size,
        l.color,
        l.width,
      )
    }
    if ([3, 27, 32].includes(n) && l.effect === 0) {
      const chars = characters(l.label)
      c.font = 'bold ' + l.size + 'px Arial'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      const widths = chars.map((ch) => c.measureText(ch).width),
        w = widths.reduce((a, b) => a + b, 0)
      c.scale(Math.min(1, l.width / (w || 1)), Math.min(1, l.width / (w || 1)))
      let x = -w / 2
      chars.forEach((ch, j) => {
        const u = j / Math.max(1, chars.length - 1),
          p = rise((age / l.duration) * 2 - u * 0.76),
          out = smooth((f / s.frames - 0.68 + u * 0.27) / 0.34)
        group(c, x + widths[j] / 2, 0, 1, 0, p * (1 - out * 0.92), () => {
          c.fillStyle = l.color
          c.filter = 'blur(' + (15 * (1 - p) + 9 * out) + 'px)'
          c.fillText(ch, 0, 0)
        })
        x += widths[j]
      })
      return
    }
    CueKit.draw(c, l.label, age, profile, l.size, l.color, l.width)
  }

  // Original cue settings. Names identify roles, not wording.
  const presets = {
    '01/QA status': {
      id: 1,
      frames: 89,
      name: 'QA status',
      x: 413,
      y: 533,
      width: 490,
      path: 0,
      start: 12,
      size: 46,
      color: '#FFFFFF',
      effect: 3,
      words: 1,
      duration: 13,
      end: 89,
    },
    '01/Chat header': {
      id: 1,
      frames: 89,
      name: 'Chat header',
      x: 889,
      y: 277,
      width: 490,
      path: 0,
      start: 2,
      size: 28,
      color: '#FFFFFF',
      effect: 1,
      words: 0,
      duration: 10,
      end: 89,
    },
    '02/Failure tag': {
      id: 2,
      frames: 75,
      name: 'Failure tag',
      x: 664,
      y: 540,
      width: 490,
      path: 0,
      start: 8,
      size: 43,
      color: '#FFFFFF',
      effect: 3,
      words: 0,
      duration: 11,
      end: 75,
    },
    '02/Chat header': {
      id: 2,
      frames: 75,
      name: 'Chat header',
      x: 1220,
      y: 273,
      width: 490,
      path: 0,
      start: 0,
      size: 29,
      color: '#FFFFFF',
      effect: 1,
      words: 1,
      duration: 8,
      end: 75,
    },
    '03/Title': {
      id: 3,
      frames: 23,
      name: 'Title',
      x: 960,
      y: 544,
      width: 1620,
      path: -1,
      start: 0,
      size: 382,
      color: '#E32935',
      effect: 0,
      words: 0,
      duration: 14,
      end: 23,
    },
    '04/Product name': {
      id: 4,
      frames: 78,
      name: 'Product name',
      x: 960,
      y: 535,
      width: 1620,
      path: -1,
      start: 0,
      size: 93,
      color: '#FFFFFF',
      effect: 6,
      words: 0,
      duration: 24,
      end: 78,
    },
    '04/Byline': {
      id: 4,
      frames: 78,
      name: 'Byline',
      x: 960,
      y: 720,
      width: 490,
      path: -1,
      start: 28,
      size: 47,
      color: '#FFFFFF',
      effect: 1,
      words: 1,
      duration: 15,
      end: 78,
    },
    '05/Headline': {
      id: 5,
      frames: 63,
      name: 'Headline',
      x: 960,
      y: 138,
      width: 1620,
      path: 3,
      start: 0,
      size: 58,
      color: '#FFFFFF',
      effect: 4,
      words: 0,
      duration: 36,
      end: 63,
    },
    '06/Headline': {
      id: 6,
      frames: 80,
      name: 'Headline',
      x: 960,
      y: 138,
      width: 1620,
      path: 3,
      start: 0,
      size: 58,
      color: '#FFFFFF',
      effect: 6,
      words: 0,
      duration: 47,
      end: 80,
    },
    '07/Caption': {
      id: 7,
      frames: 54,
      name: 'Caption',
      x: 960,
      y: 540,
      width: 1500,
      path: -1,
      start: 0,
      size: 79,
      color: '#FFFFFF',
      effect: 4,
      words: 1,
      duration: 39,
      end: 54,
    },
    '08/Caption': {
      id: 8,
      frames: 56,
      name: 'Caption',
      x: 960,
      y: 813,
      width: 1500,
      path: -1,
      start: 0,
      size: 78,
      color: '#FFFFFF',
      effect: 1,
      words: 1,
      duration: 13,
      end: 56,
    },
    '09/Caption': {
      id: 9,
      frames: 47,
      name: 'Caption',
      x: 960,
      y: 813,
      width: 1500,
      path: -1,
      start: 0,
      size: 78,
      color: '#FFFFFF',
      effect: 0,
      words: 1,
      duration: 12,
      end: 47,
    },
    '10/Form title': {
      id: 10,
      frames: 61,
      name: 'Form title',
      x: 520,
      y: 193,
      width: 1620,
      path: -1,
      start: 0,
      size: 46,
      color: '#FFFFFF',
      effect: 1,
      words: 0,
      duration: 12,
      end: 61,
    },
    '10/Field': {
      id: 10,
      frames: 61,
      name: 'Field',
      x: 607,
      y: 392,
      width: 490,
      path: -1,
      start: 8,
      size: 30,
      color: '#FFFFFF',
      effect: 4,
      words: 1,
      duration: 17,
      end: 61,
    },
    '11/Status': {
      id: 11,
      frames: 101,
      name: 'Status',
      x: 1300,
      y: 649,
      width: 490,
      path: 0,
      start: 21,
      size: 32,
      color: '#FFFFFF',
      effect: 3,
      words: 0,
      duration: 12,
      end: 101,
    },
    '11/Chat': {
      id: 11,
      frames: 101,
      name: 'Chat',
      x: 960,
      y: 530,
      width: 490,
      path: 0,
      start: 9,
      size: 42,
      color: '#FFFFFF',
      effect: 4,
      words: 1,
      duration: 17,
      end: 101,
    },
    '11/Failure tag': {
      id: 11,
      frames: 101,
      name: 'Failure tag',
      x: 619,
      y: 735,
      width: 490,
      path: 0,
      start: 65,
      size: 42,
      color: '#FFFFFF',
      effect: 3,
      words: 0,
      duration: 14,
      end: 101,
    },
    '12/Headline': {
      id: 12,
      frames: 75,
      name: 'Headline',
      x: 960,
      y: 138,
      width: 1620,
      path: 3,
      start: 0,
      size: 58,
      color: '#FFFFFF',
      effect: 4,
      words: 1,
      duration: 41,
      end: 75,
    },
    '13/Headline': {
      id: 13,
      frames: 52,
      name: 'Headline',
      x: 960,
      y: 535,
      width: 1620,
      path: -1,
      start: 0,
      size: 90,
      color: '#FFFFFF',
      effect: 4,
      words: 0,
      duration: 36,
      end: 52,
    },
    '13/Score': {
      id: 13,
      frames: 52,
      name: 'Score',
      x: 480,
      y: 144,
      width: 490,
      path: 1,
      start: 0,
      size: 60,
      color: '#E32935',
      effect: 5,
      words: 0,
      duration: 30,
      end: 52,
    },
    '13/Metric': {
      id: 13,
      frames: 52,
      name: 'Metric',
      x: 480,
      y: 941,
      width: 490,
      path: 2,
      start: 0,
      size: 64,
      color: '#FFFFFF',
      effect: 5,
      words: 0,
      duration: 34,
      end: 52,
    },
    '14/Headline': {
      id: 14,
      frames: 51,
      name: 'Headline',
      x: 960,
      y: 535,
      width: 1620,
      path: -1,
      start: 0,
      size: 90,
      color: '#FFFFFF',
      effect: 4,
      words: 0,
      duration: 35,
      end: 51,
    },
    '14/Message': {
      id: 14,
      frames: 51,
      name: 'Message',
      x: 970,
      y: 809,
      width: 490,
      path: 3,
      start: 6,
      size: 30,
      color: '#FFFFFF',
      effect: 2,
      words: 1,
      duration: 16,
      end: 51,
    },
    '15/Report selection': {
      id: 15,
      frames: 60,
      name: 'Report selection',
      x: 665,
      y: 390,
      width: 700,
      path: 0,
      start: 0,
      size: 33,
      color: '#FFFFFF',
      effect: 6,
      words: 1,
      duration: 18,
      end: 60,
    },
    '16/Report row': {
      id: 16,
      frames: 72,
      name: 'Report row',
      x: 665,
      y: 390,
      width: 700,
      path: 0,
      start: 0,
      size: 33,
      color: '#FFFFFF',
      effect: 1,
      words: 1,
      duration: 17,
      end: 72,
    },
    '17/Report detail': {
      id: 17,
      frames: 47,
      name: 'Report detail',
      x: 665,
      y: 390,
      width: 700,
      path: 0,
      start: 0,
      size: 33,
      color: '#FFFFFF',
      effect: 2,
      words: 0,
      duration: 18,
      end: 47,
    },
    '18/Risk note': {
      id: 18,
      frames: 30,
      name: 'Risk note',
      x: 665,
      y: 390,
      width: 700,
      path: 0,
      start: 0,
      size: 33,
      color: '#FFFFFF',
      effect: 6,
      words: 1,
      duration: 16,
      end: 30,
    },
    '19/Headline': {
      id: 19,
      frames: 27,
      name: 'Headline',
      x: 960,
      y: 535,
      width: 1620,
      path: 3,
      start: 0,
      size: 106,
      color: '#FFFFFF',
      effect: 0,
      words: 0,
      duration: 12,
      end: 27,
    },
    '20/Headline': {
      id: 20,
      frames: 33,
      name: 'Headline',
      x: 960,
      y: 540,
      width: 1620,
      path: 3,
      start: 0,
      size: 106,
      color: '#FFFFFF',
      effect: 2,
      words: 1,
      duration: 12,
      end: 33,
    },
    '20/Progress': {
      id: 20,
      frames: 33,
      name: 'Progress',
      x: 960,
      y: 317,
      width: 490,
      path: 3,
      start: 0,
      size: 101,
      color: '#E32935',
      effect: 5,
      words: 0,
      duration: 27,
      end: 33,
    },
    '21/Headline': {
      id: 21,
      frames: 32,
      name: 'Headline',
      x: 1300,
      y: 539,
      width: 964,
      path: -1,
      start: 0,
      size: 97,
      color: '#FFFFFF',
      effect: 2,
      words: 1,
      duration: 14,
      end: 32,
    },
    '22/Search field': {
      id: 22,
      frames: 60,
      name: 'Search field',
      x: 665,
      y: 681,
      width: 700,
      path: 0,
      start: 6,
      size: 33,
      color: '#FFFFFF',
      effect: 4,
      words: 0,
      duration: 23,
      end: 60,
    },
    '23/Caption': {
      id: 23,
      frames: 85,
      name: 'Caption',
      x: 960,
      y: 540,
      width: 1500,
      path: -1,
      start: 0,
      size: 58,
      color: '#FFFFFF',
      effect: 4,
      words: 1,
      duration: 53,
      end: 85,
    },
    '24/Corner label': {
      id: 24,
      frames: 47,
      name: 'Corner label',
      x: 190,
      y: 213,
      width: 536,
      path: -1,
      start: 10,
      size: 100,
      color: '#FFFFFF',
      effect: 1,
      words: 1,
      duration: 16,
      end: 47,
    },
    '25/Corner label': {
      id: 25,
      frames: 41,
      name: 'Corner label',
      x: 190,
      y: 213,
      width: 536,
      path: -1,
      start: 4,
      size: 98,
      color: '#FFFFFF',
      effect: 1,
      words: 1,
      duration: 16,
      end: 41,
    },
    '26/Headline': {
      id: 26,
      frames: 77,
      name: 'Headline',
      x: 960,
      y: 535,
      width: 1620,
      path: -1,
      start: 0,
      size: 78,
      color: '#FFFFFF',
      effect: 4,
      words: 0,
      duration: 49,
      end: 77,
    },
    '26/Score': {
      id: 26,
      frames: 77,
      name: 'Score',
      x: 1306,
      y: 138,
      width: 490,
      path: 1,
      start: 0,
      size: 51,
      color: '#FFFFFF',
      effect: 5,
      words: 0,
      duration: 40,
      end: 77,
    },
    '26/State': {
      id: 26,
      frames: 77,
      name: 'State',
      x: 1540,
      y: 138,
      width: 490,
      path: 1,
      start: 24,
      size: 41,
      color: '#FFFFFF',
      effect: 3,
      words: 1,
      duration: 12,
      end: 77,
    },
    '27/Title': {
      id: 27,
      frames: 28,
      name: 'Title',
      x: 960,
      y: 544,
      width: 1620,
      path: -1,
      start: 0,
      size: 158,
      color: '#E32935',
      effect: 6,
      words: 0,
      duration: 14,
      end: 28,
    },
    '28/Headline': {
      id: 28,
      frames: 42,
      name: 'Headline',
      x: 960,
      y: 535,
      width: 1620,
      path: -1,
      start: 0,
      size: 73,
      color: '#FFFFFF',
      effect: 2,
      words: 1,
      duration: 12,
      end: 42,
    },
    '29/Headline': {
      id: 29,
      frames: 50,
      name: 'Headline',
      x: 960,
      y: 535,
      width: 1620,
      path: -1,
      start: 0,
      size: 73,
      color: '#FFFFFF',
      effect: 2,
      words: 1,
      duration: 13,
      end: 50,
    },
    '30/Headline': {
      id: 30,
      frames: 43,
      name: 'Headline',
      x: 960,
      y: 535,
      width: 1620,
      path: -1,
      start: 0,
      size: 73,
      color: '#FFFFFF',
      effect: 4,
      words: 0,
      duration: 15,
      end: 43,
    },
    '32/Title': {
      id: 32,
      frames: 34,
      name: 'Title',
      x: 960,
      y: 544,
      width: 1620,
      path: -1,
      start: 0,
      size: 146,
      color: '#E32935',
      effect: 0,
      words: 0,
      duration: 16,
      end: 34,
    },
    '33/Product name': {
      id: 33,
      frames: 179,
      name: 'Product name',
      x: 960,
      y: 506,
      width: 1620,
      path: -1,
      start: 0,
      size: 93,
      color: '#FFFFFF',
      effect: 6,
      words: 0,
      duration: 21,
      end: 179,
    },
    '33/Byline': {
      id: 33,
      frames: 179,
      name: 'Byline',
      x: 960,
      y: 634,
      width: 490,
      path: -1,
      start: 4,
      size: 47,
      color: '#FFFFFF',
      effect: 1,
      words: 1,
      duration: 14,
      end: 179,
    },
    '33/Button': {
      id: 33,
      frames: 179,
      name: 'Button',
      x: 960,
      y: 860,
      width: 490,
      path: -1,
      start: 7,
      size: 31,
      color: '#FFFFFF',
      effect: 0,
      words: 1,
      duration: 14,
      end: 39,
    },
    '33/URL': {
      id: 33,
      frames: 179,
      name: 'URL',
      x: 960,
      y: 860,
      width: 490,
      path: -1,
      start: 39,
      size: 31,
      color: '#FFFFFF',
      effect: 6,
      words: 0,
      duration: 19,
      end: 179,
    },
  }
  // prettier-ignore
  const tracks={
"1/0":[[-1.14917,106.3364,1.06676,-0.00962],[-1.14917,106.3364,1.06676,-0.00962],[-1.06717,104.99896,1.06716,-0.00977],[-0.87579,101.13632,1.06815,-0.01007],[-0.59747,93.72578,1.06968,-0.01046],[-0.76531,84.12049,1.06833,-0.01123],[-1.64348,73.69467,1.0621,-0.0126],[-3.29426,63.74326,1.05006,-0.01475],[-4.90421,54.9332,1.03673,-0.01663],[-5.99077,47.541,1.0246,-0.01787],[-6.33687,41.6046,1.01493,-0.01836],[-6.28479,36.72325,1.00687,-0.01866],[-6.11839,32.67193,1.00035,-0.01891],[-5.99094,29.31862,0.99542,-0.0191],[-5.93352,26.5102,0.9918,-0.01925],[-5.89509,24.10332,0.98903,-0.01928],[-5.7855,21.83119,0.9866,-0.01957],[-5.47751,19.36546,0.98385,-0.02067],[-4.78457,16.35486,0.9799,-0.02367],[-4.29607,13.79063,0.97633,-0.02544],[-3.85698,11.14855,0.97227,-0.02785],[-3.75577,9.19185,0.97005,-0.02917],[-2.9045,6.53169,0.9677,-0.03472],[-2.03066,5.12448,0.96883,-0.03857],[-1.23019,4.45343,0.97167,-0.04103],[-1.24232,4.90382,0.97626,-0.03897],[-1.58905,5.12192,0.98005,-0.03598],[-2.01751,5.05444,0.98305,-0.03269],[-2.17596,4.81031,0.98528,-0.02995],[-1.97588,4.49149,0.98647,-0.02773],[-1.51847,4.13525,0.98687,-0.02583],[-1.15061,3.70953,0.98727,-0.02384],[-1.0516,3.23966,0.98832,-0.02168],[-1.18201,2.73815,0.98988,-0.0194],[-1.31648,2.24166,0.99128,-0.01717],[-1.3429,1.79137,0.99224,-0.01515],[-1.2079,1.43186,0.99292,-0.01336],[-0.94719,1.16912,0.99379,-0.01165],[-0.59309,0.93116,0.99481,-0.00994],[-0.25876,0.72346,0.99587,-0.00821],[-0.01139,0.54452,0.99669,-0.00657],[0.07508,0.42926,0.99744,-0.00493],[0.07276,0.33382,0.99818,-0.00329],[0.02732,0.21908,0.99905,-0.00166],[0.0,0.0,1.0,0.0],[-0.04021,-0.42842,1.00107,0.00184],[-0.12297,-1.09203,1.00219,0.00401],[-0.26927,-1.89703,1.00354,0.00619],[-0.47352,-2.69555,1.0053,0.00801],[-0.68996,-3.47241,1.00785,0.00916],[-0.84505,-4.24578,1.01155,0.01005],[-0.89169,-5.01388,1.01687,0.01096],[-0.8091,-5.68806,1.02449,0.01208],[-0.7131,-6.20596,1.03504,0.01324],[-0.69086,-6.56991,1.04857,0.01444],[-0.82875,-6.81041,1.0637,0.01573],[-1.02691,-6.95125,1.07828,0.01721],[-1.23822,-6.96595,1.09043,0.01891],[-1.41796,-6.81188,1.09977,0.02083],[-1.61177,-6.50246,1.10663,0.02295],[-1.81819,-6.06985,1.11167,0.02523],[-2.0344,-5.55593,1.11536,0.02763],[-2.00293,-5.0223,1.11769,0.03004],[-1.64273,-4.59447,1.11886,0.03232],[-0.91367,-4.35411,1.11896,0.03439],[-0.28784,-4.26096,1.1191,0.03632],[0.08132,-4.1831,1.11967,0.03828],[0.12818,-4.06084,1.12087,0.04029],[0.07627,-3.92423,1.12222,0.04227],[0.00593,-3.82608,1.12358,0.04412],[-0.04223,-3.76166,1.12489,0.04596],[-0.06852,-3.68,1.12617,0.04785],[-0.10185,-3.53865,1.12742,0.04981],[-0.18371,-3.33229,1.12858,0.05178],[-0.31791,-3.02028,1.12975,0.05376],[-0.44358,-2.62445,1.13097,0.05577],[-0.53842,-2.21476,1.13216,0.05784],[-0.61088,-1.96771,1.1331,0.05992],[-0.73488,-1.93953,1.13363,0.06196],[-0.89303,-2.08884,1.13387,0.06396],[-1.04602,-2.32403,1.13394,0.06595],[-1.14173,-2.63127,1.13397,0.06799],[-1.14759,-3.05782,1.13399,0.07009],[-1.00175,-3.68084,1.13395,0.07224],[-0.621,-4.58068,1.13381,0.07482],[-0.03415,-5.73276,1.13348,0.07874],[0.71088,-7.07912,1.1329,0.08539],[1.39991,-8.31386,1.13223,0.09372],[1.96609,-9.27303,1.13157,0.10163]],
"2/0":[[-143.74942,-14.64561,1.10712,0.00859],[-146.12186,-17.03566,1.10656,0.01798],[-150.04773,-20.32508,1.10617,0.0242],[-152.71394,-22.4786,1.10598,0.02729],[-148.54095,-24.17691,1.10236,0.02568],[-132.94619,-25.58227,1.09237,0.02135],[-104.31647,-27.47467,1.07427,0.01371],[-71.7062,-28.13151,1.05401,0.00558],[-42.48903,-27.07562,1.0361,-0.00096],[-21.88236,-24.68182,1.02243,-0.00366],[-7.88624,-22.29159,1.01108,-0.00263],[1.16968,-20.51663,1.00118,0.002],[6.91129,-19.17708,0.99393,0.0076],[10.29546,-17.9331,0.98996,0.01243],[12.43223,-16.74843,0.98842,0.01528],[13.62207,-15.65847,0.98814,0.01696],[14.10164,-14.68319,0.98844,0.01783],[13.78725,-13.60676,0.98957,0.01801],[12.82713,-12.44952,0.99135,0.01742],[11.56654,-11.22896,0.99339,0.0163],[10.23006,-10.07085,0.99539,0.01518],[8.97673,-9.00074,0.9972,0.01451],[7.75354,-8.06661,0.99889,0.01445],[6.67471,-7.22789,1.00033,0.01467],[5.73663,-6.46696,1.00155,0.01487],[4.96675,-5.73457,1.00261,0.01483],[4.3317,-5.04605,1.0036,0.0145],[3.82548,-4.41723,1.00447,0.01386],[3.43632,-3.89247,1.00505,0.01288],[3.08096,-3.45751,1.00529,0.01162],[2.72555,-3.08254,1.00527,0.01016],[2.31391,-2.73217,1.00503,0.00861],[1.85831,-2.36572,1.00463,0.00712],[1.45949,-1.93701,1.00404,0.00573],[1.16017,-1.41369,1.00327,0.00451],[0.93934,-0.86867,1.00226,0.00322],[0.57596,-0.37316,1.00114,0.00176],[0.0,0.0,1.0,0.0],[-0.80401,0.28673,0.99893,-0.00176],[-1.75666,0.44705,0.99774,-0.00349],[-2.92,0.51461,0.99623,-0.0051],[-4.52053,0.46809,0.99401,-0.00676],[-6.98493,0.35035,0.99056,-0.00854],[-10.92672,0.05947,0.98498,-0.01055],[-17.15209,-0.56307,0.9763,-0.01265],[-27.09027,-1.75722,0.96271,-0.01462],[-43.40847,-3.87628,0.94092,-0.01624],[-68.21801,-7.12897,0.90854,-0.01771],[-100.13182,-11.39296,0.86826,-0.01914],[-133.30604,-15.90866,0.82815,-0.02071],[-161.19574,-19.9119,0.79589,-0.02242],[-181.1304,-22.95112,0.77382,-0.02431],[-194.25462,-25.16801,0.75986,-0.02626],[-203.01094,-26.79064,0.75098,-0.02817],[-208.91157,-28.00979,0.74521,-0.02998],[-212.8079,-28.90732,0.74154,-0.03181],[-215.35469,-29.58152,0.73918,-0.03365],[-217.06592,-30.14171,0.73768,-0.03545],[-218.33391,-30.62301,0.73665,-0.03717],[-219.39623,-31.0301,0.73585,-0.03885],[-220.3496,-31.36406,0.73517,-0.04056],[-221.21868,-31.67594,0.7346,-0.04241],[-222.00479,-32.00461,0.73416,-0.04457],[-222.71657,-32.35612,0.73383,-0.04721],[-223.36921,-32.71757,0.73358,-0.05044],[-223.98131,-33.11387,0.73344,-0.05447],[-224.55635,-33.57176,0.73344,-0.05954],[-225.09043,-33.99865,0.73349,-0.06517],[-225.52224,-34.22792,0.7334,-0.07057],[-225.91784,-33.88572,0.73288,-0.0752],[-226.29413,-33.32075,0.73241,-0.07907],[-226.79273,-33.39167,0.73257,-0.08156],[-227.2729,-34.70853,0.73384,-0.082],[-227.70064,-36.79266,0.73539,-0.08069],[-227.91155,-38.28617,0.73645,-0.07932]],
"5/3":[[293.02392,13.45034,1.0022,-0.00081],[292.89596,12.00487,1.00209,-0.00071],[292.5785,10.29417,1.00189,-0.00068],[291.99963,8.64392,1.00168,-0.00071],[291.1136,7.30993,1.00145,-0.00077],[289.90252,6.25035,1.00124,-0.00066],[288.35406,5.39233,1.00105,-0.00043],[286.41926,4.67225,1.0009,-0.0002],[284.042,4.03351,1.00078,-9e-05],[281.08444,3.46236,1.00068,-0.00011],[277.41039,2.95553,1.00061,-0.00022],[272.8386,2.52006,1.00055,-0.00034],[267.20173,2.14042,1.00051,-0.00046],[260.24474,1.82006,1.00048,-0.00052],[251.57591,1.54305,1.00041,-0.00055],[240.01179,1.32718,1.00032,-0.00046],[223.06207,1.15547,1.00015,-0.00027],[198.81688,1.01202,1.00007,-6e-05],[168.18128,0.87655,1.00002,7e-05],[135.90712,0.74655,1.00005,9e-05],[106.85783,0.62495,1.00006,5e-05],[83.42649,0.51374,1.00003,2e-05],[65.13097,0.41975,1.00002,1e-05],[50.65849,0.34543,1.00003,4e-05],[39.02873,0.2825,1.00003,7e-05],[29.55457,0.22437,1.0,9e-05],[21.80221,0.17082,1.0,8e-05],[15.4221,0.1246,1.00003,7e-05],[10.19954,0.08543,1.00008,4e-05],[5.9676,0.04999,1.00009,1e-05],[2.6141,0.02143,1.00006,-1e-05],[0.0,0.0,1.0,0.0],[-2.01405,-0.01037,0.99997,2e-05],[-3.58869,-0.01374,0.99995,4e-05],[-4.87265,-0.01251,0.99995,5e-05],[-6.00133,-0.01086,0.99996,7e-05],[-7.03922,-0.00939,0.99998,9e-05],[-8.01061,-0.00842,0.99999,0.0001],[-8.92033,-0.00778,1.00001,0.00011],[-9.77802,-0.0058,1.00004,0.00011],[-10.58392,-0.00316,1.00007,0.00011],[-11.32983,-0.00025,1.00008,0.00013],[-12.01454,0.00053,1.00008,0.00014],[-12.64707,0.00097,1.00007,0.00015],[-13.23596,0.00081,1.00008,0.00016],[-13.78941,0.00141,1.00009,0.00016],[-14.30593,0.00108,1.00009,0.00016],[-14.79733,0.00111,1.00009,0.00017],[-15.26676,0.00099,1.00007,0.00017],[-15.72372,0.00192,1.00007,0.00018],[-16.16548,0.00387,1.00007,0.00019],[-16.60449,0.00666,1.00008,0.00021],[-17.05037,0.00929,1.0001,0.00022],[-17.52808,0.01059,1.00011,0.00022],[-18.0499,0.01119,1.00012,0.00023],[-18.65358,0.01156,1.00012,0.00023],[-19.37359,0.01326,1.00012,0.00025],[-20.26198,0.01692,1.00011,0.00027],[-21.36458,0.02255,1.0001,0.00029],[-22.76586,0.02917,1.00009,0.00032],[-24.60367,0.03561,1.00009,0.00035],[-26.60137,0.0419,1.0001,0.00036],[-28.36476,0.04634,1.00012,0.00037]],
"6/3":[[162.01502,-0.3322,1.01756,-0.00173],[156.47736,-0.33147,1.01762,-0.00173],[145.95265,-0.33409,1.01777,-0.00174],[128.08148,-0.34206,1.01797,-0.00175],[107.07581,-0.34413,1.01811,-0.00176],[86.44328,-0.33083,1.01817,-0.00174],[69.90521,-0.2887,1.01822,-0.00165],[57.11712,-0.22412,1.01777,-0.00147],[47.19762,-0.14452,1.01652,-0.00122],[39.24488,-0.06795,1.01422,-0.00092],[32.78231,0.00068,1.01155,-0.00061],[27.52326,0.0546,1.00898,-0.00035],[23.26777,0.0984,1.00686,-0.00013],[19.87971,0.12704,1.00529,2e-05],[17.12549,0.14011,1.00413,0.00012],[14.84376,0.13719,1.00328,0.00017],[12.88107,0.12319,1.00258,0.00017],[11.19246,0.10623,1.00203,0.00017],[9.73654,0.09112,1.00161,0.00015],[8.46171,0.08117,1.00126,0.00014],[7.341,0.07537,1.00099,0.00013],[6.3593,0.07185,1.00078,0.00011],[5.4975,0.07088,1.00061,0.00011],[4.73673,0.07425,1.00045,0.00012],[4.05571,0.07919,1.0003,0.00013],[3.44785,0.08398,1.00018,0.00013],[2.91929,0.08551,1.00008,0.00013],[2.46248,0.08489,1.00001,0.00013],[2.06982,0.08166,0.99997,0.00012],[1.71781,0.07752,0.99992,0.00011],[1.40738,0.07604,0.9999,0.0001],[1.13353,0.0769,0.99989,0.0001],[0.89369,0.07839,0.9999,0.0001],[0.69364,0.07627,0.9999,9e-05],[0.51646,0.07111,0.99989,8e-05],[0.37394,0.06316,0.99987,7e-05],[0.2412,0.05455,0.99987,5e-05],[0.13775,0.04729,0.99987,4e-05],[0.05513,0.03688,0.9999,3e-05],[0.01325,0.0226,0.99994,2e-05],[0.0,0.0,1.0,0.0],[0.00517,-0.02333,1.00006,-1e-05],[0.01569,-0.05681,1.00014,-3e-05],[0.02657,-0.0957,1.00023,-4e-05],[0.03977,-0.15046,1.00035,-5e-05],[0.05417,-0.20884,1.00048,-7e-05],[0.07316,-0.27718,1.00064,-8e-05],[0.09707,-0.35514,1.00083,-0.00011],[0.12465,-0.44921,1.00106,-0.00013],[0.15538,-0.56865,1.00135,-0.00015],[0.18794,-0.70531,1.00166,-0.00018],[0.2281,-0.8688,1.00202,-0.00022],[0.27282,-1.04017,1.00243,-0.00025],[0.32879,-1.23655,1.00289,-0.00029],[0.39093,-1.45291,1.0034,-0.00033],[0.46245,-1.71138,1.00397,-0.00038],[0.53874,-2.00135,1.00463,-0.00043],[0.62275,-2.32399,1.0054,-0.00048],[0.71714,-2.67264,1.00628,-0.00052],[0.82362,-3.05743,1.00726,-0.00057],[0.94478,-3.48253,1.00836,-0.00062],[1.0836,-3.95858,1.00958,-0.00067],[1.23951,-4.49277,1.01094,-0.00074],[1.41557,-5.10098,1.01245,-0.00081],[1.61335,-5.80124,1.01416,-0.00091],[1.84332,-6.5997,1.01612,-0.00103],[2.10746,-7.49704,1.01834,-0.00115],[2.4075,-8.50155,1.02085,-0.00127],[2.74237,-9.64123,1.02369,-0.00142],[3.12188,-10.94855,1.02694,-0.00159],[3.55502,-12.4497,1.03069,-0.00177],[4.06216,-14.18064,1.03505,-0.00197],[4.65521,-16.20404,1.04027,-0.00215],[5.36234,-18.62791,1.04668,-0.00229],[6.20976,-21.61392,1.0548,-0.00236],[7.24239,-25.32722,1.06502,-0.00239],[8.50357,-29.88568,1.07774,-0.00239],[10.01989,-35.34761,1.09319,-0.00239],[11.54505,-40.82319,1.10892,-0.00239],[12.78666,-45.30868,1.12191,-0.00239]],
"11/0":[[1.86148,14.31989,1.10985,-8e-05],[1.85525,14.17222,1.10248,-0.0001],[1.85324,13.96313,1.09286,-0.00014],[1.85296,13.76253,1.08254,-0.00011],[1.86576,13.65124,1.07298,-8e-05],[1.88685,13.63206,1.06437,-5e-05],[1.92252,13.65229,1.05667,-0.0001],[1.95228,13.62847,1.04978,-0.00023],[1.96353,13.56292,1.04355,-0.00046],[1.95292,13.42624,1.03792,-0.00072],[1.94039,13.23389,1.03285,-0.00096],[1.93822,12.95116,1.02833,-0.0011],[1.93893,12.60087,1.02436,-0.00115],[1.93256,12.16863,1.02099,-0.00113],[1.91799,11.62727,1.01817,-0.00103],[1.89671,10.93485,1.01585,-0.00086],[1.87118,10.06485,1.01392,-0.00061],[1.84322,9.0284,1.01233,-0.00032],[1.82163,7.95423,1.01092,-9e-05],[1.81004,6.98136,1.00956,-0.0],[1.8018,6.23821,1.00818,-0.00012],[1.7842,5.64512,1.00686,-0.00038],[1.74948,5.1342,1.00571,-0.0007],[1.70272,4.61951,1.0048,-0.001],[1.65051,4.13458,1.00406,-0.00129],[1.59161,3.6825,1.00348,-0.00156],[1.52477,3.29823,1.003,-0.0018],[1.45183,2.98166,1.00261,-0.002],[1.37545,2.72221,1.00228,-0.00214],[1.28953,2.49364,1.00207,-0.00225],[1.18796,2.27561,1.00195,-0.00234],[1.06938,2.07341,1.00194,-0.00244],[0.945,1.8846,1.00196,-0.00255],[0.8158,1.71163,1.002,-0.00267],[0.68392,1.5546,1.002,-0.00276],[0.53986,1.40887,1.00197,-0.0028],[0.39942,1.27421,1.00185,-0.0028],[0.2797,1.14954,1.0017,-0.00276],[0.19983,1.04942,1.00146,-0.00266],[0.15233,0.97622,1.00117,-0.00251],[0.12044,0.92258,1.00087,-0.00233],[0.08402,0.8776,1.00059,-0.00215],[0.03358,0.80736,1.00036,-0.00199],[-0.02454,0.69304,1.00019,-0.00183],[-0.07916,0.52195,1.00008,-0.00166],[-0.11809,0.34175,1.00001,-0.00145],[-0.13782,0.19329,0.99997,-0.00118],[-0.13207,0.10031,0.99993,-0.00088],[-0.10155,0.0571,0.99992,-0.00058],[-0.05631,0.02979,0.99993,-0.00028],[0.0,0.0,1.0,0.0],[0.06779,-0.0566,1.00011,0.00027],[0.14905,-0.11613,1.00027,0.00053],[0.22062,-0.17632,1.00041,0.00077],[0.26357,-0.22008,1.00047,0.00097],[0.26341,-0.25544,1.00044,0.00113],[0.22099,-0.28263,1.00033,0.00122],[0.13568,-0.31751,1.00018,0.00125],[0.00982,-0.37335,0.99998,0.0012],[-0.15033,-0.44118,0.99974,0.00109],[-0.34088,-0.50865,0.99939,0.00092],[-0.55937,-0.55525,0.99896,0.00071],[-0.80798,-0.57977,0.99843,0.00047],[-1.0904,-0.5767,0.99779,0.00022],[-1.39916,-0.55595,0.99705,-1e-05],[-1.72608,-0.52141,0.99626,-0.00024],[-2.05464,-0.48604,0.99547,-0.00044],[-2.3864,-0.46453,0.99469,-0.00066],[-2.7233,-0.45538,0.99392,-0.00088],[-3.06229,-0.4491,0.99312,-0.0011],[-3.39641,-0.41219,0.99223,-0.00128],[-3.70642,-0.35064,0.99126,-0.00143],[-3.98932,-0.2705,0.99024,-0.00155],[-4.22529,-0.19909,0.98922,-0.00167],[-4.4328,-0.14603,0.98821,-0.00178],[-4.61215,-0.10771,0.98722,-0.00189],[-4.78125,-0.08281,0.98618,-0.00198],[-4.90792,-0.07034,0.98511,-0.002],[-4.98931,-0.08905,0.98402,-0.00194],[-5.02148,-0.13127,0.98292,-0.00182],[-5.0289,-0.17082,0.98181,-0.00167],[-5.01793,-0.17221,0.98063,-0.00154],[-4.99101,-0.13138,0.97939,-0.00142],[-4.94777,-0.05772,0.97807,-0.00131],[-4.89095,0.03501,0.97668,-0.00122],[-4.82534,0.14906,0.97519,-0.00113],[-4.74956,0.27613,0.97353,-0.00104],[-4.62436,0.37666,0.97166,-0.00089],[-4.42855,0.4159,0.96945,-0.00066],[-4.16633,0.38374,0.96681,-0.00035],[-3.91265,0.32561,0.96347,-6e-05],[-3.71376,0.2816,0.95926,0.00016],[-3.5771,0.2573,0.95399,0.0003],[-3.47705,0.23226,0.94752,0.00041],[-3.39352,0.17347,0.93955,0.00049],[-3.32504,0.07132,0.9296,0.00056],[-3.26582,-0.07361,0.91684,0.00063],[-3.19286,-0.23707,0.89989,0.00079],[-3.09365,-0.4014,0.87618,0.00101],[-2.97373,-0.53965,0.84971,0.00127],[-2.87762,-0.64229,0.82589,0.00147]],
"12/3":[[372.56144,37.11963,1.04805,0.02874],[372.53023,32.71576,1.0476,0.02449],[372.4972,27.28739,1.04707,0.01945],[372.47973,21.96589,1.04657,0.01463],[372.4502,17.74273,1.04617,0.0109],[372.32735,14.55802,1.04578,0.0081],[371.99397,12.16983,1.04526,0.006],[371.36621,10.31003,1.04451,0.00437],[370.40887,8.80969,1.04348,0.00308],[369.09734,7.57016,1.04216,0.00205],[367.39785,6.54321,1.04051,0.00124],[365.24902,5.67157,1.03846,0.00059],[362.56155,4.91953,1.03595,8e-05],[359.18856,4.24965,1.03285,-0.00031],[354.95664,3.64706,1.029,-0.00057],[349.73046,3.11161,1.02498,-0.0007],[343.28002,2.6381,1.02054,-0.00069],[335.3861,2.22839,1.01662,-0.00061],[325.61466,1.86609,1.01284,-0.00051],[312.58565,1.56039,1.01077,-0.00051],[292.81865,1.31012,1.00977,-0.00056],[263.30799,1.10797,1.00982,-0.00066],[224.72651,0.94204,1.00986,-0.00072],[183.16193,0.79686,1.0099,-0.00078],[145.26412,0.67634,1.0099,-0.00081],[114.477,0.58061,1.00992,-0.0008],[90.38321,0.50555,1.00993,-0.00076],[71.32426,0.44411,1.00999,-0.00071],[56.00935,0.38354,1.01006,-0.0007],[43.53939,0.32877,1.0101,-0.00071],[33.28568,0.27629,1.00968,-0.00069],[24.82697,0.22517,1.00859,-0.00062],[17.85097,0.17141,1.00665,-0.00049],[12.21278,0.11954,1.00453,-0.00035],[7.7569,0.07433,1.00268,-0.00021],[4.3764,0.04041,1.00144,-0.00012],[1.86342,0.01619,1.00059,-5e-05],[0.0,0.0,1.0,0.0],[-1.46129,-0.01543,0.99956,3e-05],[-2.71251,-0.03009,0.9992,4e-05],[-3.85503,-0.04331,0.9989,6e-05],[-4.92344,-0.05221,0.99864,7e-05],[-5.91268,-0.05696,0.99842,9e-05],[-6.83405,-0.05801,0.99823,0.0001],[-7.69408,-0.05586,0.99806,0.00011],[-8.50068,-0.05325,0.99789,0.00012],[-9.24268,-0.05238,0.99774,0.00013],[-9.92122,-0.05619,0.99759,0.00014],[-10.53968,-0.06345,0.99747,0.00015],[-11.10687,-0.07337,0.99736,0.00016],[-11.62934,-0.0818,0.99725,0.00017],[-12.1049,-0.08738,0.99716,0.00017],[-12.53839,-0.08952,0.99706,0.00017],[-12.91818,-0.08922,0.99698,0.00018],[-13.25087,-0.08763,0.9969,0.00019],[-13.53421,-0.08489,0.99684,0.00019],[-13.78905,-0.08254,0.99679,0.0002],[-14.01592,-0.08043,0.99676,0.00021],[-14.2266,-0.07831,0.99671,0.00022],[-14.42568,-0.0749,0.99667,0.00022],[-14.63783,-0.07219,0.99662,0.00023],[-14.88711,-0.07093,0.99656,0.00024],[-15.18618,-0.07075,0.9965,0.00024],[-15.55563,-0.06951,0.99643,0.00025],[-16.01592,-0.06985,0.99635,0.00026],[-16.60679,-0.07257,0.99623,0.00026],[-17.35248,-0.07725,0.99606,0.00026],[-18.28345,-0.08045,0.99586,0.00028],[-19.45398,-0.07836,0.99561,0.0003],[-20.95059,-0.06816,0.9953,0.00035],[-22.94272,-0.04231,0.99488,0.00042],[-25.73255,0.0058,0.99443,0.00051],[-28.90529,0.06873,0.99404,0.0006],[-31.82392,0.13214,0.99386,0.00068],[-33.45802,0.16982,0.9938,0.00072]],
"13/1":[[-39.6754,-82.39904,0.96947,-0.10173],[-36.70954,-82.57583,0.9728,-0.10237],[-33.15943,-81.0117,0.97715,-0.10101],[-29.83575,-75.62953,0.98198,-0.09518],[-27.12608,-65.36055,0.98704,-0.08362],[-24.91898,-53.38961,0.99187,-0.07003],[-23.11167,-42.37151,0.99607,-0.05749],[-21.64053,-34.01769,0.9994,-0.0479],[-20.49181,-27.53675,1.00207,-0.04034],[-19.52904,-22.38542,1.00431,-0.03419],[-18.47364,-18.27157,1.0056,-0.02901],[-16.92062,-15.17485,1.00587,-0.02481],[-14.76233,-13.03056,1.00499,-0.0215],[-12.43934,-11.58768,1.00399,-0.01906],[-10.4864,-10.35105,1.00305,-0.01693],[-9.02456,-9.13401,1.00246,-0.01497],[-7.87481,-7.91122,1.0019,-0.01303],[-6.81207,-6.83309,1.00141,-0.0113],[-5.83304,-5.86874,1.00098,-0.00972],[-4.93083,-5.00034,1.00062,-0.00829],[-4.11556,-4.1831,1.00035,-0.00697],[-3.35461,-3.39284,1.00017,-0.00573],[-2.64045,-2.62201,1.00004,-0.00453],[-1.94624,-1.87439,0.99998,-0.00334],[-1.2788,-1.1967,0.99995,-0.00218],[-0.62494,-0.57431,0.99997,-0.00106],[0.0,0.0,1.0,0.0],[0.61583,0.56392,1.00006,0.00104],[1.22353,1.10668,1.00014,0.00203],[1.83859,1.65785,1.00024,0.00303],[2.44208,2.22604,1.00034,0.00405],[3.05852,2.82989,1.00043,0.00515],[3.68424,3.46135,1.00051,0.00636],[4.34862,4.16242,1.00056,0.00773],[5.04347,4.97171,1.00054,0.00935],[5.79645,5.95273,1.00041,0.01133],[6.63625,7.16617,1.00016,0.01379],[7.60128,8.75253,0.99978,0.0169],[8.83577,10.76341,0.99904,0.02096],[10.48393,13.31225,0.99765,0.02637],[12.7682,16.47267,0.99522,0.03358],[15.77213,20.51179,0.99161,0.04313],[19.69221,25.62458,0.98652,0.05579],[24.79098,32.19533,0.97963,0.07249],[31.57912,40.7962,0.97024,0.09464],[40.73855,52.47724,0.95766,0.12402],[52.87666,68.68298,0.9405,0.16362],[70.78416,85.24997,0.91693,0.20689],[98.94829,97.5717,0.88295,0.2452],[134.11815,100.25736,0.84504,0.26618],[167.89284,98.03416,0.81093,0.274],[187.39031,94.86206,0.79238,0.2741]],
"13/2":[[110.19936,-6.71313,1.0985,-0.14114],[110.19936,-6.71313,1.0985,-0.14114],[107.8018,-6.46271,1.09623,-0.13802],[101.22769,-5.86823,1.09005,-0.12945],[89.1138,-4.86002,1.07877,-0.11362],[75.14412,-3.81415,1.06591,-0.09534],[62.04109,-2.83923,1.05394,-0.07812],[51.85418,-2.03343,1.04466,-0.06459],[43.90512,-1.37397,1.03749,-0.05378],[37.39702,-0.97653,1.0316,-0.04517],[31.82264,-0.85461,1.02653,-0.03846],[26.69831,-0.93122,1.02181,-0.03331],[22.26757,-1.03554,1.01775,-0.0292],[18.63745,-1.12502,1.01448,-0.02576],[15.77972,-1.15137,1.01197,-0.0227],[13.41447,-1.12537,1.00998,-0.01993],[11.25691,-1.04475,1.00816,-0.01732],[9.38697,-0.93717,1.00664,-0.01493],[7.76958,-0.83862,1.00534,-0.01275],[6.49162,-0.75266,1.00442,-0.01079],[5.38088,-0.68211,1.00364,-0.009],[4.37602,-0.6117,1.00296,-0.00734],[3.40526,-0.53803,1.00231,-0.00578],[2.49063,-0.43518,1.0017,-0.00427],[1.63451,-0.3058,1.0011,-0.00282],[0.80437,-0.15466,1.00051,-0.00141],[0.0,0.0,1.0,0.0],[-0.76983,0.15936,0.99959,0.00139],[-1.44602,0.34277,0.99931,0.00276],[-2.08532,0.55341,0.99907,0.00406],[-2.72499,0.77915,0.99883,0.00536],[-3.444,0.99949,0.99857,0.00676],[-4.23575,1.22138,0.99831,0.00835],[-5.13962,1.44631,0.99801,0.01019],[-6.14724,1.70158,0.99758,0.01233],[-7.29257,1.98379,0.997,0.01486],[-8.60009,2.30985,0.99621,0.01789],[-10.14971,2.65186,0.99514,0.02162],[-12.03554,3.01989,0.99367,0.02631],[-14.39191,3.45227,0.99169,0.03228],[-17.40223,4.02387,0.98903,0.03989],[-21.28701,4.8674,0.98547,0.04968],[-26.25127,5.7334,0.98073,0.062],[-32.68288,6.88539,0.9744,0.07809],[-41.13187,8.51797,0.96585,0.09937],[-52.46595,11.63686,0.95399,0.12881],[-64.78589,15.46527,0.94081,0.16127],[-78.82887,20.01164,0.92421,0.19004],[-91.20353,23.76821,0.90825,0.20551],[-103.13029,27.17726,0.8918,0.21091],[-109.67607,28.98347,0.88252,0.21067],[-112.94896,29.88658,0.87791,0.21056]],
"14/3":[[281.44075,1.99815,1.02221,-0.05513],[278.43558,1.99933,1.02221,-0.05512],[272.61234,2.00463,1.02221,-0.05512],[265.32795,2.01452,1.02223,-0.05511],[257.9915,2.02976,1.02228,-0.05511],[251.86082,2.04562,1.02235,-0.05511],[246.96614,2.05898,1.02242,-0.05511],[242.94175,2.16725,1.02271,-0.05427],[239.34445,2.45718,1.02336,-0.05177],[235.71146,3.04959,1.02461,-0.04673],[232.0485,3.82036,1.02611,-0.04018],[228.35837,4.63627,1.02753,-0.03311],[224.68053,5.35385,1.02851,-0.02653],[220.74173,5.89818,1.02889,-0.02042],[216.31596,6.21461,1.02853,-0.01493],[211.00593,6.11841,1.02683,-0.01023],[204.47756,5.54844,1.02358,-0.00651],[196.02644,4.32063,1.01794,-0.00363],[184.69618,2.76028,1.01127,-0.00167],[168.17705,1.2209,1.00488,-0.00052],[143.57003,0.33844,1.00131,-8e-05],[110.79981,-0.00462,0.99994,1e-05],[74.27389,-0.00122,0.99997,0.0],[41.63423,-0.00111,0.99998,-0.0],[16.92247,-0.00231,0.99999,0.0],[0.0,0.0,1.0,0.0],[-12.03987,0.00528,1.00002,0.0],[-21.17733,-0.05456,0.99981,3e-05],[-28.35508,-0.17715,0.99932,0.00018],[-34.1204,-0.38846,0.99847,0.00045],[-38.72761,-0.56224,0.99772,0.00084],[-42.44879,-0.72255,0.99704,0.00124],[-45.43663,-0.83131,0.99657,0.0016],[-47.85996,-0.9462,0.99614,0.00189],[-49.81266,-1.04283,0.99581,0.00209],[-51.40751,-1.12318,0.99558,0.0022],[-52.75724,-1.18421,0.99543,0.00225],[-53.94016,-1.23304,0.99532,0.00229],[-55.00978,-1.27889,0.99522,0.00233],[-55.9809,-1.32548,0.99511,0.00236],[-56.86977,-1.36818,0.995,0.00238],[-57.68061,-1.40568,0.99492,0.00238],[-58.42837,-1.43775,0.99485,0.00236],[-59.13249,-1.46798,0.99478,0.00232],[-59.81519,-1.49989,0.9947,0.00226],[-60.50043,-1.53636,0.9946,0.00217],[-61.21117,-1.58022,0.99446,0.00204],[-61.99504,-1.63688,0.99428,0.00184],[-62.95414,-1.69864,0.99408,0.00161],[-63.97796,-1.7556,0.99389,0.0014],[-64.89764,-1.78909,0.99378,0.00128]],
"15/0":[[6.14283,-57.10289,0.81146,-0.0034],[3.52435,-57.10678,0.81146,-0.00341],[0.65101,-57.12008,0.81359,-0.00342],[-1.10033,-57.14151,0.82002,-0.00346],[-1.73044,-57.17579,0.83291,-0.00351],[-1.65613,-57.20144,0.85001,-0.00358],[-1.58862,-57.21979,0.86869,-0.00359],[-1.53335,-57.21362,0.8861,-0.00357],[-1.50706,-57.1932,0.90164,-0.00351],[-1.49281,-57.15106,0.91508,-0.00348],[-1.47699,-57.09481,0.92647,-0.00346],[-1.45334,-57.02371,0.93607,-0.00346],[-1.42457,-56.93264,0.94413,-0.00347],[-1.39191,-56.82865,0.95094,-0.00349],[-1.33828,-56.72814,0.95683,-0.00349],[-1.23848,-56.6319,0.96203,-0.0033],[-1.10949,-56.54697,0.96673,-0.00298],[-0.94859,-56.4267,0.97096,-0.00246],[-0.79124,-56.28736,0.9748,-0.00193],[-0.60367,-56.10245,0.97831,-0.0013],[-0.4203,-55.92478,0.98149,-0.00075],[-0.24667,-55.75301,0.98432,-0.00023],[-0.1218,-55.56323,0.9868,0.00021],[-0.03785,-55.19329,0.98903,0.00057],[0.00955,-54.3496,0.9911,0.00078],[0.02858,-52.60152,0.993,0.00072],[0.02653,-49.36473,0.99474,0.00046],[0.01223,-43.78359,0.99627,0.00013],[9e-05,-34.49383,0.99763,-5e-05],[-0.00702,-19.91512,0.99884,-8e-05],[0.0,0.0,1.0,0.0],[0.01202,22.7714,1.00114,9e-05],[0.01811,44.03204,1.00226,0.0002],[0.00613,60.71046,1.00333,0.00033],[-0.05046,72.23656,1.00443,0.00036],[-0.15283,79.86645,1.00562,0.00021],[-0.30461,84.93019,1.00698,-0.00018],[-0.45699,88.27154,1.0084,-0.00061],[-0.58432,90.43761,1.00975,-0.00091],[-0.66322,91.81687,1.01093,-0.00094],[-0.69478,92.71257,1.01192,-0.00065],[-0.69004,93.34491,1.01284,-0.00014],[-0.66611,93.85938,1.01383,0.00044],[-0.65033,94.29474,1.01509,0.00094],[-0.64155,94.69561,1.01656,0.00137],[-0.62773,95.09159,1.01819,0.00181],[-0.5965,95.52001,1.01994,0.0023],[-0.55493,95.98591,1.02182,0.0028],[-0.51821,96.48493,1.02383,0.00329],[-0.48988,97.11004,1.02598,0.0038],[-0.45889,98.18757,1.02836,0.00437],[-0.42945,100.32537,1.03103,0.00499],[-0.44023,104.30109,1.03386,0.00564],[-0.5194,110.77586,1.03676,0.00628],[-0.66933,120.29186,1.03968,0.00694],[-0.82598,133.30043,1.04292,0.0077],[-0.96849,150.4048,1.04667,0.00862],[-1.10555,172.40867,1.05109,0.00976],[-1.25321,195.61639,1.05545,0.0109],[-1.40277,215.41438,1.05903,0.0118]],
"16/0":[[17.10708,-250.0,0.86134,-0.021],[16.6337,-250.0,0.86392,-0.0205],[16.31811,-250.0,0.86565,-0.02017],[16.16032,-250.0,0.86651,-0.02],[16.16032,-250.0,0.86651,-0.02],[16.16032,-250.0,0.86651,-0.02],[15.84103,-250.0,0.868,-0.01966],[14.87975,-250.0,0.87225,-0.01872],[13.04128,-250.0,0.88069,-0.01686],[10.77105,-250.0,0.89172,-0.01451],[8.53599,-250.0,0.90402,-0.01196],[6.654,-250.0,0.91587,-0.00956],[5.06653,-250.0,0.92707,-0.00736],[3.69402,-202.64311,0.93727,-0.0055],[2.50326,-162.28215,0.94643,-0.00405],[1.4538,-128.63042,0.9545,-0.00295],[0.56171,-100.77364,0.96151,-0.00209],[-0.14875,-78.00187,0.96746,-0.0014],[-0.60491,-59.76729,0.97247,-0.00086],[-0.84006,-45.59082,0.97667,-0.00049],[-0.89206,-34.9481,0.98021,-0.00024],[-0.85229,-27.14205,0.98318,-6e-05],[-0.77514,-21.33283,0.98569,5e-05],[-0.6952,-16.77584,0.98785,0.00014],[-0.61429,-13.04661,0.98973,0.0002],[-0.52037,-9.98387,0.99138,0.00028],[-0.41739,-7.55985,0.99279,0.00032],[-0.32837,-5.73579,0.99399,0.00035],[-0.26718,-4.47423,0.99503,0.00037],[-0.23323,-3.66308,0.99594,0.00037],[-0.20806,-3.14876,0.99676,0.00035],[-0.185,-2.77723,0.99747,0.00029],[-0.16105,-2.45858,0.9981,0.00023],[-0.13513,-2.14108,0.99865,0.00016],[-0.09962,-1.73432,0.99915,0.0001],[-0.0531,-1.08294,0.99959,4e-05],[0.0,0.0,1.0,0.0],[0.05047,1.67533,1.00042,3e-05],[0.10136,4.07663,1.00099,0.00012],[0.15256,7.35456,1.00178,0.00031],[0.18441,12.34135,1.00287,0.00056],[-0.02582,22.30057,1.00474,0.00101],[-1.19237,51.18476,1.00913,0.00198],[-3.2724,96.49755,1.01576,0.00344],[-6.17813,157.75611,1.02441,0.00549],[-8.66264,209.48444,1.0319,0.00749],[-10.80225,250.0,1.03877,0.00961],[-12.14354,250.0,1.04382,0.01129],[-13.02896,250.0,1.04785,0.01266],[-13.33856,250.0,1.05022,0.01349],[-13.37508,250.0,1.05172,0.01405],[-13.3278,250.0,1.0529,0.01443],[-13.25492,250.0,1.05394,0.01473],[-13.18511,250.0,1.05481,0.01498],[-13.11778,250.0,1.05547,0.01518],[-13.06628,250.0,1.05593,0.01533],[-13.02505,250.0,1.05621,0.01543],[-12.99949,250.0,1.05638,0.01549],[-12.9804,250.0,1.05645,0.01552],[-12.95585,250.0,1.05651,0.01553],[-12.91034,250.0,1.05657,0.01552],[-12.83239,250.0,1.0567,0.01548],[-12.71721,250.0,1.0569,0.01543],[-12.55581,250.0,1.05716,0.01535],[-12.36106,250.0,1.05753,0.01525],[-12.15756,250.0,1.05797,0.0151],[-11.96878,250.0,1.05855,0.01491],[-11.77434,250.0,1.05934,0.01469],[-11.53039,250.0,1.06052,0.01443],[-11.20754,250.0,1.06225,0.01414],[-10.86101,250.0,1.06419,0.01389],[-10.57397,250.0,1.06589,0.01371]],
"17/0":[[-77.0112,-250.0,0.80387,0.03958],[-76.42931,-250.0,0.80594,0.03928],[-75.56493,-250.0,0.80908,0.03884],[-74.50902,-250.0,0.8133,0.03832],[-73.42982,-250.0,0.8189,0.03785],[-72.53571,-250.0,0.82666,0.03769],[-71.96137,-250.0,0.83545,0.03791],[-71.77321,-250.0,0.84337,0.03842],[-71.55533,-250.0,0.84985,0.03896],[-70.72736,-250.0,0.85747,0.03931],[-68.66503,-250.0,0.86909,0.03918],[-65.27371,-250.0,0.88343,0.038],[-60.70149,-203.96769,0.89832,0.03567],[-55.29607,-160.14582,0.91173,0.03223],[-49.30483,-127.70995,0.92419,0.02819],[-43.0678,-102.31326,0.93552,0.02368],[-36.74168,-81.09741,0.94574,0.01908],[-30.39586,-62.73484,0.95512,0.0146],[-24.20436,-46.80714,0.96402,0.01065],[-18.34464,-33.28243,0.97258,0.00739],[-13.0295,-22.02102,0.98054,0.00485],[-8.1803,-12.90545,0.98805,0.00292],[-3.83491,-5.63592,0.99456,0.00136],[0.0,0.0,1.0,0.0],[3.2884,4.28153,1.00407,-0.00127],[6.10012,7.39941,1.00731,-0.00248],[8.5175,9.72805,1.00986,-0.00368],[10.62465,11.5874,1.01201,-0.00491],[12.45795,13.2181,1.01373,-0.00613],[14.05299,14.6767,1.01519,-0.00727],[15.41845,15.97885,1.01643,-0.00827],[16.57259,17.13346,1.0175,-0.00908],[17.56627,18.17832,1.01849,-0.00974],[18.45463,19.284,1.01946,-0.01024],[19.36428,20.94428,1.02066,-0.0106],[20.43089,24.12343,1.02222,-0.01096],[21.8475,30.1341,1.02432,-0.0115],[23.8179,40.52532,1.02689,-0.01257],[26.55712,57.31799,1.03009,-0.01441],[30.43867,84.1442,1.0344,-0.01754],[36.25414,129.22857,1.04098,-0.02283],[43.14004,185.58896,1.04895,-0.02948],[49.69723,241.43355,1.0566,-0.03602],[53.43037,250.0,1.06098,-0.03979],[55.54496,250.0,1.06354,-0.04175],[56.88497,250.0,1.06532,-0.04272],[58.89499,250.0,1.06799,-0.04419]],
"18/0":[[-8.71344,-112.38429,0.98197,0.00611],[-6.73052,-97.47076,0.98431,0.00454],[-4.49157,-80.14456,0.98711,0.00276],[-2.51558,-63.83473,0.98975,0.00109],[-1.19263,-51.23748,0.99177,-0.00011],[-0.36627,-41.62925,0.99332,-0.00083],[0.17192,-34.45229,0.99476,-0.001],[0.57388,-29.09576,0.99633,-0.00079],[0.92296,-24.82885,0.99798,-0.00039],[1.17395,-21.07982,0.99946,-4e-05],[1.24344,-17.52986,1.00043,0.00026],[1.10674,-14.10101,1.00085,0.00051],[0.84477,-10.71138,1.00087,0.00068],[0.55959,-7.28588,1.00072,0.00068],[0.29212,-3.73572,1.00045,0.00045],[0.0,0.0,1.0,0.0],[-0.36514,3.99695,0.99934,-0.00067],[-0.84726,8.35837,0.99838,-0.00154],[-1.49602,13.20771,0.9971,-0.00263],[-2.40347,18.71015,0.99543,-0.00405],[-3.59272,25.08793,0.99342,-0.00596],[-4.85418,31.44447,0.99145,-0.00811],[-6.17899,38.29726,0.98936,-0.01029],[-7.74263,46.25649,0.98681,-0.01221],[-10.20868,58.48666,0.98273,-0.01439],[-13.83902,75.65478,0.9767,-0.01669],[-17.97858,94.77721,0.96982,-0.01887],[-21.56106,110.90034,0.96376,-0.02021],[-23.49955,119.4995,0.96046,-0.02079],[-24.20223,122.56068,0.95922,-0.02089]],
"19/3":[[10.84376,55.77484,1.0262,-0.01988],[11.70651,43.47962,1.029,-0.01925],[12.78537,29.19447,1.03247,-0.0185],[13.19869,16.69926,1.03421,-0.01719],[12.24834,8.77279,1.03228,-0.01493],[9.76004,4.8363,1.02621,-0.01161],[6.9357,3.10356,1.01908,-0.00837],[4.64084,2.26525,1.01308,-0.0059],[3.21971,1.57719,1.00919,-0.00436],[2.25826,1.03392,1.00646,-0.00323],[1.50294,0.6467,1.00429,-0.00227],[0.88847,0.36333,1.00252,-0.00141],[0.39575,0.15598,1.00111,-0.00065],[0.0,0.0,1.0,0.0],[-0.32071,-0.11385,0.99911,0.00054],[-0.58921,-0.20162,0.99836,0.00097],[-0.8269,-0.28416,0.99769,0.0013],[-1.0505,-0.37983,0.99708,0.00153],[-1.2638,-0.48955,0.99653,0.00167],[-1.47151,-0.61719,0.99605,0.00169],[-1.67739,-0.77033,0.99563,0.00157],[-1.89889,-0.96798,0.99527,0.00124],[-2.16829,-1.24622,0.99491,0.00064],[-2.52478,-1.66196,0.99454,-0.00041],[-3.05968,-2.34233,0.99408,-0.00222],[-3.69417,-3.18149,0.99359,-0.0045],[-4.30436,-4.00744,0.99313,-0.00677]],
"20/3":[[20.69777,0.74917,1.00999,-0.00882],[18.01936,0.4902,1.00856,-0.00857],[14.80873,0.2274,1.00693,-0.00813],[11.6079,0.01812,1.00521,-0.00746],[9.10709,-0.08383,1.00395,-0.00671],[7.14089,-0.11235,1.00294,-0.0059],[5.69394,-0.11246,1.0023,-0.00519],[4.50647,-0.09237,1.00173,-0.00446],[3.56032,-0.07016,1.00128,-0.00377],[2.75161,-0.03275,1.00089,-0.00306],[2.12879,-0.01318,1.00063,-0.00247],[1.62757,-0.00521,1.00045,-0.00197],[1.22197,-0.01003,1.00033,-0.00155],[0.86545,-0.00821,1.00025,-0.00115],[0.54012,-0.00554,1.00017,-0.00075],[0.25935,-0.00156,1.00009,-0.00037],[0.0,0.0,1.0,0.0],[-0.21368,0.00323,0.99992,0.00035],[-0.41108,0.00796,0.99986,0.00069],[-0.582,0.01601,0.99982,0.00101],[-0.75483,0.02628,0.99979,0.00132],[-0.91927,0.03783,0.99977,0.0016],[-1.09331,0.04424,0.99974,0.00186],[-1.27657,0.04419,0.99969,0.0021],[-1.49576,0.03576,0.99962,0.00231],[-1.75819,0.02705,0.99955,0.00251],[-2.09133,0.01836,0.99949,0.00268],[-2.53042,0.0063,0.99943,0.00282],[-3.14065,-0.01863,0.99933,0.00293],[-4.02596,-0.06398,0.99917,0.00299],[-5.42047,-0.13741,0.99892,0.00296],[-7.11608,-0.22591,0.99864,0.00287],[-8.78016,-0.31037,0.99837,0.00275]],
"22/0":[[190.76487,-66.83177,1.14644,-0.0018],[183.99327,-66.81754,1.1465,-0.00181],[175.49442,-66.79993,1.14658,-0.00183],[166.91754,-66.78483,1.14666,-0.00184],[159.77791,-66.77346,1.14672,-0.00183],[154.05746,-66.76816,1.14672,-0.00172],[149.54519,-66.77363,1.1466,-0.00145],[145.94754,-66.78884,1.14634,-0.00096],[143.05573,-66.81191,1.14604,-0.0004],[140.68692,-66.8363,1.14574,9e-05],[138.72975,-66.86464,1.14551,0.00039],[137.0868,-66.89286,1.14534,0.00052],[135.70484,-66.91973,1.14522,0.00051],[134.51434,-66.94365,1.14516,0.00042],[133.46746,-66.97427,1.14509,0.00031],[132.50634,-67.01849,1.14496,0.00026],[131.61863,-67.07272,1.14477,0.00026],[130.81352,-67.12041,1.14456,0.0003],[130.09837,-67.14801,1.14442,0.00031],[129.4498,-67.17014,1.1443,0.00034],[128.8313,-67.20937,1.14413,0.00043],[128.22806,-67.29205,1.14381,0.00063],[127.58779,-67.3518,1.14332,0.00088],[126.74314,-67.26309,1.1425,0.00107],[125.36201,-66.779,1.14101,0.00103],[122.8664,-65.61494,1.13812,0.0008],[118.39955,-63.32178,1.13283,0.00043],[110.30027,-59.05706,1.12332,0.00018],[92.2709,-49.39662,1.10218,3e-05],[55.33893,-29.4648,1.06013,1e-05],[0.0,0.0,1.0,0.0],[-61.40852,30.64196,0.93751,-1e-05],[-109.12525,48.19125,0.8917,-7e-05],[-138.82203,44.53658,0.86447,-0.00013],[-154.39039,13.60897,0.85057,-0.00019],[-164.11534,-33.02125,0.84207,-0.00024],[-170.12922,-93.19538,0.83689,-0.00029],[-173.41177,-154.11376,0.83409,-0.0003],[-175.49223,-225.46763,0.83232,-0.0003],[-176.74718,-250.0,0.83124,-0.00029],[-177.55319,-250.0,0.83055,-0.00029],[-177.81687,-250.0,0.83031,-0.0003],[-177.87073,-250.0,0.8302,-0.0003],[-177.88407,-250.0,0.83004,-0.00029],[-177.90213,-250.0,0.82977,-0.00027],[-177.91818,-250.0,0.82942,-0.00024],[-177.93,-250.0,0.82897,-0.00021],[-177.93618,-250.0,0.8284,-0.0002],[-177.93669,-250.0,0.82763,-0.0002],[-177.93433,-250.0,0.82666,-0.0002],[-177.92994,-250.0,0.82538,-0.00022],[-177.92873,-250.0,0.82372,-0.00023],[-177.91974,-250.0,0.82153,-0.00022],[-177.90589,-250.0,0.8186,-0.0001],[-177.87986,-250.0,0.81454,0.00015],[-177.85931,-250.0,0.80856,0.00045],[-177.85523,-250.0,0.79933,0.00073],[-177.87899,-250.0,0.78489,0.00089],[-177.92165,-250.0,0.76786,0.00095],[-177.95714,-250.0,0.75217,0.00094]],
"26/1":[[-86.60782,-32.55257,1.01016,-0.08265],[-84.44447,-32.71675,1.0127,-0.08313],[-81.53612,-33.42952,1.01605,-0.08426],[-78.48705,-33.30828,1.01978,-0.08438],[-75.85507,-30.91815,1.02352,-0.08179],[-72.85774,-25.26419,1.02588,-0.0747],[-68.59725,-18.58056,1.02551,-0.06521],[-62.32777,-12.85248,1.02131,-0.05513],[-55.32521,-9.02625,1.01521,-0.04645],[-47.85897,-7.37057,1.01035,-0.04064],[-40.70674,-7.29073,1.00811,-0.03759],[-33.61381,-8.63866,1.00828,-0.037],[-27.99749,-9.30608,1.00785,-0.03549],[-23.83572,-9.17162,1.00673,-0.03302],[-21.03888,-8.18978,1.00491,-0.02958],[-18.72446,-7.33183,1.00372,-0.02674],[-16.74952,-6.60199,1.00298,-0.02438],[-15.02344,-5.98074,1.00247,-0.02232],[-13.49394,-5.43722,1.00204,-0.02047],[-12.13184,-4.93694,1.00168,-0.01877],[-10.91012,-4.46504,1.00133,-0.01721],[-9.80483,-4.02493,1.00103,-0.01575],[-8.80345,-3.62991,1.00077,-0.01441],[-7.89751,-3.26336,1.00056,-0.01313],[-7.07499,-2.92382,1.00038,-0.01193],[-6.32573,-2.60233,1.00023,-0.01078],[-5.64333,-2.31117,1.00009,-0.00971],[-5.00981,-2.03069,0.99996,-0.00872],[-4.4115,-1.75857,0.99986,-0.00777],[-3.83345,-1.49483,0.99978,-0.00687],[-3.27983,-1.26165,0.99974,-0.006],[-2.75985,-1.06267,0.99972,-0.00516],[-2.27664,-0.88646,0.99973,-0.00435],[-1.83348,-0.72378,0.99974,-0.00356],[-1.41931,-0.56163,0.99976,-0.0028],[-1.03252,-0.40841,0.99979,-0.00205],[-0.66612,-0.25979,0.99985,-0.00134],[-0.32517,-0.12667,0.99992,-0.00066],[0.0,0.0,1.0,0.0],[0.31587,0.12408,1.00008,0.00066],[0.62947,0.2539,1.00017,0.00132],[0.9341,0.37908,1.00028,0.00199],[1.23257,0.49095,1.0004,0.00266],[1.52793,0.58905,1.00052,0.00331],[1.82768,0.68654,1.00064,0.00397],[2.13344,0.79513,1.00075,0.00465],[2.4535,0.92652,1.00086,0.00537],[2.80038,1.08097,1.00094,0.00613],[3.18091,1.25652,1.001,0.00694],[3.5979,1.44141,1.00105,0.0078],[4.04187,1.63712,1.00107,0.00873],[4.51422,1.85161,1.00107,0.00976],[5.01665,2.09445,1.00103,0.01092],[5.56638,2.38713,1.00093,0.01223],[6.17734,2.74773,1.00077,0.01369],[6.86426,3.19119,1.00055,0.01535],[7.63141,3.7137,1.00029,0.01725],[8.48787,4.32377,0.99997,0.01941],[9.44625,5.05877,0.99957,0.02191],[10.81962,5.45842,0.99939,0.02402],[12.63663,5.56496,0.99941,0.02585],[14.96433,5.36981,0.99949,0.02755],[17.33604,5.86593,0.99878,0.03092],[20.63595,6.26068,0.99828,0.03462],[24.93293,6.6326,0.99791,0.03888],[30.54554,6.60199,0.99797,0.04311],[35.99715,7.82595,0.99596,0.05077],[41.43235,10.4123,0.99172,0.06224],[47.03157,14.52241,0.98505,0.07796],[53.80747,19.74305,0.97687,0.097],[62.06064,26.31035,0.96678,0.11999],[72.23461,34.44455,0.95419,0.14777],[85.46488,41.67266,0.93846,0.17603],[103.31935,45.51455,0.91866,0.19968],[127.92009,43.43385,0.89326,0.21247],[154.94086,38.37125,0.86649,0.21717],[178.64184,33.30902,0.84346,0.21735]],
}
  const api = { draw, cue, scene, stagger, effects, combinations, presets }
  if (typeof module !== 'undefined' && module.exports) module.exports = api
  else root.TextMotion = api
})(globalThis)

type ColorSample = { weight: number; rgb: number[] }

export function coverAccent(image: HTMLImageElement) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 32
  const context = canvas.getContext('2d')
  if (!context) return null

  try {
    const width = image.naturalWidth / 2
    const height = image.naturalHeight / 2
    context.drawImage(image, width / 2, height / 2, width, height, 0, 0, 32, 32)
    const pixels = context.getImageData(0, 0, 32, 32).data
    const colors = new Map<number, ColorSample>()
    for (let index = 0; index < pixels.length; index += 4) {
      const alpha = pixels[index + 3]
      if (alpha < 128) continue

      const red = pixels[index]
      const green = pixels[index + 1]
      const blue = pixels[index + 2]
      const key = ((red >> 5) << 6) | ((green >> 5) << 3) | (blue >> 5)
      const color = colors.get(key) ?? { weight: 0, rgb: [0, 0, 0] }
      color.weight += alpha
      color.rgb[0] += red * alpha
      color.rgb[1] += green * alpha
      color.rgb[2] += blue * alpha
      colors.set(key, color)
    }

    const dominant = [...colors.values()].reduce<ColorSample | null>(
      (best, color) => (!best || color.weight > best.weight ? color : best),
      null
    )
    if (!dominant) return null
    return `rgb(${dominant.rgb.map((value) => Math.round(value / dominant.weight)).join(' ')})`
  } catch {
    // An external image may allow display without exposing its pixels to the browser.
    return null
  }
}

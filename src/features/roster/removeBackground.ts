import { FaceDetector, ImageSegmenter, type MPMask } from '@mediapipe/tasks-vision'
import wasmLoaderPath from '@mediapipe/tasks-vision/wasm/vision_wasm_internal.js?url'
import wasmBinaryPath from '@mediapipe/tasks-vision/wasm/vision_wasm_internal.wasm?url'
import { createCanvas, crop } from './canvas'
import type { Box, Square } from './framing'
import { personBox, softEdge } from './mask'
import faceModel from './models/blaze_face_short_range.tflite?url'
import personModel from './models/selfie_segmenter.tflite?url'

// Pesa unos 3,7 MB: este archivo solo se carga, con `import()`, cuando alguien elige una foto

export interface Cutter {
  /** Dónde está la cara, si se ve alguna */
  findFace: (photo: HTMLCanvasElement) => Box | undefined
  /** La misma foto con el fondo transparente. Nada si no se ve a nadie */
  cutOut: (photo: HTMLCanvasElement) => HTMLCanvasElement | undefined
}

export async function loadCutter(): Promise<Cutter> {
  const files = { wasmLoaderPath, wasmBinaryPath }
  // En el procesador y no en la gráfica: algo más lento, pero igual en todos los móviles
  const segmenter = await ImageSegmenter.createFromOptions(files, {
    baseOptions: { modelAssetPath: personModel, delegate: 'CPU' },
    runningMode: 'IMAGE',
    outputCategoryMask: false,
    outputConfidenceMasks: true,
  })
  const detector = await FaceDetector.createFromOptions(files, {
    baseOptions: { modelAssetPath: faceModel, delegate: 'CPU' },
    runningMode: 'IMAGE',
  })

  function withMask<T>(photo: HTMLCanvasElement, read: (mask: MPMask) => T): T {
    const result = segmenter.segment(photo)
    try {
      return read(result.confidenceMasks![0]!)
    } finally {
      result.close()
    }
  }

  function largestFace(photo: HTMLCanvasElement): Box | undefined {
    const faces = detector.detect(photo).detections.flatMap(({ boundingBox }) => boundingBox ?? [])
    const face = faces.sort((a, b) => b.width - a.width)[0]
    return face && { x: face.originX, y: face.originY, width: face.width, height: face.height }
  }

  /** La parte de arriba de la persona: ahí se busca otra vez, porque de lejos la cara no se ve */
  function upperBody(photo: HTMLCanvasElement): Square | undefined {
    return withMask(photo, (mask) => {
      const box = personBox(mask.getAsFloat32Array(), mask.width)
      if (!box) return undefined
      const scaleX = photo.width / mask.width
      const scaleY = photo.height / mask.height
      const wanted = Math.max(box.width * scaleX, (box.height * scaleY) / 2, 40)
      const size = Math.min(wanted, photo.width, photo.height)
      const centre = (box.x + box.width / 2) * scaleX
      return {
        x: Math.max(0, Math.min(centre - size / 2, photo.width - size)),
        y: Math.max(0, Math.min(box.y * scaleY - size * 0.08, photo.height - size)),
        size,
      }
    })
  }

  return {
    findFace: (photo) => {
      const zone = upperBody(photo)
      const near = zone && largestFace(crop(photo, zone, 512))
      if (!near) return largestFace(photo)
      const scale = zone.size / 512
      return {
        x: zone.x + near.x * scale,
        y: zone.y + near.y * scale,
        width: near.width * scale,
        height: near.height * scale,
      }
    },

    cutOut: (photo) =>
      withMask(photo, (mask) => {
        const confidence = mask.getAsFloat32Array()
        if (!personBox(confidence, mask.width)) return undefined

        const shape = createCanvas(mask.width, mask.height)
        const pixels = shape.context.createImageData(mask.width, mask.height)
        confidence.forEach((value, i) => {
          pixels.data[i * 4 + 3] = softEdge(value) * 255
        })
        shape.context.putImageData(pixels, 0, 0)

        // Primero la silueta, ampliada; después la foto, solo donde hay silueta
        const { canvas, context } = createCanvas(photo.width, photo.height)
        context.imageSmoothingQuality = 'high'
        context.drawImage(shape.canvas, 0, 0, canvas.width, canvas.height)
        context.globalCompositeOperation = 'source-in'
        context.drawImage(photo, 0, 0)
        return canvas
      }),
  }
}

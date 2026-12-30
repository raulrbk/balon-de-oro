# Modelos para encuadrar y quitar el fondo

Son de Google, para [MediaPipe](https://ai.google.dev/edge/mediapipe/solutions/vision/image_segmenter),
con licencia Apache 2.0. Se guardan aquí para servirlos desde nuestra web: ninguna foto sale del móvil
para recortarla y Google no se entera de quién usa la app.

| Archivo | Para qué | Origen |
|---|---|---|
| `selfie_segmenter.tflite` | Separar a la persona del fondo | `mediapipe-models/image_segmenter/selfie_segmenter/float16/latest` |
| `blaze_face_short_range.tflite` | Encontrar la cara, para centrarla en la carta | `mediapipe-models/face_detector/blaze_face_short_range/float16/latest` |

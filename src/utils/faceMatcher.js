const LOCAL_MODEL_URL = `${import.meta.env.BASE_URL}models`;
const CDN_MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model';

let faceApiModulePromise = null;
let modelsLoadPromise = null;

async function getFaceApi() {
  if (!faceApiModulePromise) {
    faceApiModulePromise = import('@vladmandic/face-api').catch((err) => {
      faceApiModulePromise = null;
      throw err;
    });
  }
  return faceApiModulePromise;
}

export async function ensureFaceModelsLoaded() {
  if (modelsLoadPromise) return modelsLoadPromise;

  modelsLoadPromise = (async () => {
    const faceapi = await getFaceApi();
    try {
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(LOCAL_MODEL_URL),
        faceapi.nets.faceLandmark68Net.loadFromUri(LOCAL_MODEL_URL),
        faceapi.nets.faceRecognitionNet.loadFromUri(LOCAL_MODEL_URL)
      ]);
    } catch {
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(CDN_MODEL_URL),
        faceapi.nets.faceLandmark68Net.loadFromUri(CDN_MODEL_URL),
        faceapi.nets.faceRecognitionNet.loadFromUri(CDN_MODEL_URL)
      ]);
    }
  })().catch((err) => {
    modelsLoadPromise = null;
    throw err;
  });

  return modelsLoadPromise;
}

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Không thể đọc dữ liệu hình ảnh.'));
    img.src = src;
  });
}

export async function extractFaceDescriptorFromSource(input) {
  await ensureFaceModelsLoaded();
  const faceapi = await getFaceApi();
  const source = typeof input === 'string' ? await loadImageElement(input) : input;

  const inputSizes = [320, 416, 224];
  for (const inputSize of inputSizes) {
    const detection = await faceapi
      .detectSingleFace(
        source,
        new faceapi.TinyFaceDetectorOptions({ inputSize, scoreThreshold: 0.35 })
      )
      .withFaceLandmarks()
      .withFaceDescriptor();

    if (detection?.descriptor) {
      return detection.descriptor;
    }
  }

  return null;
}

export async function compareCardAndLiveFace(cardImageUrl, liveSource) {
  const faceapi = await getFaceApi();
  const cardDescriptor = await extractFaceDescriptorFromSource(cardImageUrl);
  if (!cardDescriptor) {
    throw new Error('Không tìm thấy khuôn mặt rõ nét trên ảnh thẻ HSSV. Hãy tải ảnh thẻ chụp thẳng, đủ sáng.');
  }

  const liveDescriptor = await extractFaceDescriptorFromSource(liveSource);
  if (!liveDescriptor) {
    throw new Error('Không nhận diện được khuôn mặt qua camera. Hãy giữ khuôn mặt chính diện, đủ sáng.');
  }

  const distance = faceapi.euclideanDistance(cardDescriptor, liveDescriptor);
  const similarity = Math.max(0, Math.min(100, Math.round((1 - distance / 1.15) * 100)));
  const matched = distance <= 0.55;

  return {
    matched,
    distance: Number(distance.toFixed(4)),
    similarity
  };
}

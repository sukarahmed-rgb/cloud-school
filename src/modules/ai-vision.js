// @ts-check
// Describing an uploaded image.
import { ctx } from './ai-tutor-context.js';

export async function analyzeImageWithGemini() {
  if (!ctx) {
    return;
  }
  const uploadedImageBase64 = ctx.getUploadedImageBase64();
  const uploadedImageMime = ctx.getUploadedImageMime();
  if (!uploadedImageBase64) {
    ctx.speak(ctx.__('visionSelectImage'));
    return;
  }

  const responseBox = document.getElementById('vision-response-box');
  responseBox.classList.remove('hidden');
  ctx.showLoading('vision-response-text', ctx.__('loadingVision'));
  ctx.speak(ctx.__('visionAnalyzing'));

  try {
    const description = await ctx.describeImage(uploadedImageBase64, uploadedImageMime);
    document.getElementById('vision-response-text').textContent = description;
    ctx.speak(description);
  } catch (error) {
    ctx.handleError('analyzeImage', error);
    document.getElementById('vision-response-text').textContent = ctx.__('visionError');
  }
}


import { apiFetch } from './api.js';

export async function getUploadConfig() {
  return apiFetch('/api/vendor/upload-config', { auth: true });
}

export async function uploadImageToCloudinary(file, folder = 'items') {
  const cfg = await getUploadConfig();
  if (!cfg?.configured) {
    throw new Error(
      'Cloudinary is not configured yet. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET to server/.env, or paste an image URL.'
    );
  }

  const formData = new FormData();
  formData.append('file', file);

  if (cfg.mode === 'signed') {
    const sig = await apiFetch('/api/vendor/upload-signature', {
      method: 'POST',
      auth: true,
      body: { folder },
    });
    formData.append('api_key', sig.apiKey);
    formData.append('timestamp', String(sig.timestamp));
    formData.append('signature', sig.signature);
    formData.append('folder', sig.folder);

    const res = await fetch(`https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`, {
      method: 'POST',
      body: formData,
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error?.message || 'Cloudinary upload failed');
    }
    return data.secure_url;
  }

  formData.append('upload_preset', cfg.uploadPreset);
  formData.append('folder', `nukkad/${folder}`);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cfg.cloudName}/image/upload`, {
    method: 'POST',
    body: formData,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error?.message || 'Cloudinary upload failed');
  }
  return data.secure_url;
}

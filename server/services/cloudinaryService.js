import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsRoot = path.join(__dirname, '..', 'uploads');

export const isCloudinaryConfigured = () =>
  Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  );

export const configureCloudinary = () => {
  if (!isCloudinaryConfigured()) return false;
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  return true;
};

export const saveLocalCertificatePDF = async (pdfBuffer, { userId, batchId, fileName }) => {
  const relativeDir = path.join('certificates', String(userId), String(batchId));
  const absoluteDir = path.join(uploadsRoot, relativeDir);
  await fs.promises.mkdir(absoluteDir, { recursive: true });

  const absoluteFilePath = path.join(absoluteDir, fileName);
  await fs.promises.writeFile(absoluteFilePath, pdfBuffer);

  const webRelativePath = `/uploads/certificates/${encodeURIComponent(String(userId))}/${encodeURIComponent(String(batchId))}/${encodeURIComponent(fileName)}`;
  return {
    localFilePath: absoluteFilePath,
    localUrl: webRelativePath,
  };
};

export const readSavedCertificatePDF = async ({ userId, batchId, fileName, localFilePath }) => {
  if (localFilePath && fs.existsSync(localFilePath)) {
    const buffer = await fs.promises.readFile(localFilePath);
    if (buffer.length) return buffer;
  }

  if (!userId || !batchId || !fileName) return null;
  const absoluteFilePath = path.join(uploadsRoot, 'certificates', String(userId), String(batchId), fileName);
  if (!fs.existsSync(absoluteFilePath)) return null;
  const buffer = await fs.promises.readFile(absoluteFilePath);
  return buffer.length ? buffer : null;
};

export const uploadCertificatePDF = async (pdfBuffer, { userId, batchId, fileName }) => {
  // Always save locally first as reliable backup & quick access
  const { localFilePath, localUrl } = await saveLocalCertificatePDF(pdfBuffer, {
    userId,
    batchId,
    fileName,
  });

  if (!isCloudinaryConfigured()) {
    return {
      secure_url: localUrl,
      public_id: '',
      filePath: localUrl,
      local_path: localFilePath,
      isLocal: true,
    };
  }

  try {
    configureCloudinary();
    const folder = `certiflow-ai/${userId}/${batchId}`;
    const publicId = fileName.replace(/\.pdf$/i, '');

    const cloudinaryResult = await new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder,
          public_id: publicId,
          resource_type: 'image',
          format: 'pdf',
          type: 'upload',
        },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      );
      uploadStream.end(pdfBuffer);
    });

    return {
      secure_url: cloudinaryResult.secure_url,
      public_id: cloudinaryResult.public_id,
      filePath: cloudinaryResult.secure_url,
      local_path: localFilePath,
      isLocal: false,
    };
  } catch (error) {
    const detail = error?.message || String(error);
    const permissionDenied = error?.http_code === 403 || /missing permissions|forbidden/i.test(detail);
    console.warn(
      permissionDenied
        ? `[Storage] Cloudinary refused the upload (${detail}). The API key cannot create files. The certificate is being served by this app at ${localUrl}`
        : `[Storage] Cloudinary upload failed (${detail}). The certificate is being served by this app at ${localUrl}`
    );
    return {
      secure_url: localUrl,
      public_id: '',
      filePath: localUrl,
      local_path: localFilePath,
      isLocal: true,
    };
  }
};

export const downloadCertificatePDF = async (targetUrl) => {
  if (!targetUrl) {
    throw new Error('No certificate URL provided');
  }

  // Check if it's a local upload path or localhost URL
  const isLocalUpload =
    targetUrl.startsWith('/uploads/') ||
    targetUrl.startsWith('uploads/') ||
    targetUrl.includes('localhost:5000/uploads/') ||
    targetUrl.includes('127.0.0.1:5000/uploads/') ||
    targetUrl.includes('localhost:5173/uploads/') ||
    targetUrl.includes('127.0.0.1:5173/uploads/');

  if (isLocalUpload) {
    const uploadPathPart = targetUrl.split('/uploads/')[1] || targetUrl.replace(/^uploads[/\\]/, '');
    const decodedPath = decodeURIComponent(uploadPathPart);
    const localDiskPath = path.join(uploadsRoot, decodedPath);

    if (fs.existsSync(localDiskPath)) {
      return await fs.promises.readFile(localDiskPath);
    }
  }

  // If local file path directly
  if (fs.existsSync(targetUrl)) {
    return await fs.promises.readFile(targetUrl);
  }

  // Otherwise try remote fetch (e.g. Cloudinary)
  try {
    const response = await fetch(targetUrl);
    if (!response.ok) {
      throw new Error(`HTTP error ${response.status}: ${response.statusText}`);
    }
    return Buffer.from(await response.arrayBuffer());
  } catch (err) {
    // If remote fetch fails, check if we have any fallback in local uploads matching the filename
    const filename = path.basename(decodeURIComponent(targetUrl));
    const findFile = (dir) => {
      if (!fs.existsSync(dir)) return null;
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          const res = findFile(full);
          if (res) return res;
        } else if (entry.name === filename) {
          return full;
        }
      }
      return null;
    };

    const foundPath = findFile(uploadsRoot);
    if (foundPath) {
      return await fs.promises.readFile(foundPath);
    }

    throw new Error(`Failed to download certificate: ${err.message}`);
  }
};

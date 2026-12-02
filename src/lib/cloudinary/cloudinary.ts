import { v2 as cloudinary } from "cloudinary";

export const MAX_UPLOAD_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

function configureCloudinary() {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

/**
 * Validates that an uploaded file buffer is genuinely a PDF (checks magic header %PDF-)
 * and within size limits.
 */
export function validatePdfBuffer(
  buffer: Buffer,
  mimeType: string,
  fileName: string
): { valid: true } | { valid: false; error: string } {
  if (buffer.byteLength === 0) {
    return { valid: false, error: "Uploaded file is empty." };
  }

  if (buffer.byteLength > MAX_UPLOAD_SIZE_BYTES) {
    return {
      valid: false,
      error: "File exceeds the maximum allowed size of 10 MB.",
    };
  }

  const lowerName = fileName.toLowerCase();
  const isPdfMime =
    mimeType === "application/pdf" ||
    mimeType === "application/x-pdf" ||
    (mimeType === "application/octet-stream" && lowerName.endsWith(".pdf"));

  if (!isPdfMime && !lowerName.endsWith(".pdf")) {
    return {
      valid: false,
      error: "Only PDF (.pdf) documents are permitted.",
    };
  }

  // Verify %PDF- magic bytes (allow optional leading whitespace/BOM within first 16 bytes)
  const headerSlice = buffer.subarray(0, 16).toString("latin1");
  if (!headerSlice.includes("%PDF-")) {
    return {
      valid: false,
      error: "Invalid file signature. Please upload a valid PDF file.",
    };
  }

  return { valid: true };
}

export async function uploadPdfToCloudinary(
  buffer: Buffer,
  folder: string,
  originalFilename: string
): Promise<{ url: string; publicId: string }> {
  if (!isCloudinaryConfigured()) {
    throw new Error(
      "Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in .env.local."
    );
  }

  configureCloudinary();

  const sanitizedBase = originalFilename
    .replace(/\.pdf$/i, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .slice(0, 60);

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: `smart-academics-planner/${folder}`,
        resource_type: "raw",
        format: "pdf",
        public_id: `${sanitizedBase || "document"}-${Date.now()}`,
        use_filename: false,
        unique_filename: true,
      },
      (error, result) => {
        if (error || !result) {
          reject(
            new Error(error?.message || "Failed to upload file to Cloudinary.")
          );
          return;
        }
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      }
    );

    uploadStream.end(buffer);
  });
}

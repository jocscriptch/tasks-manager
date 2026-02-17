import imageCompression from "browser-image-compression";

export interface CompressionOptions {
  maxSizeMB?: number;
  maxWidthOrHeight?: number;
  useWebWorker?: boolean;
  onProgress?: (progress: number) => void;
}

export const compressImage = async (
  file: File,
  options?: CompressionOptions,
): Promise<File> => {
  const defaultOptions = {
    maxSizeMB: 0.5, // Max 500KB
    maxWidthOrHeight: 1920,
    useWebWorker: true,
    initialQuality: 0.8,
    fileType: "image/webp", // Convert to WebP for better compression
    onProgress: options?.onProgress,
  };

  try {
    const compressedFile = await imageCompression(file, {
      ...defaultOptions,
      ...options,
    });

    // Create improved file with original name but new extension/type if changed
    return new File(
      [compressedFile],
      file.name.replace(/\.[^/.]+$/, "") + ".webp",
      {
        type: "image/webp",
        lastModified: Date.now(),
      },
    );
  } catch (error) {
    console.error("Image compression failed:", error);
    throw error;
  }
};

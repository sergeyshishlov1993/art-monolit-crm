import axios from "axios";
import { ApiUrl } from "@/services/api";
import type { S3PresignedUrlRequest, S3PresignedUrlResponse } from "@/types/api";

// Загрузка файла в S3 по одноразовой ссылке с бэка. Возвращает публичный url и ключ для заказа.
export async function uploadToS3(file: Blob, fileName: string, onProgress?: (share: number) => void) {
  const { data } = await axios.post<S3PresignedUrlResponse>(`${ApiUrl}/api/s3-presigned-url`, {
    fileName,
  } satisfies S3PresignedUrlRequest);
  await axios.put(data.presignedUrl, file, {
    headers: { "Content-Type": file.type || "application/octet-stream" }, // у PSD браузер часто не знает тип
    onUploadProgress: (event) => onProgress && event.total && onProgress(event.loaded / event.total),
  });
  return { url: data.fileUrl, key: data.fileKey };
}

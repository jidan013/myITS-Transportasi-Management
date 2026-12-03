import api from "@/lib/axios";
import axios from "axios";

export interface SopDocument {
  id: number;
  name: string;
  description: string | null;
  file_path: string;
  file_name: string;
  file_size: string | null;
  file_type: "pdf" | "docx";
  status: "AKTIF" | "REVIEW" | "DIARSIPKAN";
  download_url: string;
  created_at: string;
  updated_at: string;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  total?: number;
}

export const getSopDocuments = async (): Promise<SopDocument[]> => {
  const res = await api.get<ApiResponse<SopDocument[]>>("/v1/sop");
  return res.data.data;
};

export const uploadSopDocument = async (formData: FormData): Promise<SopDocument> => {
  try {
    const res = await api.post<ApiResponse<SopDocument>>("/v1/sop", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    console.log("Upload success:", res.data);
    return res.data.data;
  } catch (err) {
    console.error("=== Upload Error ===");
    if (axios.isAxiosError(err)) {
      console.error("Status:", err.response?.status);
      console.error("Response data:", err.response?.data);
      console.error("Error message:", err.message);
      
      // Tampilkan error dari server
      const responseData = err.response?.data;
      if (responseData) {
        if (responseData.errors) {
          const errorMessages = Object.values(responseData.errors).flat().join(', ');
          throw new Error(`Validasi gagal: ${errorMessages}`);
        }
        if (responseData.message) {
          throw new Error(responseData.message);
        }
      }
    }
    throw err;
  }
};

export const updateSopDocument = async (id: number, formData: FormData): Promise<SopDocument> => {
  try {
    const res = await api.post<ApiResponse<SopDocument>>(`/v1/sop/${id}`, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return res.data.data;
  } catch (err) {
    if (axios.isAxiosError(err) && err.response) {
      const errors = err.response.data?.errors;
      const firstError = errors ? Object.values(errors).flat()[0] : null;
      throw new Error((firstError as string) ?? err.response.data?.message ?? "Update gagal");
    }
    throw err;
  }
};

export const deleteSopDocument = async (id: number): Promise<void> => {
  await api.delete(`/v1/sop/${id}`);
};

export const downloadSopDocument = (doc: SopDocument): void => {
  window.open(doc.download_url, "_blank");
};
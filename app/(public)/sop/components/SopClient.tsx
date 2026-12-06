
"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileText,
  ClipboardList,
  Phone,
  Shield,
  UploadCloud,
  CheckCircle2,
  LayoutGrid,
  List,
  TrendingUp,
  Clock,
  AlertTriangle,
  Download,
  FileSpreadsheet,
  FileBadge,
  Search,
  X,
  Upload,
  Pencil,
  Trash2,
  Plus,
  Loader2,
  RefreshCw,
} from "lucide-react";

import { getAdminMe } from "@/lib/services/auth-service";
import {
  getSopDocuments,
  uploadSopDocument,
  updateSopDocument,
  deleteSopDocument,
  downloadSopDocument,
  type SopDocument,
} from "@/lib/services/sop-service";

// ============================================================
// ITS DESIGN SYSTEM
// ============================================================

const COLORS = {
  primary: "#013C9E",
  primaryDark: "#002B70",
  primaryLight: "#EAF1FF",
  secondary: "#0756C9",
  accent: "#FFBD07",
  background: "#F5F7FB",
};

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

type StatusType = "AKTIF" | "REVIEW" | "DIARSIPKAN";

const categories = [
  {
    label: "Standard Operating Procedures",
    icon: FileText,
  },
  // {
  //   label: "Protokol Pemeliharaan",
  //   icon: ClipboardList,
  // },
  // {
  //   label: "Kontak Darurat",
  //   icon: Phone,
  // },
  // {
  //   label: "Legal & Asuransi",
  //   icon: Shield,
  // },
];

const statusStyle: Record<StatusType, string> = {
  AKTIF: "bg-emerald-50 text-emerald-700 border-emerald-200",
  REVIEW: "bg-amber-50 text-amber-700 border-amber-200",
  DIARSIPKAN: "bg-gray-100 text-gray-500 border-gray-200",
};

const statusDot: Record<StatusType, string> = {
  AKTIF: "bg-emerald-500",
  REVIEW: "bg-amber-500",
  DIARSIPKAN: "bg-gray-400",
};

const statusLabel: Record<StatusType, string> = {
  AKTIF: "Aktif",
  REVIEW: "Review",
  DIARSIPKAN: "Diarsipkan",
};

function formatDate(date: string) {
  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "-";

  return parsed.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function fileIcon(type: string) {
  if (type?.toLowerCase() === "pdf") {
    return <FileBadge className="w-5 h-5 text-red-500" />;
  }

  return <FileSpreadsheet className="w-5 h-5 text-blue-600" />;
}

// ============================================================
// SHARED COMPONENTS
// ============================================================

function StatusBadge({ status }: { status: StatusType }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-full border ${statusStyle[status]}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${statusDot[status]}`} />
      {statusLabel[status]}
    </span>
  );
}

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  color = "blue",
}: {
  title: string;
  value: string | number;
  description: string;
  icon: React.ElementType;
  color?: "blue" | "green" | "amber";
}) {
  const styles = {
    blue: "bg-blue-50 text-blue-700",
    green: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
  };

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold text-gray-500">{title}</p>
          <p className="text-2xl font-bold text-gray-900 mt-2">{value}</p>
          <p className="text-xs text-gray-400 mt-1">{description}</p>
        </div>

        <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${styles[color]}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
}

function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-5 text-center">
      <div className="w-16 h-16 rounded-2xl bg-blue-50 flex items-center justify-center mb-4">
        <FileText className="w-8 h-8 text-blue-300" />
      </div>
      <h3 className="font-bold text-gray-800">{title}</h3>
      <p className="text-sm text-gray-400 mt-1 max-w-sm">{description}</p>
    </div>
  );
}

// ============================================================
// UPLOAD / EDIT MODAL
// ============================================================

function UploadModal({
  onClose,
  onSaved,
  editDoc,
}: {
  onClose: () => void;
  onSaved: (doc: SopDocument) => void;
  editDoc?: SopDocument | null;
}) {
  const [name, setName] = React.useState(editDoc?.name ?? "");
  const [description, setDescription] = React.useState(
    editDoc?.description ?? ""
  );
  const [status, setStatus] = React.useState<StatusType>(
    editDoc?.status ?? "AKTIF"
  );
  const [file, setFile] = React.useState<File | null>(null);
  const [dragging, setDragging] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const inputRef = React.useRef<HTMLInputElement>(null);

  const validateFile = (selectedFile: File) => {
    const allowedTypes = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/msword",
    ];

    const allowedExtensions = [".pdf", ".docx", ".doc"];
    const extension = selectedFile.name
      .substring(selectedFile.name.lastIndexOf("."))
      .toLowerCase();

    if (
      !allowedTypes.includes(selectedFile.type) &&
      !allowedExtensions.includes(extension)
    ) {
      setError("Format file harus PDF, DOC, atau DOCX.");
      return false;
    }

    if (selectedFile.size > 20 * 1024 * 1024) {
      setError("Ukuran file maksimal 20 MB.");
      return false;
    }

    setError(null);
    setFile(selectedFile);
    return true;
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);

    const selectedFile = e.dataTransfer.files?.[0];

    if (selectedFile) validateFile(selectedFile);
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];

    if (selectedFile) validateFile(selectedFile);
    e.target.value = "";
  };

  const handleSave = async () => {
    if (!name.trim()) {
      setError("Nama dokumen wajib diisi.");
      return;
    }

    if (!editDoc && !file) {
      setError("Silakan pilih file dokumen terlebih dahulu.");
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const formData = new FormData();

      formData.append("name", name.trim());
      formData.append("description", description.trim());
      formData.append("status", status);

      if (file) {
        formData.append("file", file);
      }

      const saved = editDoc
        ? await updateSopDocument(editDoc.id, formData)
        : await uploadSopDocument(formData);

      onSaved(saved);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat menyimpan dokumen."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/50 backdrop-blur-sm p-4"
      onClick={saving ? undefined : onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 20 }}
        className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
              Manajemen Dokumen
            </p>
            <h2 className="text-lg font-bold text-gray-900 mt-1">
              {editDoc ? "Edit Dokumen" : "Upload Dokumen Baru"}
            </h2>
          </div>

          <button
            onClick={onClose}
            disabled={saving}
            className="p-2 rounded-lg hover:bg-gray-100 transition disabled:opacity-50"
            aria-label="Tutup modal"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
          {/* Upload Area */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              File Dokumen {!editDoc && <span className="text-red-500">*</span>}
            </label>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              onClick={() => inputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition ${
                dragging
                  ? "border-blue-600 bg-blue-50"
                  : "border-gray-200 hover:border-blue-500 hover:bg-blue-50/50"
              }`}
            >
              <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center mx-auto mb-3">
                <Upload className="w-6 h-6 text-blue-600" />
              </div>

              {file ? (
                <>
                  <p className="text-sm font-bold text-blue-700 break-all">
                    {file.name}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    {(file.size / (1024 * 1024)).toFixed(2)} MB
                  </p>
                </>
              ) : editDoc ? (
                <>
                  <p className="text-sm font-semibold text-gray-700">
                    Klik untuk mengganti file
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    File saat ini: {editDoc.file_name}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    Penggantian file bersifat opsional
                  </p>
                </>
              ) : (
                <>
                  <p className="text-sm font-semibold text-gray-700">
                    Drag & drop file di sini
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    atau klik untuk memilih file
                  </p>
                  <p className="text-xs text-gray-400 mt-2">
                    PDF, DOC, DOCX · Maksimal 20 MB
                  </p>
                </>
              )}

              <input
                ref={inputRef}
                type="file"
                accept=".pdf,.docx,.doc"
                hidden
                onChange={handleFile}
              />
            </div>
          </div>

          {/* Name */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Nama Dokumen <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={150}
              placeholder="Contoh: SOP_Peminjaman_Kendaraan"
              className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm text-gray-800 outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Deskripsi
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              maxLength={500}
              placeholder="Tuliskan penjelasan singkat mengenai dokumen..."
              className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm text-gray-800 outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition resize-none"
            />
          </div>

          {/* Status */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Status Dokumen
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as StatusType)}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm text-gray-800 outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition bg-white"
            >
              <option value="AKTIF">Aktif</option>
              <option value="REVIEW">Review</option>
              <option value="DIARSIPKAN">Diarsipkan</option>
            </select>
          </div>

          {error && (
            <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              {error}
            </div>
          )}
        </div>

        <div className="flex gap-3 px-6 pb-6">
          <button
            onClick={onClose}
            disabled={saving}
            className="flex-1 py-3 border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50 transition disabled:opacity-50"
          >
            Batal
          </button>

          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 py-3 bg-[#013C9E] hover:bg-[#002B70] text-white rounded-xl text-sm font-bold transition disabled:opacity-60 flex items-center justify-center gap-2 shadow-lg shadow-blue-900/15"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Menyimpan...
              </>
            ) : (
              <>
                <UploadCloud className="w-4 h-4" />
                {editDoc ? "Simpan Perubahan" : "Upload Dokumen"}
              </>
            )}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ============================================================
// DOWNLOAD MODAL
// ============================================================

function DownloadModal({
  doc,
  onClose,
}: {
  doc: SopDocument;
  onClose: () => void;
}) {
  const [downloading, setDownloading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleDownload = async () => {
    setDownloading(true);
    setError(null);

    try {
      await downloadSopDocument(doc);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal mengunduh dokumen."
      );
    } finally {
      setDownloading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/50 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 20 }}
        className="bg-white rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
              File Dokumen
            </p>
            <h2 className="text-lg font-bold text-gray-900 mt-1">
              Unduh Dokumen
            </h2>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-gray-100 transition"
            aria-label="Tutup modal"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="p-6">
          <p className="text-sm text-gray-600 mb-4">
            Kamu akan mengunduh dokumen berikut:
          </p>

          <div className="flex items-center gap-3 p-4 border border-gray-200 rounded-xl">
            <div className="w-11 h-11 rounded-xl bg-blue-50 flex items-center justify-center shrink-0">
              {fileIcon(doc.file_type)}
            </div>

            <div className="min-w-0">
              <p className="text-sm font-bold text-gray-800 break-words">
                {doc.name}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {doc.file_type.toUpperCase()} · {doc.file_size ?? "-"}
              </p>
            </div>
          </div>

          {error && (
            <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg p-3 mt-4">
              {error}
            </p>
          )}

          <button
            onClick={handleDownload}
            disabled={downloading}
            className="w-full mt-5 py-3 bg-[#013C9E] hover:bg-[#002B70] text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition disabled:opacity-60"
          >
            {downloading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Menyiapkan File...
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                Unduh Sekarang
              </>
            )}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ============================================================
// DELETE CONFIRMATION MODAL
// ============================================================

function DeleteModal({
  doc,
  onClose,
  onConfirm,
}: {
  doc: SopDocument;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}) {
  const [deleting, setDeleting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleConfirm = async () => {
    setDeleting(true);
    setError(null);

    try {
      await onConfirm();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menghapus dokumen."
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/50 backdrop-blur-sm p-4"
      onClick={deleting ? undefined : onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 20 }}
        className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-12 h-12 rounded-2xl bg-red-50 flex items-center justify-center mb-4">
          <Trash2 className="w-6 h-6 text-red-600" />
        </div>

        <h2 className="text-lg font-bold text-gray-900">
          Hapus Dokumen?
        </h2>

        <p className="text-sm text-gray-500 mt-2 leading-relaxed">
          Apakah kamu yakin ingin menghapus{" "}
          <span className="font-bold text-gray-800">{doc.name}</span>?
          Dokumen yang dihapus tidak dapat dikembalikan.
        </p>

        {error && (
          <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg p-3 mt-4">
            {error}
          </p>
        )}

        <div className="flex gap-3 mt-6">
          <button
            onClick={onClose}
            disabled={deleting}
            className="flex-1 py-3 border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50 transition"
          >
            Batal
          </button>

          <button
            onClick={handleConfirm}
            disabled={deleting}
            className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition disabled:opacity-60"
          >
            {deleting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Menghapus...
              </>
            ) : (
              "Ya, Hapus"
            )}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ============================================================
// MAIN SOP PAGE
// ============================================================

export default function SopContentPage() {
  const [view, setView] = React.useState<"grid" | "list">("list");
  const [query, setQuery] = React.useState("");
  const [activeCategory, setActiveCategory] = React.useState(0);

  const [documents, setDocuments] = React.useState<SopDocument[]>([]);
  const [loadingDocs, setLoadingDocs] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const [isAdmin, setIsAdmin] = React.useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = React.useState(true);

  const [showUpload, setShowUpload] = React.useState(false);
  const [editDoc, setEditDoc] = React.useState<SopDocument | null>(null);
  const [downloadDoc, setDownloadDoc] = React.useState<SopDocument | null>(null);
  const [deleteDoc, setDeleteDoc] = React.useState<SopDocument | null>(null);

  // ----------------------------------------------------------
  // AUTHENTICATION
  // ----------------------------------------------------------

  React.useEffect(() => {
    let mounted = true;

    const checkAdmin = async () => {
      try {
        await getAdminMe();

        if (mounted) setIsAdmin(true);
      } catch {
        if (mounted) setIsAdmin(false);
      } finally {
        if (mounted) setIsCheckingAuth(false);
      }
    };

    checkAdmin();

    return () => {
      mounted = false;
    };
  }, []);

  // ----------------------------------------------------------
  // FETCH DOCUMENTS
  // ----------------------------------------------------------

  
// ----------------------------------------------------------
// FETCH DOCUMENTS
// ----------------------------------------------------------

const loadDocuments = React.useCallback(async () => {
  setLoadingDocs(true);
  setLoadError(null);

  try {
    const data = await getSopDocuments();
    setDocuments(data);
  } catch (err) {
    setLoadError(
      err instanceof Error
        ? err.message
        : "Tidak dapat memuat dokumen SOP."
    );
  } finally {
    setLoadingDocs(false);
  }
}, []);

// Initial fetch
React.useEffect(() => {
  let cancelled = false;

  const fetchInitialDocuments = async () => {
    try {
      const data = await getSopDocuments();

      if (!cancelled) {
        setDocuments(data);
        setLoadError(null);
      }
    } catch (err) {
      if (!cancelled) {
        setLoadError(
          err instanceof Error
            ? err.message
            : "Tidak dapat memuat dokumen SOP."
        );
      }
    } finally {
      if (!cancelled) {
        setLoadingDocs(false);
      }
    }
  };

  void fetchInitialDocuments();

  return () => {
    cancelled = true;
  };
}, []);


  // ----------------------------------------------------------
  // HANDLERS
  // ----------------------------------------------------------

  const handleSaved = (doc: SopDocument) => {
    setDocuments((previous) => {
      const exists = previous.some((item) => item.id === doc.id);

      if (exists) {
        return previous.map((item) =>
          item.id === doc.id ? doc : item
        );
      }

      return [doc, ...previous];
    });

    setShowUpload(false);
    setEditDoc(null);
  };

  const handleDelete = async () => {
    if (!deleteDoc) return;

    await deleteSopDocument(deleteDoc.id);

    setDocuments((previous) =>
      previous.filter((item) => item.id !== deleteDoc.id)
    );

    setDeleteDoc(null);
  };

  const openEdit = (doc: SopDocument) => {
    setEditDoc(doc);
    setShowUpload(true);
  };

  const closeUpload = () => {
    setShowUpload(false);
    setEditDoc(null);
  };

  // ----------------------------------------------------------
  // FILTER AND STATISTICS
  // ----------------------------------------------------------

  const filtered = React.useMemo(() => {
    const keyword = query.trim().toLowerCase();

    if (!keyword) return documents;

    return documents.filter(
      (doc) =>
        doc.name.toLowerCase().includes(keyword) ||
        (doc.description ?? "").toLowerCase().includes(keyword) ||
        doc.file_name.toLowerCase().includes(keyword)
    );
  }, [documents, query]);

  const latestDoc = React.useMemo(() => {
    return [...documents].sort(
      (a, b) =>
        new Date(b.updated_at).getTime() -
        new Date(a.updated_at).getTime()
    )[0];
  }, [documents]);

  const activeCount = documents.filter(
    (doc) => doc.status === "AKTIF"
  ).length;

  const reviewCount = documents.filter(
    (doc) => doc.status === "REVIEW"
  ).length;

  const archivedCount = documents.filter(
    (doc) => doc.status === "DIARSIPKAN"
  ).length;

  // ----------------------------------------------------------
  // RENDER
  // ----------------------------------------------------------

  return (
    <div className="min-h-screen bg-[#F5F7FB] font-sans px-4 sm:px-6 lg:px-8 py-7">
      <div className="max-w-7xl mx-auto">

        {/* ================================================== */}
        {/* HEADER */}
        {/* ================================================== */}

        <motion.div
          initial="hidden"
          animate="visible"
          variants={fadeUp}
          className="relative overflow-hidden rounded-2xl mb-7 shadow-lg"
          style={{
            background:
              "linear-gradient(120deg, #002B70 0%, #013C9E 55%, #1766C5 100%)",
          }}
        >
          <div className="absolute -right-16 -top-24 w-80 h-80 rounded-full bg-white/[0.05]" />
          <div className="absolute right-44 -bottom-24 w-64 h-64 rounded-full bg-white/[0.05]" />
          <div className="absolute right-0 bottom-0 w-full h-1 bg-[#FFBD07]" />

          <div className="relative z-10 px-6 sm:px-9 py-9 sm:py-11">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/15 text-blue-100 text-xs font-semibold mb-4">
                  <Shield className="w-3.5 h-3.5" />
                 myITS Transportasi Management
                </div>

                <h1 className="text-2xl sm:text-3xl font-bold text-white leading-tight">
                  Prosedur Operasional Standar Kendaraan
                </h1>

                <p className="text-blue-100/80 text-sm leading-relaxed mt-3 max-w-xl">
                  Pusat informasi dan dokumentasi prosedur operasional,
                  pemeliharaan armada, serta panduan pengelolaan kendaraan
                  dinas ITS secara terpusat.
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                {!isCheckingAuth && isAdmin && (
                  <button
                    onClick={() => setShowUpload(true)}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#FFBD07] hover:bg-[#F2AE00] text-[#172033] font-bold text-sm shadow-lg transition"
                  >
                    <UploadCloud className="w-4 h-4" />
                    Upload Dokumen
                  </button>
                )}

                <div className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white text-sm font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                  Dokumentasi SOP
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* ================================================== */}
        {/* STATISTICS */}
        {/* ================================================== */}

        <motion.div
          initial="hidden"
          animate="visible"
          variants={{
            hidden: { opacity: 0 },
            visible: {
              opacity: 1,
              transition: { staggerChildren: 0.07 },
            },
          }}
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-7"
        >
          <motion.div variants={fadeUp}>
            <StatCard
              title="Total Dokumen"
              value={documents.length}
              description="Seluruh dokumen tersimpan"
              icon={FileText}
              color="blue"
            />
          </motion.div>

          <motion.div variants={fadeUp}>
            <StatCard
              title="Dokumen Aktif"
              value={activeCount}
              description="Dokumen yang berlaku"
              icon={CheckCircle2}
              color="green"
            />
          </motion.div>

          <motion.div variants={fadeUp}>
            <StatCard
              title="Dalam Review"
              value={reviewCount}
              description="Dokumen menunggu peninjauan"
              icon={Clock}
              color="amber"
            />
          </motion.div>

          <motion.div variants={fadeUp}>
            <StatCard
              title="Diarsipkan"
              value={archivedCount}
              description="Dokumen tidak aktif"
              icon={ClipboardList}
              color="blue"
            />
          </motion.div>
        </motion.div>

        {/* ================================================== */}
        {/* MAIN CONTENT */}
        {/* ================================================== */}

        <div className="flex flex-col lg:flex-row gap-6">

          {/* SIDEBAR */}
          <motion.aside
            initial={{ opacity: 0, x: -15 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4 }}
            className="lg:w-64 shrink-0"
          >
            <div className="bg-white border border-gray-200 rounded-2xl p-4 shadow-sm">
              <div className="px-2 mb-3">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                  Navigasi Dokumen
                </p>
                <h2 className="text-base font-bold text-gray-900 mt-1">
                  Kategori
                </h2>
              </div>

              <div className="space-y-1">
                {categories.map((category, index) => {
                  const Icon = category.icon;
                  const active = activeCategory === index;

                  return (
                    <button
                      key={category.label}
                      onClick={() => setActiveCategory(index)}
                      className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-left transition ${
                        active
                          ? "bg-blue-50 text-[#013C9E] border border-blue-100"
                          : "text-gray-600 hover:bg-gray-50 border border-transparent"
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          active ? "text-[#013C9E]" : "text-gray-400"
                        }`}
                      />

                      <span
                        className={`text-xs leading-relaxed ${
                          active ? "font-bold" : "font-medium"
                        }`}
                      >
                        {category.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 pt-5 border-t border-gray-100">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-bold text-gray-600">
                    Ringkasan Dokumen
                  </p>
                  <FileText className="w-4 h-4 text-blue-600" />
                </div>

                <div className="bg-blue-50 rounded-xl p-3">
                  <p className="text-2xl font-bold text-[#013C9E]">
                    {documents.length}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Dokumen tersimpan dalam sistem
                  </p>
                </div>

                <div className="mt-4 space-y-3">
                  {(["AKTIF", "REVIEW", "DIARSIPKAN"] as const).map(
                    (status) => {
                      const count = documents.filter(
                        (doc) => doc.status === status
                      ).length;

                      return (
                        <div
                          key={status}
                          className="flex items-center justify-between"
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className={`w-2 h-2 rounded-full ${statusDot[status]}`}
                            />
                            <span className="text-xs text-gray-500">
                              {statusLabel[status]}
                            </span>
                          </div>

                          <span className="text-xs font-bold text-gray-800">
                            {count}
                          </span>
                        </div>
                      );
                    }
                  )}
                </div>
              </div>
            </div>
          </motion.aside>

          {/* DOCUMENT AREA */}
          <motion.main
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="flex-1 min-w-0"
          >
            {/* TITLE AND SEARCH */}
            <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4 mb-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
                  Pusat Dokumentasi
                </p>

                <h2 className="text-xl font-bold text-gray-900 mt-1">
                  {categories[activeCategory].label}
                </h2>

                <p className="text-xs text-gray-400 mt-1">
                  Daftar dokumen dan informasi prosedur operasional.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 sm:flex-none">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Cari dokumen..."
                    className="w-full sm:w-56 pl-9 pr-3 py-2.5 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 transition"
                  />
                </div>

                <button
                  onClick={loadDocuments}
                  disabled={loadingDocs}
                  title="Refresh dokumen"
                  className="p-2.5 bg-white border border-gray-200 rounded-xl text-gray-500 hover:text-[#013C9E] hover:border-blue-300 transition disabled:opacity-50"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${loadingDocs ? "animate-spin" : ""}`}
                  />
                </button>

                {!isCheckingAuth && isAdmin && (
                  <button
                    onClick={() => setShowUpload(true)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#013C9E] hover:bg-[#002B70] text-white rounded-xl text-sm font-bold shadow-sm transition"
                  >
                    <Plus className="w-4 h-4" />
                    Tambah
                  </button>
                )}

                <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-xl p-1">
                  <button
                    onClick={() => setView("list")}
                    aria-label="Tampilan daftar"
                    className={`p-2 rounded-lg transition ${
                      view === "list"
                        ? "bg-[#013C9E] text-white"
                        : "text-gray-400 hover:bg-gray-100"
                    }`}
                  >
                    <List className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => setView("grid")}
                    aria-label="Tampilan grid"
                    className={`p-2 rounded-lg transition ${
                      view === "grid"
                        ? "bg-[#013C9E] text-white"
                        : "text-gray-400 hover:bg-gray-100"
                    }`}
                  >
                    <LayoutGrid className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* DOCUMENT CONTAINER */}
            <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">

              {loadingDocs ? (
                <div className="flex flex-col items-center justify-center py-20">
                  <Loader2 className="w-8 h-8 text-[#013C9E] animate-spin" />
                  <p className="text-sm text-gray-500 mt-3">
                    Memuat dokumen...
                  </p>
                </div>
              ) : loadError ? (
                <div className="py-16 px-5 text-center">
                  <div className="w-14 h-14 rounded-2xl bg-red-50 flex items-center justify-center mx-auto mb-4">
                    <AlertTriangle className="w-7 h-7 text-red-500" />
                  </div>

                  <h3 className="font-bold text-gray-800">
                    Gagal Memuat Dokumen
                  </h3>

                  <p className="text-sm text-gray-500 mt-2">
                    {loadError}
                  </p>

                  <button
                    onClick={loadDocuments}
                    className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 bg-[#013C9E] text-white rounded-xl text-sm font-semibold hover:bg-[#002B70] transition"
                  >
                    <RefreshCw className="w-4 h-4" />
                    Coba Lagi
                  </button>
                </div>
              ) : filtered.length === 0 ? (
                <EmptyState
                  title={
                    query
                      ? "Dokumen Tidak Ditemukan"
                      : "Belum Ada Dokumen"
                  }
                  description={
                    query
                      ? "Coba gunakan kata kunci pencarian yang berbeda."
                      : "Belum terdapat dokumen yang tersimpan dalam sistem."
                  }
                />
              ) : view === "list" ? (
                /* TABLE VIEW */
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-100">
                        <th className="text-left px-5 py-4 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                          Nama Dokumen
                        </th>
                        <th className="text-left px-4 py-4 text-[10px] font-bold uppercase tracking-wider text-gray-400 whitespace-nowrap">
                          Diperbarui
                        </th>
                        <th className="text-left px-4 py-4 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                          Ukuran
                        </th>
                        <th className="text-left px-4 py-4 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                          Status
                        </th>
                        <th className="text-center px-4 py-4 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                          Aksi
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-100">
                      {filtered.map((doc) => (
                        <tr
                          key={doc.id}
                          className="hover:bg-blue-50/40 transition-colors group"
                        >
                          <td className="px-5 py-4 min-w-[250px]">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 shrink-0 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-center">
                                {fileIcon(doc.file_type)}
                              </div>

                              <div className="min-w-0">
                                <p className="font-bold text-gray-800 text-sm group-hover:text-[#013C9E] transition break-words">
                                  {doc.name}
                                </p>

                                <p className="text-xs text-gray-400 mt-1 line-clamp-1">
                                  {doc.description || "Tidak ada deskripsi"}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-4 py-4 text-xs text-gray-500 whitespace-nowrap">
                            {formatDate(doc.updated_at)}
                          </td>

                          <td className="px-4 py-4 text-xs text-gray-500 whitespace-nowrap">
                            {doc.file_size ?? "-"}
                          </td>

                          <td className="px-4 py-4">
                            <StatusBadge status={doc.status} />
                          </td>

                          <td className="px-4 py-4">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                onClick={() => setDownloadDoc(doc)}
                                title="Unduh dokumen"
                                className="p-2 rounded-lg text-gray-400 hover:bg-blue-50 hover:text-[#013C9E] transition"
                              >
                                <Download className="w-4 h-4" />
                              </button>

                              {isAdmin && (
                                <>
                                  <button
                                    onClick={() => openEdit(doc)}
                                    title="Edit dokumen"
                                    className="p-2 rounded-lg text-gray-400 hover:bg-amber-50 hover:text-amber-600 transition"
                                  >
                                    <Pencil className="w-4 h-4" />
                                  </button>

                                  <button
                                    onClick={() => setDeleteDoc(doc)}
                                    title="Hapus dokumen"
                                    className="p-2 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-600 transition"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                /* GRID VIEW */
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 p-5">
                  {filtered.map((doc) => (
                    <div
                      key={doc.id}
                      className="group border border-gray-200 rounded-2xl p-4 hover:border-blue-300 hover:shadow-md transition-all"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="w-11 h-11 rounded-xl bg-blue-50 flex items-center justify-center shrink-0">
                          {fileIcon(doc.file_type)}
                        </div>

                        <StatusBadge status={doc.status} />
                      </div>

                      <div className="mt-4 min-h-[85px]">
                        <h3 className="text-sm font-bold text-gray-800 group-hover:text-[#013C9E] transition line-clamp-2">
                          {doc.name}
                        </h3>

                        <p className="text-xs text-gray-400 mt-2 line-clamp-2">
                          {doc.description || "Tidak ada deskripsi"}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-3 mt-3 border-t border-gray-100">
                        <div>
                          <p className="text-[10px] text-gray-400">
                            Diperbarui
                          </p>
                          <p className="text-xs font-semibold text-gray-600 mt-0.5">
                            {formatDate(doc.updated_at)}
                          </p>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => setDownloadDoc(doc)}
                            title="Unduh"
                            className="p-2 rounded-lg text-gray-400 hover:bg-blue-50 hover:text-[#013C9E] transition"
                          >
                            <Download className="w-4 h-4" />
                          </button>

                          {isAdmin && (
                            <>
                              <button
                                onClick={() => openEdit(doc)}
                                title="Edit"
                                className="p-2 rounded-lg text-gray-400 hover:bg-amber-50 hover:text-amber-600 transition"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>

                              <button
                                onClick={() => setDeleteDoc(doc)}
                                title="Hapus"
                                className="p-2 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-600 transition"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* TABLE FOOTER */}
            {!loadingDocs && !loadError && filtered.length > 0 && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1 mt-3">
                <p className="text-xs text-gray-400">
                  Menampilkan{" "}
                  <span className="font-bold text-gray-700">
                    {filtered.length}
                  </span>{" "}
                  dari{" "}
                  <span className="font-bold text-gray-700">
                    {documents.length}
                  </span>{" "}
                  dokumen
                </p>

                <p className="text-xs text-gray-400">
                    myITS Transportasi Management
                </p>
              </div>
            )}
          </motion.main>
        </div>

        {/* ================================================== */}
        {/* BOTTOM INFORMATION */}
        {/* ================================================== */}

        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
          className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-7"
        >
          {/* Latest Document */}
          <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center">
                <Clock className="w-4 h-4 text-[#013C9E]" />
              </div>

              <div>
                <p className="text-sm font-bold text-gray-800">
                  Pembaruan Terbaru
                </p>
                <p className="text-xs text-gray-400">
                  Dokumen terakhir diperbarui
                </p>
              </div>
            </div>

            {latestDoc ? (
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {fileIcon(latestDoc.file_type)}

                  <div className="min-w-0">
                    <p className="text-sm font-bold text-gray-800 truncate">
                      {latestDoc.name}
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      {formatDate(latestDoc.updated_at)}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setDownloadDoc(latestDoc)}
                  className="shrink-0 text-xs font-bold text-[#013C9E] hover:underline"
                >
                  Unduh
                </button>
              </div>
            ) : (
              <p className="text-sm text-gray-400">
                Belum ada dokumen tersedia.
              </p>
            )}
          </div>

          {/* System Status */}
          <div className="relative overflow-hidden bg-[#013C9E] rounded-2xl p-5 shadow-lg">
            <div className="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-white/[0.05]" />

            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-[#FFBD07] flex items-center justify-center">
                  <Shield className="w-5 h-5 text-[#172033]" />
                </div>

                <div>
                  <p className="text-xs text-blue-200 font-semibold">
                      myITS Transportasi Management
                  </p>
                  <h3 className="text-sm font-bold text-white">
                    Status Dokumentasi
                  </h3>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-2xl font-bold text-white">
                    {documents.length}
                  </p>
                  <p className="text-xs text-blue-200 mt-1">
                    Total dokumen dalam sistem
                  </p>
                </div>

                <div className="text-right">
                  <div className="flex items-center gap-2 justify-end">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    <span className="text-xs text-white font-semibold">
                      Sistem Dokumentasi
                    </span>
                  </div>

                  <p className="text-[10px] text-blue-200 mt-1">
                    Data berdasarkan dokumen yang dimuat
                  </p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* ================================================== */}
      {/* MODALS */}
      {/* ================================================== */}

      <AnimatePresence>
        {showUpload && (
          <UploadModal
            onClose={closeUpload}
            onSaved={handleSaved}
            editDoc={editDoc}
          />
        )}

        {downloadDoc && (
          <DownloadModal
            doc={downloadDoc}
            onClose={() => setDownloadDoc(null)}
          />
        )}

        {deleteDoc && (
          <DeleteModal
            doc={deleteDoc}
            onClose={() => setDeleteDoc(null)}
            onConfirm={handleDelete}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

import { FileText, Loader2, Upload, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useDropzone } from "react-dropzone";
import { toast } from "sonner";

import { ProcessingStatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { api, type ClaimFile } from "@/lib/api";
import { cn, humanize } from "@/lib/utils";

const accepted = {
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/heic": [".heic"],
  "image/heif": [".heif"],
  "application/pdf": [".pdf"]
};

export function FileUploadDropzone({
  claimId,
  files,
  onUploaded,
  onDeleted
}: {
  claimId: string;
  files: ClaimFile[];
  onUploaded: () => void;
  onDeleted: () => void;
}) {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: accepted,
    maxSize: 50 * 1024 * 1024,
    onDrop: (acceptedFiles, rejected) => {
      if (rejected.length) toast.error("Some files were rejected by type or size limits");
      setSelectedFiles(acceptedFiles);
    }
  });

  const previews = useMemo(
    () =>
      selectedFiles.map((file) => ({
        file,
        url: file.type.startsWith("image/") ? URL.createObjectURL(file) : null
      })),
    [selectedFiles]
  );

  useEffect(() => {
    return () => {
      previews.forEach((preview) => {
        if (preview.url) URL.revokeObjectURL(preview.url);
      });
    };
  }, [previews]);

  async function upload() {
    if (!selectedFiles.length) return;
    setUploading(true);
    setUploadProgress(0);
    try {
      await api.uploadFiles(claimId, selectedFiles, setUploadProgress);
      const photoCount = selectedFiles.filter(f => f.type.startsWith("image/")).length;
      if (photoCount > 0) {
        toast.success(`AI analyzing ${photoCount} photos... (est. 15 seconds)`);
      } else {
        toast.success("Files uploaded successfully");
      }
      setSelectedFiles([]);
      onUploaded();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div
        {...getRootProps()}
        className={cn(
          "flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed bg-card p-5 text-center transition-colors",
          isDragActive ? "border-primary bg-primary/5" : "hover:bg-secondary/50"
        )}
      >
        <input {...getInputProps()} />
        <Upload className="mb-3 h-8 w-8 text-primary" />
        <p className="text-sm font-medium">Drop photos or PDFs here</p>
        <p className="mt-1 text-xs text-muted-foreground">Images up to 10MB, PDFs up to 50MB</p>
      </div>

      {selectedFiles.length > 0 && (
        <div className="space-y-3 rounded-lg border bg-card p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            {previews.map(({ file, url }) => (
              <div key={`${file.name}-${file.size}`} className="flex items-center gap-3 rounded-md border p-2">
                {url ? (
                  <img src={url} alt={file.name} className="h-12 w-16 rounded object-cover" />
                ) : (
                  <div className="flex h-12 w-16 items-center justify-center rounded bg-secondary">
                    <FileText className="h-5 w-5 text-muted-foreground" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{file.name}</p>
                  <p className="text-xs text-muted-foreground">{Math.round(file.size / 1024)} KB</p>
                </div>
              </div>
            ))}
          </div>
          {uploading && <Progress value={uploadProgress} />}
          <Button type="button" onClick={upload} disabled={uploading}>
            {uploading && <Loader2 className="h-4 w-4 animate-spin" />}
            Upload
          </Button>
        </div>
      )}

      <div className="space-y-2">
        {files.map((file) => (
          <div key={file.id} className="flex items-center justify-between gap-3 rounded-md border bg-card p-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{file.file_name}</p>
              <p className="text-xs text-muted-foreground">{humanize(file.file_type)}</p>
            </div>
            <div className="flex items-center gap-2">
              <ProcessingStatusBadge status={file.processing_status} />
              <Button
                variant="ghost"
                size="icon"
                type="button"
                aria-label="Remove file"
                onClick={async () => {
                  try {
                    await api.deleteFile(claimId, file.id);
                    toast.success("File removed");
                    onDeleted();
                  } catch (error) {
                    toast.error(error instanceof Error ? error.message : "Could not remove file");
                  }
                }}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

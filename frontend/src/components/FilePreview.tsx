import { FileText } from "lucide-react";
import { useEffect, useState } from "react";

import { API_BASE_URL, api, type ClaimFile } from "@/lib/api";

export function FilePreview({ file, className }: { file: ClaimFile; className?: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const isImage = file.mime_type?.startsWith("image/");

  useEffect(() => {
    if (!isImage || !file.download_url) return undefined;
    let active = true;
    let objectUrl: string | null = null;
    api
      .downloadBlob(file.download_url.startsWith("/") ? file.download_url : file.download_url.replace(API_BASE_URL, ""))
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch(() => setUrl(null));
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [file.download_url, isImage]);

  if (isImage && url) {
    return <img src={url} alt={file.file_name} className={className} />;
  }

  return (
    <div className={className}>
      <div className="flex h-full w-full items-center justify-center bg-secondary text-muted-foreground">
        <FileText className="h-8 w-8" />
      </div>
    </div>
  );
}

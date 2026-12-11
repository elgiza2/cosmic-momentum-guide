import { Download } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

/** Lightbox popup for images and videos: an overlay on top of the current
 *  screen, never a navigation. Escape, the backdrop and the close button
 *  all dismiss it (Radix Dialog). The media itself is shown large; the
 *  caller supplies the object/remote URL and an optional download action. */
export function MediaLightbox({ open, onClose, name, url, mime, onDownload }: {
  open: boolean;
  onClose: () => void;
  name: string;
  url: string;
  mime: string;
  onDownload?: () => void;
}) {
  const isVideo = mime.startsWith("video/");
  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent
        className="max-w-3xl overflow-hidden p-0 [&>button]:right-3 [&>button]:top-3 [&>button]:rounded-full [&>button]:p-2.5"
        aria-describedby={undefined}
      >
        <DialogTitle className="sr-only">{name}</DialogTitle>
        {/* pe-20 reserves the close button's corner so download never sits
            against the X: a clear gap separates the two touch targets. */}
        <div className="flex items-center gap-3 px-5 py-3.5 pe-20">
          <span className="min-w-0 flex-1 truncate text-sm font-medium">{name}</span>
          {onDownload && (
            <Button
              variant="ghost"
              size="icon"
              className="h-11 w-11 shrink-0 rounded-full [&_svg]:size-5"
              aria-label={`Download ${name}`}
              onClick={onDownload}
            >
              <Download />
            </Button>
          )}
        </div>
        <div className="flex max-h-[75vh] items-center justify-center overflow-auto">
          {isVideo
            ? <video controls autoPlay src={url} className="max-h-[75vh] w-full" />
            : <img src={url} alt={name} className="max-h-[75vh] w-auto max-w-full object-contain" />}
        </div>
      </DialogContent>
    </Dialog>
  );
}

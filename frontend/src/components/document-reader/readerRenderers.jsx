import { useEffect, useRef, useState } from "react";
import { AlertCircle } from "lucide-react";
import { safeCancel } from "@/lib/readerUtils";

export function PdfPageCanvas({ pdfDoc, pageNumber, scale, maxWidth, maxHeight, className = "" }) {
  const canvasRef = useRef(null);
  const renderTaskRef = useRef(null);
  const [pageError, setPageError] = useState(false);

  useEffect(() => {
    if (!pdfDoc || !pageNumber || pageNumber < 1 || pageNumber > pdfDoc.numPages) return;
    let cancelled = false;
    setPageError(false);

    (async () => {
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled || !canvasRef.current) return;
        safeCancel(renderTaskRef.current);

        const baseViewport = page.getViewport({ scale: 1 });
        const fitScale = Math.min(
          1.5,
          Math.max(
            0.05,
            Math.min(
              maxWidth ? maxWidth / baseViewport.width : 1.5,
              maxHeight ? maxHeight / baseViewport.height : 1.5,
            ),
          ),
        );
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale: fitScale * scale });
        const canvas = canvasRef.current;

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const task = page.render({ canvasContext: ctx, viewport });
        renderTaskRef.current = task;
        await task.promise;
      } catch (err) {
        if (err?.name !== "RenderingCancelledException") {
          console.warn("PDF page render error:", err);
          if (!cancelled) setPageError(true);
        }
      }
    })();

    return () => {
      cancelled = true;
      safeCancel(renderTaskRef.current);
    };
  }, [pdfDoc, pageNumber, scale, maxWidth, maxHeight]);

  if (pageError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-white text-neutral-500 p-6 min-h-[320px] min-w-[240px] gap-2 ${className}`}
      >
        <AlertCircle className="h-6 w-6" />
        <span className="text-xs text-center">Unable to render page {pageNumber}.</span>
      </div>
    );
  }
  return <canvas ref={canvasRef} className={`block bg-white shadow-sm ${className}`} />;
}

export function DocxPageFrame({
  pageNode,
  pageWidth,
  pageHeight,
  offsetY = 0,
  scale,
  maxWidth,
  maxHeight,
}) {
  const hostRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !pageNode) return;
    const cloned = pageNode.cloneNode(true);
    cloned.style.margin = "0";
    cloned.style.boxShadow = "none";
    host.replaceChildren(cloned);
    return () => host.replaceChildren();
  }, [pageNode]);

  const safeW = pageWidth || 794;
  const safeH = pageHeight || 1123;
  const fitScale = Math.min(maxWidth / safeW, maxHeight / safeH) * scale;

  return (
    <div
      className="bg-white overflow-hidden shrink-0"
      style={{
        width: Math.max(1, Math.floor(safeW * fitScale)),
        height: Math.max(1, Math.floor(safeH * fitScale)),
      }}
    >
      <div
        className="overflow-hidden"
        style={{
          width: safeW,
          height: safeH,
          transform: `scale(${fitScale})`,
          transformOrigin: "top left",
        }}
      >
        <div
          ref={hostRef}
          className="docx-book-frame text-black"
          style={{ width: safeW, transform: offsetY ? `translateY(-${offsetY}px)` : undefined }}
        />
      </div>
    </div>
  );
}

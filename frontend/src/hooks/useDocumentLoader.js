import { useEffect, useState } from "react";
import * as pdfjsLib from "pdfjs-dist";
import { toast } from "sonner";
import { safeDestroy } from "@/lib/readerUtils";

export function useDocumentLoader({ url, isImage, isDocx, isOfficeDoc }) {
  const [pdfDoc, setPdfDoc] = useState(null);
  const [docxPages, setDocxPages] = useState([]);
  const [docxStyles, setDocxStyles] = useState("");
  const [numPages, setNumPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadProgress, setLoadProgress] = useState(null);
  const [pdfFailed, setPdfFailed] = useState(false);
  const [docxFailed, setDocxFailed] = useState(false);
  const [resetKey, setResetKey] = useState(0);

  // Load DOCX
  useEffect(() => {
    if (!url || !isDocx) return;
    let cancelled = false;
    const controller = new AbortController();
    const measureHost = document.createElement("div");
    Object.assign(measureHost.style, {
      position: "fixed",
      left: "-99999px",
      top: "0",
      visibility: "hidden",
      pointerEvents: "none",
    });
    document.body.appendChild(measureHost);

    setLoading(true);
    setLoadProgress(null);
    setDocxFailed(false);
    setDocxPages([]);
    setDocxStyles("");
    setPdfDoc(null);
    setNumPages(0);
    setResetKey((k) => k + 1);

    (async () => {
      try {
        const [{ renderAsync }, res] = await Promise.all([
          import("docx-preview"),
          fetch(url, { signal: controller.signal }),
        ]);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const contentLength = Number(res.headers.get("content-length") || 0);
        let buffer;
        if (contentLength > 0 && res.body?.getReader) {
          const reader = res.body.getReader();
          const chunks = [];
          let received = 0;
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            chunks.push(value);
            received += value.length;
            if (!cancelled)
              setLoadProgress(
                Math.min(99, Math.round((received / contentLength) * 100)),
              );
          }
          const combined = new Uint8Array(received);
          let offset = 0;
          for (const chunk of chunks) {
            combined.set(chunk, offset);
            offset += chunk.length;
          }
          buffer = combined.buffer;
        } else {
          buffer = await res.arrayBuffer();
        }
        if (cancelled) return;

        const styleContainer = document.createElement("div");
        const bodyContainer = document.createElement("div");
        measureHost.append(styleContainer, bodyContainer);

        await renderAsync(buffer, bodyContainer, styleContainer, {
          className: "docx-book-page",
          inWrapper: false,
          breakPages: true,
          ignoreLastRenderedPageBreak: false,
          ignoreWidth: false,
          ignoreHeight: false,
          renderHeaders: true,
          renderFooters: true,
          renderFootnotes: true,
          renderEndnotes: true,
          useBase64URL: true,
        });
        if (cancelled) return;

        const cssText = Array.from(styleContainer.querySelectorAll("style"))
          .map((s) => s.textContent || "")
          .join("\n");
        const rawSections = Array.from(
          bodyContainer.querySelectorAll("section.docx-book-page"),
        );
        const pages = [];

        for (const el of rawSections.length > 0
          ? rawSections
          : [bodyContainer]) {
          const rect = el.getBoundingClientRect();
          const pageWidth = Math.max(
            Math.round(el.offsetWidth || rect.width || 794),
            300,
          );
          const rawHeight = Math.round(
            el.scrollHeight || el.offsetHeight || rect.height || 1123,
          );
          const parsedMinHeight = parseFloat(
            window.getComputedStyle(el).minHeight || "0",
          );
          const expectedH =
            parsedMinHeight >= pageWidth * 1.1 &&
            parsedMinHeight <= pageWidth * 1.6
              ? Math.round(parsedMinHeight)
              : Math.round(pageWidth * 1.414);
          const clonedEl = el.cloneNode(true);

          if (rawHeight > expectedH * 1.15) {
            for (let i = 0; i < Math.ceil(rawHeight / expectedH); i++) {
              pages.push({
                node: clonedEl,
                width: pageWidth,
                height: expectedH,
                offsetY: i * expectedH,
              });
            }
          } else {
            pages.push({
              node: clonedEl,
              width: pageWidth,
              height: Math.max(rawHeight, 200),
              offsetY: 0,
            });
          }
        }

        setDocxStyles(cssText);
        setDocxPages(pages);
        setNumPages(pages.length);
        setLoading(false);
      } catch (err) {
        if (cancelled || err?.name === "AbortError") return;
        console.warn("DOCX book reader load failed:", err);
        toast.info(
          "Book preview unavailable for this file. Opening viewer fallback.",
        );
        setDocxFailed(true);
        setLoading(false);
      } finally {
        measureHost.remove();
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
      measureHost.remove();
    };
  }, [url, isDocx]);

  // Load PDF (Range streaming)
  useEffect(() => {
    if (!url || isImage || isDocx || isOfficeDoc) {
      if (!isDocx) setLoading(false);
      return;
    }
    let cancelled = false;
    let loadingTask = null;
    let loadedDoc = null;
    setLoading(true);
    setLoadProgress(null);
    setPdfFailed(false);
    setDocxFailed(false);
    setPdfDoc(null);
    setDocxPages([]);
    setResetKey((k) => k + 1);

    (async () => {
      try {
        const cdnBase = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version || "6.5.438"}`;
        loadingTask = pdfjsLib.getDocument({
          url,
          withCredentials: false,
          rangeChunkSize: 1024 * 1024,
          disableAutoFetch: true,
          disableStream: false,
          cMapUrl: `${cdnBase}/cmaps/`,
          cMapPacked: true,
          standardFontDataUrl: `${cdnBase}/standard_fonts/`,
          wasmUrl: `${cdnBase}/wasm/`,
        });
        loadingTask.onProgress = ({ loaded, total }) => {
          if (!cancelled && total > 0)
            setLoadProgress(Math.min(100, Math.round((loaded / total) * 100)));
        };
        const doc = await loadingTask.promise;
        if (cancelled) return safeDestroy(doc);
        loadedDoc = doc;
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        setLoading(false);
      } catch (err) {
        if (cancelled) return;
        console.warn("PDF.js streaming load failed:", err);
        setPdfFailed(true);
        setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      safeDestroy(loadedDoc || loadingTask);
    };
  }, [url, isImage, isDocx, isOfficeDoc]);

  return {
    pdfDoc,
    docxPages,
    docxStyles,
    numPages,
    loading,
    loadProgress,
    pdfFailed,
    docxFailed,
    resetKey,
  };
}

import React, { useRef } from "react";
import type { ParsedCsv } from "../../utils/parseCsv.js";
import { parseCsv } from "../../utils/parseCsv.js";
import { parseExcel } from "../../utils/parseExcel.js";
import { colors, spacing, typography, borderRadius } from "../../styles/tokens.js";
import { Card } from "../ui/Card.js";

const CardAny = Card as unknown as React.ComponentType<any>;

const S = {
  dropZone: {
    border: `1px dashed ${colors.lineStrong}`,
    padding: `${spacing[9]} ${spacing[5]}`,
    textAlign: "center" as const,
    cursor: "pointer",
    borderRadius: borderRadius.lg,
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.sm,
    color: colors.inkMute,
    textTransform: "uppercase" as const,
    letterSpacing: typography.letterSpacing.widest,
    minWidth: 0,
    background: colors.paper2,
  } as React.CSSProperties,
  input: { display: "none" as const } as React.CSSProperties,
  error: {
    color: colors.inkSoft,
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.fontSize.sm,
    marginTop: spacing[2] as string,
    textTransform: "uppercase" as const,
    letterSpacing: typography.letterSpacing.widest,
  } as React.CSSProperties,
};

interface FileUploaderProps {
  onParsed: (data: ParsedCsv, fileName: string) => void;
  onJsonLoaded?: (text: string, fileName: string) => void;
}

export function FileUploader({ onParsed, onJsonLoaded }: FileUploaderProps): React.ReactElement {
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = React.useState<string | null>(null);

  const isXlsx = (name: string): boolean => {
    const lower = name.toLowerCase();
    return lower.endsWith(".xlsx");
  };

  const isJson = (name: string): boolean => {
    return name.toLowerCase().endsWith(".json");
  };

  const readFile = (file: File) => {
    setError(null);

    if (file.size > 10 * 1024 * 1024) {
      setError("File exceeds 10MB limit");
      return;
    }

    const json = isJson(file.name);
    const xlsx = isXlsx(file.name);

    if (json) {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          JSON.parse(reader.result as string);
        } catch {
          setError("JSON parse error");
          return;
        }
        if (onJsonLoaded) {
          onJsonLoaded(reader.result as string, file.name);
        }
      };
      reader.onerror = () => {
        setError("Failed to read file");
      };
      reader.readAsText(file, "utf-8");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      try {
        let parsed: ParsedCsv;
        if (xlsx) {
          parsed = parseExcel(reader.result as ArrayBuffer);
        } else {
          parsed = parseCsv(reader.result as string);
        }

        if (parsed.headers.length === 0) {
          setError("File has no headers");
          return;
        }

        onParsed(parsed, file.name);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Parse error");
      }
    };
    reader.onerror = () => {
      setError("Failed to read file");
    };
    if (xlsx) {
      reader.readAsArrayBuffer(file);
    } else {
      reader.readAsText(file, "utf-8");
    }
  };

  const handleFileChange = () => {
    const input = fileRef.current;
    if (!input) return;
    const file = input.files?.[0];
    if (file) {
      readFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) {
      readFile(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  return React.createElement(CardAny, { title: "UPLOAD SOURCE FILE" },
    React.createElement("div", {
      style: S.dropZone,
      onClick: () => fileRef.current?.click(),
      onDrop: handleDrop,
      onDragOver: handleDragOver,
    }, "Drop CSV, Excel, or JSON file here or click to select"),
    React.createElement("input", {
      ref: fileRef,
      type: "file",
      accept: ".csv,.xlsx,.json",
      style: S.input,
      onChange: handleFileChange,
    }),
    error !== null && React.createElement("div", { style: S.error }, error),
  );
}

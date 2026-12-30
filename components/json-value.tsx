import type { ReactNode } from "react";

import { humanizeKey } from "@/lib/format";

/**
 * Generic, safe JSON renderer.
 *
 * - Recursively renders every field of an arbitrary JSON-like value: strings,
 *   numbers, booleans, null, arrays, and nested objects.
 * - Never produces "[object Object]"; nested objects/arrays always recurse.
 * - All values are rendered as text nodes (React escapes them), so JSON is
 *   never injected as HTML.
 * - Guards against pathological nesting depth and non-plain objects.
 */

const MAX_DEPTH = 8;

function renderPrimitive(value: string | number | boolean | null): ReactNode {
  if (value === null) {
    return <span className="font-mono text-[13px] italic text-slate-500">null</span>;
  }

  if (typeof value === "boolean") {
    return (
      <span className="font-mono text-[13px] font-semibold text-violet-300">
        {String(value)}
      </span>
    );
  }

  if (typeof value === "number") {
    return (
      <span className="font-mono text-[13px] text-amber-200">{String(value)}</span>
    );
  }

  if (value === "") {
    return <span className="font-mono text-[13px] italic text-slate-500">&quot;&quot;</span>;
  }

  return (
    <span className="break-words font-mono text-[13px] text-cyan-200">
      {value}
    </span>
  );
}

function renderArray(items: unknown[], depth: number): ReactNode {
  if (items.length === 0) {
    return <span className="font-mono text-[13px] text-slate-500">[]</span>;
  }

  return (
    <ol className="mt-1 space-y-1.5 border-l border-white/10 pl-3">
      {items.map((item, index) => (
        <li key={index} className="flex min-w-0 gap-2">
          <span className="shrink-0 font-mono text-[11px] leading-5 text-slate-500">
            [{index}]
          </span>
          <div className="min-w-0 flex-1">{renderValue(item, depth + 1)}</div>
        </li>
      ))}
    </ol>
  );
}

function renderObject(entries: [string, unknown][], depth: number): ReactNode {
  if (entries.length === 0) {
    return <span className="font-mono text-[13px] text-slate-500">{}</span>;
  }

  return (
    <dl className="mt-1 space-y-2.5 rounded-xl border border-white/5 bg-white/[0.02] p-3">
      {entries.map(([key, value]) => (
        <div
          key={key}
          className="grid grid-cols-1 gap-0.5 sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)] sm:items-start sm:gap-3"
        >
          <dt className="break-words text-xs font-semibold uppercase tracking-wide text-slate-400 sm:pt-0.5">
            {humanizeKey(key)}
          </dt>
          <dd className="min-w-0 text-sm leading-relaxed text-slate-100">
            {renderValue(value, depth + 1)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function renderValue(value: unknown, depth: number): ReactNode {
  if (depth > MAX_DEPTH) {
    return (
      <span className="font-mono text-[13px] italic text-slate-500">
        (nested value truncated)
      </span>
    );
  }

  if (value === null) return renderPrimitive(null);

  const valueType = typeof value;

  if (valueType === "string" || valueType === "number" || valueType === "boolean") {
    return renderPrimitive(value as string | number | boolean);
  }

  if (Array.isArray(value)) {
    return renderArray(value, depth);
  }

  if (valueType === "object") {
    const prototype = Object.getPrototypeOf(value) as object | null;
    const isPlainObject = prototype === Object.prototype || prototype === null;

    if (!isPlainObject) {
      // Date, Error, class instances, etc. — render as text rather than recursing.
      return (
        <span className="break-words font-mono text-[13px] text-cyan-200">
          {String(value)}
        </span>
      );
    }

    return renderObject(Object.entries(value as Record<string, unknown>), depth);
  }

  // undefined, symbol, function, bigint — never expected from JSON, handled safely.
  return (
    <span className="font-mono text-[13px] italic text-slate-500">
      {String(value)}
    </span>
  );
}

export default function JsonValue({ value }: { value: unknown }) {
  return <>{renderValue(value, 0)}</>;
}
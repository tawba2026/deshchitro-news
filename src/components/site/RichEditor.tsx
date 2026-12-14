import { useEffect, useRef } from "react";
import { Bold, Italic, Heading2, List, ListOrdered, Quote, Link2 } from "lucide-react";

export function RichEditor({ value, onChange }: { value: string; onChange: (html: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ref.current && ref.current.innerHTML !== value) ref.current.innerHTML = value;
  }, [value]);
  const cmd = (c: string, arg?: string) => {
    document.execCommand(c, false, arg);
    if (ref.current) onChange(ref.current.innerHTML);
    ref.current?.focus();
  };
  const tools = [
    { icon: Bold, label: "Bold", run: () => cmd("bold") },
    { icon: Italic, label: "Italic", run: () => cmd("italic") },
    { icon: Heading2, label: "Heading", run: () => cmd("formatBlock", "h2") },
    { icon: List, label: "List", run: () => cmd("insertUnorderedList") },
    { icon: ListOrdered, label: "Numbered list", run: () => cmd("insertOrderedList") },
    { icon: Quote, label: "Quote", run: () => cmd("formatBlock", "blockquote") },
    { icon: Link2, label: "Link", run: () => { const u = prompt("লিংক দিন"); if (u) cmd("createLink", u); } },
  ];
  return (
    <div className="rounded-sm border border-input">
      <div className="flex flex-wrap gap-1 border-b border-input bg-secondary p-1">
        {tools.map((t) => (
          <button key={t.label} type="button" aria-label={t.label} onMouseDown={(e) => e.preventDefault()} onClick={t.run} className="rounded-sm p-2 hover:bg-background"><t.icon className="h-4 w-4" /></button>
        ))}
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => cmd("formatBlock", "p")} className="rounded-sm px-2 text-sm hover:bg-background">¶</button>
      </div>
      <div ref={ref} contentEditable suppressContentEditableWarning aria-label="খবরের মূল লেখা" onInput={(e) => onChange(e.currentTarget.innerHTML)} className="article-body min-h-64 p-4 outline-hidden" />
    </div>
  );
}

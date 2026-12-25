"use client";
import { useState } from "react";
import type { Block, Source } from "@/lib/schema";
import katex from "katex";
import hljs from "highlight.js/lib/common";
import { Copy, ExternalLink, Check } from "lucide-react";
import { StudyBoxplot, StudyChart, StudyHeatmap } from "./study-chart";
function Code({ block }: { block: Extract<Block,{type:"code"}> }) {
  const [copied,setCopied] = useState(false);
  const highlighted = hljs.getLanguage(block.language) ? hljs.highlight(block.code, { language: block.language }).value : null;
  return <div className="code-block"><div className="code-toolbar"><span>{block.language}</span><button onClick={async () => {await navigator.clipboard.writeText(block.code);setCopied(true);setTimeout(()=>setCopied(false),1800);}}>{copied ? <Check size={15}/> : <Copy size={15}/>} {copied ? "Copied" : "Copy"}</button></div><pre>{highlighted ? <code dangerouslySetInnerHTML={{__html: highlighted}}/> : <code>{block.code}</code>}</pre></div>;
}
export function RichContent({ blocks }: { blocks: Block[] }) {
  return <div className="rich-content">{blocks.map((b,i) => {
    switch(b.type) {
      case "paragraph": return <p key={i}>{b.text}</p>;
      case "list": { const Tag = b.ordered ? "ol" : "ul"; return <Tag key={i}>{b.items.map((item,j)=><li key={j}>{item}</li>)}</Tag>; }
      case "table": return <div className="table-scroll" key={i}><table><thead><tr>{b.headers.map((h,j)=><th key={j} scope="col">{h}</th>)}</tr></thead><tbody>{b.rows.map((r,j)=><tr key={j}>{r.map((c,k)=><td key={k}>{c}</td>)}</tr>)}</tbody></table></div>;
      case "code": return <Code key={i} block={b}/>;
      case "math": return <div className="math-scroll" key={i} dangerouslySetInnerHTML={{__html:katex.renderToString(b.latex,{displayMode:true,throwOnError:false,trust:false,strict:"warn"})}}/>;
      case "chart": return <StudyChart key={i} block={b}/>;
      case "heatmap": return <StudyHeatmap key={i} block={b}/>;
      case "boxplot": return <StudyBoxplot key={i} block={b}/>;
      case "image": return <a className="source-link" href={b.url} target="_blank" rel="noopener noreferrer" key={i}>{b.alt}<ExternalLink size={13}/></a>;
    }
  })}</div>;
}
export function SourceLinks({ sources, url }: { sources: Source[]; url?: string }) {
  return <div className="source-references">{sources.map((source, index) => {
    const timestampLink = url && source.timestamp !== undefined ? new URL(url) : undefined;
    timestampLink?.searchParams.set("t", String(source.timestamp));
    const href = source.url ?? timestampLink?.toString();
    return <div key={index}><span>{source.reference}</span>{href && <a href={href} target="_blank" rel="noopener noreferrer">{source.url ? "Open source" : "Revisit this explanation"} <ExternalLink size={12}/></a>}</div>;
  })}</div>;
}

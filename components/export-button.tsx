"use client";
import { useState } from "react";
import { Download, LoaderCircle } from "lucide-react";
import { flushProgress } from "@/lib/client-progress";

export function ExportButton() {
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  async function download() {
    setBusy(true);
    setMessage("");
    try {
      await flushProgress();
      const response=await fetch("/api/export",{cache:"no-store"});
      if(!response.ok)throw new Error("Export failed");
      const url=URL.createObjectURL(await response.blob());
      const link=document.createElement("a");
      link.href=url;
      link.download="recue-export.json";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
      setMessage("Backup downloaded.");
    } catch {
      setMessage("Backup could not be downloaded. Try again.");
    } finally {
      setBusy(false);
    }
  }
  return <div className="export-control"><button className="export-button" onClick={download} disabled={busy} title="Download your videos, flashcards, quizzes and progress as JSON" aria-label="Export learning backup">{busy?<LoaderCircle size={18} className="export-spinner"/>:<Download size={18}/>}<span>{busy?"Exporting…":"Export backup"}</span></button>{message&&<span className="export-message" role="status">{message}<button aria-label="Dismiss export message" onClick={()=>setMessage("")}>×</button></span>}</div>;
}

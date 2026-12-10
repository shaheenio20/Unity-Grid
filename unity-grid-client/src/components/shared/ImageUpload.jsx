import { useEffect, useRef, useState } from "react";

const MAX_BYTES = 1024 * 1024;
export default function ImageUpload({ label, value, onChange, publicNotice = false }) {
  const inputRef = useRef(null);
  const readerRef = useRef(null);
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);
  useEffect(() => () => { if (readerRef.current?.readyState === FileReader.LOADING) readerRef.current.abort(); }, []);
  const choose = (event) => {
    if (readerRef.current?.readyState === FileReader.LOADING) readerRef.current.abort();
    setReading(false);
    const file = event.target.files?.[0];
    setError("");
    if (!file) { event.target.setCustomValidity(""); return; }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || !file.size || file.size > MAX_BYTES) {
      event.target.value = ""; event.target.setCustomValidity("Choose a JPEG, PNG or WebP image up to 1 MB."); setError("Choose a JPEG, PNG or WebP image up to 1 MB."); return;
    }
    const input = event.target;
    input.setCustomValidity("Please wait for the image to finish loading.");
    setReading(true);
    const reader = new FileReader();
    readerRef.current = reader;
    reader.onload = () => { input.setCustomValidity(""); onChange(reader.result); setReading(false); };
    reader.onerror = () => { input.setCustomValidity("Could not read this image. Choose another file."); setError("Could not read this image. Choose another file."); setReading(false); };
    reader.readAsDataURL(file);
  };
  const remove = () => { if (inputRef.current) { inputRef.current.value = ""; inputRef.current.setCustomValidity(""); } setError(""); onChange(""); };
  return <div><label className="block text-xs font-bold text-slate-700 mb-1.5">{label}<input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={choose} className="mt-2 w-full rounded-xl border border-slate-200 p-2.5 text-xs"/></label><p className="text-xs text-slate-500">JPEG, PNG or WebP · up to 1 MB{publicNotice ? " · visible on the public ledger" : ""}</p>{reading && <p role="status" className="mt-2 text-xs text-slate-500">Preparing image…</p>}{error && <p role="alert" className="mt-2 text-xs text-red-600">{error}</p>}{value && <div className="mt-3 flex items-center gap-3"><img src={value} alt={`${label} preview`} className="h-16 w-20 rounded-xl border border-slate-200 bg-white object-contain"/><button type="button" disabled={reading} onClick={remove} className="text-xs font-bold text-red-600">Remove image</button></div>}</div>;
}

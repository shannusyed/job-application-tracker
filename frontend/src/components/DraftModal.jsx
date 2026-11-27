import { useState } from "react";
import { apiRequest } from "../api";
import DraftModal from "../components/DraftModal";

const BACKGROUND_KEY = "aboutMe";

function DraftModal({ application, onClose }) {
  const [type, setType] = useState("cover_letter");
  const [tone, setTone] = useState("professional");
  const [background, setBackground] = useState(() => {
    try {
      return localStorage.getItem(BACKGROUND_KEY) || "";
    } catch {
      return "";
    }
  });
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [draftTarget, setDraftTarget] = useState(null);
  const [copied, setCopied] = useState(false);

  async function handleGenerate() {
    setError("");
    setCopied(false);
    setLoading(true);
    try {
      try {
        localStorage.setItem(BACKGROUND_KEY, background);
      } catch {
        // saving is optional, ignore failures
      }
      const data = await apiRequest("/ai/draft", {
        method: "POST",
        body: JSON.stringify({
          applicationId: application.id,
          type,
          tone,
          background,
        }),
      });
      setText(data.text);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setError("Could not copy automatically. Select the text and press Ctrl + C.");
    }
  }

  const inputClass = "w-full border border-slate-300 rounded-lg p-2.5 text-sm";

  return (
    <div
      className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl shadow-lg p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-start mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-800">✉️ AI draft</h2>
            <p className="text-sm text-slate-500">
              {application.role} at {application.company}
            </p>
          </div>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-800 text-xl leading-none">
            ×
          </button>
        </div>

        {error && (
          <p className="bg-red-50 text-red-600 text-sm p-3 rounded-lg mb-3">{error}</p>
        )}

        <div className="grid grid-cols-2 gap-3 mb-3">
          <select value={type} onChange={(e) => setType(e.target.value)} className={inputClass}>
            <option value="cover_letter">Cover letter</option>
            <option value="follow_up">Follow-up email</option>
          </select>
          <select value={tone} onChange={(e) => setTone(e.target.value)} className={inputClass}>
            <option value="professional">Professional</option>
            <option value="friendly">Friendly</option>
            <option value="confident">Confident</option>
          </select>
        </div>

        <label className="text-sm font-medium text-slate-700">
          About you (skills, projects, education)
        </label>
        <textarea
          value={background}
          onChange={(e) => setBackground(e.target.value)}
          maxLength={3000}
          rows={3}
          placeholder="e.g. Final-year B.Tech student. Built a full-stack job tracker with React, Node and PostgreSQL."
          className={`${inputClass} mt-1`}
        />
        <p className="text-xs text-slate-500 mt-1 mb-3">
          Sent to the AI provider to write the draft and remembered in this browser only. Don't include phone numbers or addresses.
        </p>

        <button
          onClick={handleGenerate}
          disabled={loading}
          className="bg-indigo-600 text-white text-sm font-medium rounded-lg px-4 py-2 hover:bg-indigo-700 disabled:opacity-50"
        >
          {loading ? "Writing..." : text ? "Regenerate" : "Generate draft"}
        </button>

        {text && (
          <div className="mt-4">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={12}
              className={inputClass}
            />
            <div className="flex items-center gap-3 mt-2">
              <button
                onClick={handleCopy}
                className="bg-slate-200 hover:bg-slate-300 text-sm rounded-lg px-4 py-2"
              >
                {copied ? "Copied ✓" : "Copy"}
              </button>
              <p className="text-xs text-slate-500">
                AI can make mistakes. Read and edit before sending.
              </p>
            </div>
          </div>
        )}
      </div>
            {draftTarget && (
        <DraftModal
          application={draftTarget}
          onClose={() => setDraftTarget(null)}
        />
      )}
    </div>
  );
}

export default DraftModal;
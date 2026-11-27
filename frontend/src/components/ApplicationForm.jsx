import { useState } from "react";
import { apiRequest } from "../api";

const EMPTY = {
  company: "",
  role: "",
  status: "Applied",
  job_link: "",
  salary: "",
  notes: "",
  applied_date: "",
};

function ApplicationForm({ onAdd }) {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const [posting, setPosting] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [aiMessage, setAiMessage] = useState("");

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleAnalyze() {
    setError("");
    setAiMessage("");
    setAnalyzing(true);
    try {
      const result = await apiRequest("/ai/analyze", {
        method: "POST",
        body: JSON.stringify({ text: posting }),
      });

      // Put the extra details (summary, location, skills) into notes
      const noteParts = [];
      if (result.summary) noteParts.push(result.summary);
      if (result.location) noteParts.push(`Location: ${result.location}`);
      if (Array.isArray(result.skills) && result.skills.length > 0) {
        noteParts.push(`Skills: ${result.skills.join(", ")}`);
      }

      setForm((prev) => ({
        ...prev,
        company: result.company ? String(result.company).slice(0, 150) : prev.company,
        role: result.role ? String(result.role).slice(0, 150) : prev.role,
        salary: result.salary ? String(result.salary).slice(0, 50) : prev.salary,
        notes: noteParts.length > 0 ? noteParts.join("\n") : prev.notes,
      }));
      setAiMessage("Filled from the job description. Please review before saving.");
    } catch (err) {
      setError(err.message);
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await onAdd(form);
      setForm(EMPTY);
      setPosting("");
      setAiMessage("");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const inputClass = "w-full border border-slate-300 rounded-lg p-2.5 text-sm";

  return (
    <form onSubmit={handleSubmit} className="bg-white p-5 rounded-xl shadow-sm mb-6">
      <h2 className="font-semibold text-slate-800 mb-3">Add a new application</h2>

      {error && (
        <p className="bg-red-50 text-red-600 text-sm p-3 rounded-lg mb-3">{error}</p>
      )}

      {/* AI helper */}
      <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-3 mb-4">
        <label className="text-sm font-medium text-indigo-900">
          ✨ Paste a job description and let AI fill the form
        </label>
        <textarea
          value={posting}
          onChange={(e) => setPosting(e.target.value)}
          placeholder="Paste the full job posting here..."
          rows={4}
          className={`${inputClass} mt-2 bg-white`}
        />
        <div className="flex items-center gap-3 mt-2">
          <button
            type="button"
            onClick={handleAnalyze}
            disabled={analyzing || posting.trim().length < 50}
            className="bg-indigo-600 text-white text-sm font-medium rounded-lg px-4 py-2 hover:bg-indigo-700 disabled:opacity-50"
          >
            {analyzing ? "Analyzing..." : "Analyze with AI"}
          </button>
          {aiMessage && <span className="text-sm text-indigo-800">{aiMessage}</span>}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <input name="company" placeholder="Company *" value={form.company} onChange={handleChange} className={inputClass} />
        <input name="role" placeholder="Role *" value={form.role} onChange={handleChange} className={inputClass} />
        <select name="status" value={form.status} onChange={handleChange} className={inputClass}>
          <option>Applied</option>
          <option>Interview</option>
          <option>Offer</option>
          <option>Rejected</option>
        </select>
        <input name="job_link" placeholder="Job link" value={form.job_link} onChange={handleChange} className={inputClass} />
        <input name="salary" placeholder="Salary (e.g. 12 LPA)" value={form.salary} onChange={handleChange} className={inputClass} />
        <input name="applied_date" type="date" value={form.applied_date} onChange={handleChange} className={inputClass} />
      </div>

      <textarea
        name="notes"
        placeholder="Notes"
        value={form.notes}
        onChange={handleChange}
        rows={3}
        className={`${inputClass} mt-3`}
      />

      <button
        type="submit"
        disabled={saving}
        className="mt-3 bg-blue-600 text-white text-sm font-medium rounded-lg px-4 py-2 hover:bg-blue-700 disabled:opacity-50"
      >
        {saving ? "Saving..." : "Add application"}
      </button>
    </form>
  );
}

export default ApplicationForm;
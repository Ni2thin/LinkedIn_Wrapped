import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowUpRight, LockKeyhole, X } from "lucide-react";
import { profileStatKeys, readProfileRecap, type ProfileRecap } from "../lib/profile-recap";
import { activityLabels } from "../lib/slides";

export function ProfileDialog({ open, onClose, onRecap }: { open: boolean; onClose: () => void; onRecap: (recap: ProfileRecap) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
    if (!open && dialog.current?.open) dialog.current.close();
  }, [open]);

  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const recap = readProfileRecap(new FormData(event.currentTarget));
      event.currentTarget.reset();
      setError("");
      dialog.current?.close();
      onRecap(recap);
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Check the details you entered.");
    }
  }

  return <dialog ref={dialog} className="modal profile-modal" aria-labelledby="profile-title" onClose={() => { setError(""); onClose(); }}>
    <div className="modal-heading flex items-start justify-between gap-4">
      <div><p className="micro">Quick recap</p><h2 id="profile-title">Create a <em>manual recap.</em></h2></div>
      <form method="dialog"><button type="submit" className="close-label">Close <X size={15}/></button></form>
    </div>
    <p className="profile-intro" id="profile-instructions">Your profile link appears in the recap. Add at least one highlight or activity total to tell your story.</p>
    <form className="profile-form" aria-describedby="profile-instructions" onSubmit={create} onChange={() => { if (error) setError(""); }}>
      <label>LinkedIn profile URL<input name="profile" type="text" inputMode="url" placeholder="linkedin.com/in/your-name" maxLength={400} required autoComplete="url"/></label>
      <div className="profile-fields">
        <label>Name on your card <span>(optional)</span><input type="text" name="name" maxLength={72} placeholder="Your name" autoComplete="name"/></label>
        <label>Recap year<select name="year" defaultValue={2026}>{Array.from({ length: 24 }, (_, i) => 2026 - i).map((year) => <option key={year}>{year}</option>)}</select></label>
      </div>
      <label>One highlight<textarea name="highlight" rows={2} maxLength={180} placeholder="The moment that made your year"/></label>
      <fieldset>
        <legend className="micro">Totals for the year</legend>
        <div className="profile-counts">
          {profileStatKeys.map((key) => <label key={key}>{activityLabels[key]}<input name={key} type="text" inputMode="numeric" maxLength={11} placeholder="—"/></label>)}
        </div>
      </fieldset>
      {error && <p className="import-status" data-error="true" role="alert">{error}</p>}
      <div className="profile-form-footer flex flex-wrap items-center gap-3">
        <button className="pill pill-primary" type="submit">Make my recap <ArrowUpRight size={17}/></button>
        <p className="import-note flex items-center gap-2"><LockKeyhole size={15}/> Your entries stay in this tab.</p>
      </div>
    </form>
  </dialog>;
}

import { matchupName } from "./call-library.js?rev=84";
import { downloadText } from "./download.js?rev=25";
import { BACKUP_FILE_LIMIT, BackupRollbackError, mergePlaybookBackup, serializePlaybookBackup } from "./playbook-backup.js?rev=84";

const $ = id => document.getElementById(id);
const restoreNotice = "blitz-board-restore-notice";
const entries = count => count + (count === 1 ? " saved entry" : " saved entries");

export function mountPlaybookBackup({ snapshot, workspace, restore, show, notify }) {
  const dialog = $("library-backup-dialog");
  const status = $("library-backup-status");
  const review = $("library-backup-review");
  const useWorkspace = $("restore-backup-workspace");
  const apply = $("apply-library-backup");
  let loaded = null;
  let request = 0;

  function clearReview() {
    loaded = null;
    review.hidden = true;
    useWorkspace.checked = false;
  }

  function updateReview() {
    apply.disabled = !loaded || !(loaded.merged.added || loaded.merged.workspace && useWorkspace.checked);
  }

  function showReview(raw, merged) {
    loaded = { raw, merged };
    $("library-backup-summary").textContent = entries(merged.added) + " to add. Existing entries keep their IDs and content.";
    const imported = merged.workspace;
    $("restore-backup-workspace-option").hidden = !imported;
    if (imported) {
      const count = imported.drive?.entries.length ?? 0;
      const detail = imported.drive ? count + (count === 1 ? " recorded snap" : " recorded snaps") : "Empty drive";
      $("library-backup-workspace-summary").textContent = matchupName(imported.draft) + " · " + detail;
    }
    review.hidden = false;
    updateReview();
  }

  function download(includeWorkspace) {
    const name = includeWorkspace ? "blitz-board-workspace.json" : "blitz-board-backup.json";
    const data = serializePlaybookBackup(snapshot().library, includeWorkspace ? workspace() : undefined);
    downloadText(name, data, "application/json");
    status.textContent = includeWorkspace ? "Workspace backup ready." : "Playbook backup ready.";
  }

  $("open-library-backup").addEventListener("click", () => {
    clearReview();
    status.textContent = "";
    show("library-backup-dialog");
  });
  dialog.addEventListener("close", () => {
    request++;
    clearReview();
  });
  $("export-library-backup").addEventListener("click", () => download(false));
  $("export-workspace-backup").addEventListener("click", () => download(true));
  $("import-library-backup").addEventListener("click", () => $("library-backup-file").click());
  $("cancel-library-backup").addEventListener("click", () => {
    clearReview();
    status.textContent = "Restore canceled.";
    $("import-library-backup").focus();
  });
  useWorkspace.addEventListener("change", updateReview);
  $("library-backup-file").addEventListener("change", async event => {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    const selected = ++request;
    clearReview();
    if (file.size > BACKUP_FILE_LIMIT) {
      status.textContent = "Choose a Blitz Board backup up to 32 MB.";
      return;
    }
    status.textContent = "Reading backup…";
    try {
      const raw = JSON.parse(await file.text());
      if (selected !== request || !dialog.open) return;
      const merged = mergePlaybookBackup(raw, snapshot().library);
      if (merged) {
        status.textContent = "";
        showReview(raw, merged);
      } else status.textContent = "Cannot restore this backup. Check the file, run-edge settings and 32-profile limit.";
    } catch {
      if (selected === request && dialog.open) status.textContent = "This file couldn’t be read as a Blitz Board backup.";
    }
  });
  review.addEventListener("submit", event => {
    event.preventDefault();
    if (!loaded || apply.disabled) return;
    try {
      const current = snapshot();
      const merged = mergePlaybookBackup(loaded.raw, current.library);
      if (!merged) {
        clearReview();
        status.textContent = "The library changed. Check the run-edge profile limit and review the backup again.";
        return;
      }
      const imported = useWorkspace.checked ? merged.workspace : undefined;
      if (!merged.added && !imported) {
        showReview(loaded.raw, merged);
        return;
      }
      if (!restore(merged, imported, current)) {
        status.textContent = "Browser storage blocked the restore. Any changes from the restore were rolled back.";
        return;
      }
      const message = imported
        ? "Workspace restored. " + entries(merged.added) + " added."
        : entries(merged.added) + " restored.";
      try { sessionStorage.setItem(restoreNotice, message); } catch {}
      location.reload();
    } catch (error) {
      status.textContent = error instanceof BackupRollbackError ? error.message : "Browser storage couldn’t restore this backup.";
    }
  });
  try {
    const message = sessionStorage.getItem(restoreNotice);
    if (message) {
      sessionStorage.removeItem(restoreNotice);
      notify(message);
    }
  } catch {}
}

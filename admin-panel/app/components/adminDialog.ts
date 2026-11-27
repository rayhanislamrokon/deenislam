type DialogOptions = {
  message: string;
  kind: "confirm" | "alert" | "prompt";
  value?: string;
};

let pending: Promise<unknown> = Promise.resolve();

function showDialog({ message, kind, value }: DialogOptions) {
  const next = pending.then(() => new Promise<string | boolean | null>((resolve) => {
    const action = /^(delete|remove|revoke|clear|disable|reset)\b/i.exec(message)?.[0];
    const destructive = kind === "confirm" && Boolean(action);
    const dialog = document.createElement("dialog");
    dialog.className = "deen-admin-dialog";
    dialog.dataset.tone = destructive ? "danger" : "standard";
    dialog.setAttribute("aria-labelledby", "deen-admin-dialog-title");
    dialog.setAttribute("aria-describedby", "deen-admin-dialog-message");

    const form = document.createElement("form");
    form.method = "dialog";
    const icon = document.createElement("span");
    icon.className = "deen-admin-dialog-icon";
    icon.textContent = destructive ? "!" : "✦";
    icon.setAttribute("aria-hidden", "true");
    const title = document.createElement("h2");
    title.id = "deen-admin-dialog-title";
    title.textContent = kind === "alert" ? "Notice" : kind === "prompt" ? "Enter a value" : destructive ? "Confirm change" : "Review and confirm";
    const description = document.createElement("p");
    description.id = "deen-admin-dialog-message";
    description.textContent = message;
    form.append(icon, title, description);

    const input = kind === "prompt" ? document.createElement("input") : null;
    if (input) {
      input.value = value ?? "";
      input.setAttribute("aria-labelledby", description.id);
      form.append(input);
    }

    const actions = document.createElement("div");
    actions.className = "deen-admin-dialog-actions";
    const confirm = document.createElement("button");
    confirm.value = "confirm";
    confirm.textContent = destructive && action ? action[0].toUpperCase() + action.slice(1).toLowerCase() : kind === "alert" ? "OK" : kind === "prompt" ? "Continue" : "Confirm";
    const finish = (accepted: boolean) => {
      dialog.remove();
      resolve(kind === "prompt" ? (accepted ? input?.value ?? "" : null) : accepted);
    };
    const close = (accepted: boolean) => {
      dialog.close();
      finish(accepted);
    };
    let focusTarget: HTMLElement = input ?? confirm;
    if (kind !== "alert") {
      const cancel = document.createElement("button");
      cancel.type = "button";
      cancel.textContent = "Cancel";
      cancel.addEventListener("click", () => close(false));
      actions.append(cancel);
      if (destructive) focusTarget = cancel;
    }
    actions.append(confirm);
    form.append(actions);
    dialog.append(form);
    document.body.append(dialog);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      close(true);
    });
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      close(false);
    });
    dialog.showModal();
    focusTarget.focus();
    input?.select();
  }));
  pending = next.catch(() => undefined);
  return next;
}

export async function adminConfirm(message: string) {
  return (await showDialog({ kind: "confirm", message })) === true;
}

export function adminAlert(message: string) {
  void showDialog({ kind: "alert", message });
}

export async function adminPrompt(message: string, value?: string) {
  const result = await showDialog({ kind: "prompt", message, value });
  return typeof result === "string" ? result : null;
}

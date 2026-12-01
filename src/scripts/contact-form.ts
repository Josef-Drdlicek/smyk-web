import { formCopy, formService } from "../data/site";

interface Inquiry { type: string; name: string; phone: string; email: string; location: string; message: string; botcheck: boolean }

const readInquiry = (f: HTMLFormElement): Inquiry => {
  const data = new FormData(f);
  const get = (k: string) => String(data.get(k) ?? "").trim();
  return {
    type: get("typ"), name: get("jmeno"), phone: get("telefon"), email: get("email"),
    location: get("lokalita"), message: get("zprava"), botcheck: data.has("botcheck"),
  };
};

/** Sends the inquiry to Web3Forms, which forwards it by e-mail. */
async function send(q: Inquiry) {
  const fields: Record<string, string> = {
    access_key: formService.accessKey,
    subject: formCopy.subjectPrefix + q.type,
    from_name: formService.fromName,
    // Keys must stay ASCII: Web3Forms mangles non-ASCII multipart field names (values are fine).
    name: q.name,
    phone: q.phone,
    Typ: q.type,
    Lokalita: q.location || "-",
    message: q.message || "-",
  };
  // Web3Forms uses "email" as the reply-to address, so only send it when filled in.
  if (q.email) fields.email = q.email;
  if (q.botcheck) fields.botcheck = "on";
  const body = new FormData();
  for (const [k, v] of Object.entries(fields)) body.append(k, v);
  // FormData keeps this a "simple" CORS request, so the browser skips the preflight.
  const res = await fetch(formService.endpoint, { method: "POST", headers: { Accept: "application/json" }, body });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) throw new Error(json.message || `HTTP ${res.status}`);
}

export function initContactForm() {
  const form = document.querySelector<HTMLFormElement>("[data-contact-form]");
  const status = form?.querySelector<HTMLElement>("[data-form-status]");
  const button = form?.querySelector<HTMLButtonElement>('button[type="submit"]');
  if (!form || !status || !button) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const q = readInquiry(form);
    status.hidden = false;
    if (!q.name || !q.phone) {
      status.textContent = formCopy.missingFields;
      form.querySelector<HTMLInputElement>(q.name ? '[name="telefon"]' : '[name="jmeno"]')?.focus();
      return;
    }
    button.disabled = true;
    status.textContent = formCopy.sending;
    try {
      await send(q);
      status.textContent = formCopy.sent;
      form.reset();
    } catch (err) {
      console.error("Contact form failed:", err);
      status.textContent = formCopy.failed;
    } finally {
      button.disabled = false;
    }
  });
}

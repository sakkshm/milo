export function testSubject(
  subject: string,
  founder: string,
  startup: string,
): string {
  return `[TEST TO: ${founder} at ${startup}] ${subject}`;
}

export function gmailUrl(to: string, subject: string, body: string): string {
  const params = new URLSearchParams({ view: "cm", fs: "1", to, su: subject, body });
  return `https://mail.google.com/mail/?${params.toString()}`;
}

export function outlookUrl(to: string, subject: string, body: string): string {
  const params = new URLSearchParams({
    path: "/mail/action/compose",
    to,
    subject,
    body,
  });
  return `https://outlook.live.com/owa/?${params.toString()}`;
}

export default function GmailLink({
  to,
  founder,
  startup,
  subject,
  body,
}: {
  to: string;
  founder: string;
  startup: string;
  subject: string;
  body: string;
}) {
  const tagged = testSubject(subject, founder, startup);
  const gmail = gmailUrl(to, tagged, body);
  const outlook = outlookUrl(to, tagged, body);
  return (
    <div className="send-links">
      <a
        className="button small"
        href={gmail}
        target="_blank"
        rel="noreferrer"
        data-testid="send-gmail"
      >
        Open test send in Gmail
      </a>
      <a
        className="button small ghost"
        href={outlook}
        target="_blank"
        rel="noreferrer"
        data-testid="send-outlook"
      >
        Open in Outlook
      </a>
      <p className="muted">
        Sends only to your email ({to}). The founder address is never used.
      </p>
    </div>
  );
}

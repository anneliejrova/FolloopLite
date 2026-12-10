// Small tag after a company name when a mail has been asked for and not yet sent.
export default function MailTag({ company }) {
  if (!company.mail_requested_at) return null;
  return <span className="mail-tag" title="Mail efterfrågat, inte skickat än">✉︎ Ska mailas</span>;
}

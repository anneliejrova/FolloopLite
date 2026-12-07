// Small tag after a company name: "Sa nej" or "LIA klar". Nothing for active companies.
export default function StatusTag({ status }) {
  if (status === 'declined') return <span className="status-tag status-declined">Sa nej</span>;
  if (status === 'lia_done') return <span className="status-tag status-lia">LIA klar</span>;
  return null;
}

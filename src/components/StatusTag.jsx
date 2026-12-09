// Small tag after a company name: "Sa nej", "LIA klar" or "Ej nåbart". Nothing for active companies.
export default function StatusTag({ status }) {
  if (status === 'declined') return <span className="status-tag status-declined">Sa nej</span>;
  if (status === 'lia_done') return <span className="status-tag status-lia">LIA klar</span>;
  if (status === 'unreachable') return <span className="status-tag status-unreachable">Ej nåbart</span>;
  return null;
}

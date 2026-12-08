const LABELS = { high: 'Hög', medium: 'Medel', low: 'Låg', none: 'Inte alls' };

// Outline tag for "Mitt intresse" after a company name. Nothing when not assessed.
export default function InterestTag({ interest }) {
  if (!interest) return null;
  return <span className={`interest-tag interest-${interest}`} title="Mitt intresse">{LABELS[interest]}</span>;
}

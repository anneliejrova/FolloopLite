import { formatPhone } from '../lib/formatPhone';

// Shows a phone number large and grouped, so it is easy to read while dialling.
export default function Phone({ number }) {
  if (!number) return null;
  return <span className="phone">{formatPhone(number)}</span>;
}
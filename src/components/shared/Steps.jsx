import './cue.css';

// "Question 3 of 6" as dots. The words are still there for screen readers.
export default function Steps({ at, of, label = 'Question' }) {
  return <span className="step-dots" role="img" aria-label={`${label} ${Math.min(at, of)} of ${of}`}>
    {Array.from({ length: of }, (_, i) => <i key={i} data-state={i + 1 < at ? 'done' : i + 1 === at ? 'now' : undefined} />)}
  </span>;
}

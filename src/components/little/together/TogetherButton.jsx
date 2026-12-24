import Face from './Face.jsx';

// Both faces on one big button: a game for two.
const TogetherButton = ({ label, onClick }) => <button type="button" className="tg-start" onClick={onClick} aria-label={label}><span aria-hidden="true"><Face who="askia" /><Face who="amari" /></span><b aria-hidden="true">Together</b></button>;
export default TogetherButton;

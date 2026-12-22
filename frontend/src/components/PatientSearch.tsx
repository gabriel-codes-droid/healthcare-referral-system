import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Search } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';

/** Filters the patient list. The text travels in navigation state so names never end up in the address bar. */
export default function PatientSearch() {
  const navigate = useNavigate();
  const { pathname, state, key } = useLocation();
  const [query, setQuery] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const onPatients = pathname === '/patients';
  const applied: string = state?.search ?? '';

  // Leaving the filtered list clears the box.
  useEffect(() => {
    if (!applied) setQuery('');
  }, [key, applied]);

  useEffect(() => {
    const focus = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener('keydown', focus);
    return () => window.removeEventListener('keydown', focus);
  }, []);

  const search = (value: string) => navigate('/patients', { replace: onPatients, state: { search: value } });

  return (
    <form
      className="search-box"
      role="search"
      onSubmit={(event: FormEvent) => {
        event.preventDefault();
        search(query);
      }}
    >
      <Search size={18} aria-hidden="true" />
      <input
        ref={input}
        aria-label="Search patients"
        placeholder="Search patients by name, email or phone"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          if (onPatients) search(event.target.value);
        }}
      />
      <kbd>Ctrl K</kbd>
    </form>
  );
}

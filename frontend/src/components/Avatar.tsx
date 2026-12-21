type Props = {
  name?: string;
  src?: string;
};

// Older records store avatar-service URLs built from patient emails. Loading
// them would send personal data to a third party, so they fall back to initials.
const REMOTE_AVATAR_SERVICE = /^https?:\/\/(i\.pravatar\.cc|ui-avatars\.com)\//;

function initials(name = '') {
  const words = name.replace(/^dr\.?\s+/i, '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  const last = words.length > 1 ? words[words.length - 1][0] : '';
  return (words[0][0] + last).toUpperCase();
}

export default function Avatar({ name, src }: Props) {
  if (src && !REMOTE_AVATAR_SERVICE.test(src)) {
    return <img className="avatar" src={src} alt="" />;
  }
  return (
    <span className="avatar" aria-hidden="true">
      {initials(name)}
    </span>
  );
}
